const { User, RefreshToken, DoctorProfile, PatientProfile, sequelize } = require('../models');
const { comparePassword } = require('../utils/password');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyToken,
  hashToken
} = require('../utils/jwt');

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({
        error: { message: 'Invalid email or password' }
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        error: { message: 'User account is inactive' }
      });
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        error: { message: 'Invalid email or password' }
      });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);

    const hashedRefreshToken = hashToken(refreshToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await RefreshToken.create({
      userId: user.id,
      tokenHash: hashedRefreshToken,
      expiresAt
    });

    let doctorProfile = null;
    let patientProfile = null;

    if (user.role === 'DOCTOR') {
      doctorProfile = await DoctorProfile.findOne({ where: { userId: user.id } });
    } else if (user.role === 'PATIENT') {
      patientProfile = await PatientProfile.findOne({ where: { userId: user.id } });
    }

    res.status(200).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        DoctorProfile: doctorProfile ? doctorProfile.toJSON() : null,
        PatientProfile: patientProfile ? patientProfile.toJSON() : null
      }
    });
  } catch (error) {
    next(error);
  }
};

const refresh = async (req, res, next) => {
  let transaction;
  try {
    const { refreshToken } = req.body;

    let decoded;
    try {
      decoded = verifyToken(refreshToken);
    } catch {
      return res.status(401).json({
        error: { message: 'Invalid or expired refresh token' }
      });
    }

    const tokenHash = hashToken(refreshToken);

    // Start transaction to rotate refresh token and user token version
    transaction = await sequelize.transaction();

    const storedToken = await RefreshToken.findOne({
      where: {
        tokenHash,
        revokedAt: null
      },
      transaction
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      await transaction.rollback();
      return res.status(401).json({
        error: { message: 'Invalid or expired refresh token' }
      });
    }

    // Invalidate the old refresh token
    storedToken.revokedAt = new Date();
    await storedToken.save({ transaction });

    // Load active user and lock for update
    const user = await User.findByPk(decoded.id, {
      transaction,
      lock: true
    });

    if (!user || !user.isActive) {
      await transaction.rollback();
      return res.status(401).json({
        error: { message: 'User associated with token is inactive or not found' }
      });
    }

    // Increment user token version
    user.tokenVersion = user.tokenVersion + 1;
    await user.save({ transaction });

    // Generate new tokens (uses updated tokenVersion)
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);

    const newHashedRefreshToken = hashToken(newRefreshToken);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await RefreshToken.create(
      {
        userId: user.id,
        tokenHash: newHashedRefreshToken,
        expiresAt
      },
      { transaction }
    );

    await transaction.commit();

    res.status(200).json({
      accessToken: newAccessToken,
      refreshToken: newRefreshToken
    });
  } catch (error) {
    if (transaction) await transaction.rollback();
    next(error);
  }
};

const logout = async (req, res, next) => {
  let transaction;
  try {
    const { refreshToken } = req.body;

    transaction = await sequelize.transaction();

    // Load user and lock for update
    const user = await User.findByPk(req.user.id, {
      transaction,
      lock: true
    });

    if (user) {
      user.tokenVersion = user.tokenVersion + 1;
      await user.save({ transaction });
    }

    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      await RefreshToken.update(
        { revokedAt: new Date() },
        {
          where: { tokenHash, userId: req.user.id, revokedAt: null },
          transaction
        }
      );
    } else {
      // Fallback: revoke all tokens for this user
      await RefreshToken.update(
        { revokedAt: new Date() },
        {
          where: { userId: req.user.id, revokedAt: null },
          transaction
        }
      );
    }

    await transaction.commit();

    res.status(200).json({
      message: 'Logged out successfully'
    });
  } catch (error) {
    if (transaction) await transaction.rollback();
    next(error);
  }
};

const me = async (req, res, next) => {
  try {
    let doctorProfile = null;
    let patientProfile = null;

    if (req.user.role === 'DOCTOR') {
      doctorProfile = await DoctorProfile.findOne({ where: { userId: req.user.id } });
    } else if (req.user.role === 'PATIENT') {
      patientProfile = await PatientProfile.findOne({ where: { userId: req.user.id } });
    }

    res.status(200).json({
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
        isActive: req.user.isActive,
        DoctorProfile: doctorProfile ? doctorProfile.toJSON() : null,
        PatientProfile: patientProfile ? patientProfile.toJSON() : null
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  refresh,
  logout,
  me
};
