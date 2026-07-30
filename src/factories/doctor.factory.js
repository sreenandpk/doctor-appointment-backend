const { faker } = require('@faker-js/faker');

/**
 * Doctor entity factory.
 * Generates user and profile structures.
 */
const createDoctorObject = (index, passwordHash) => {
  const userId = faker.string.uuid();
  const profileId = faker.string.uuid();
  const gender = faker.helpers.arrayElement(['MALE', 'FEMALE']);
  const firstName = faker.person.firstName(gender === 'MALE' ? 'male' : 'female');
  const lastName = faker.person.lastName();
  const fullName = `Dr. ${firstName} ${lastName}`;
  const email = `doctor${index}@example.com`;

  const specialization = faker.helpers.arrayElement([
    'Cardiology',
    'Neurology',
    'Orthopedics',
    'Dermatology',
    'Pediatrics',
    'Psychiatry',
    'Gynecology',
    'ENT',
    'Urology',
    'Oncology'
  ]);

  const qualifications = {
    Cardiology: 'MD, FACC',
    Pediatrics: 'MD, FAAP',
    Orthopedics: 'MD, FAAOS',
    Psychiatry: 'MD, FAPA',
    Gynecology: 'MD, FACOG'
  };
  const qualification = qualifications[specialization] || 'MD, Board Certified';
  const experienceYears = faker.number.int({ min: 3, max: 40 });
  const consultationFee = faker.number.float({ min: 50, max: 300, multipleOf: 10 }).toFixed(2);

  return {
    user: {
      id: userId,
      email,
      password: passwordHash,
      role: 'DOCTOR',
      isActive: true
    },
    profile: {
      id: profileId,
      userId,
      fullName,
      specialization,
      qualification,
      experienceYears,
      consultationFee
    }
  };
};

module.exports = {
  createDoctorObject
};
