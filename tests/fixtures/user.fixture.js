module.exports = {
  validDoctor: {
    email: 'doctor1@example.com',
    password: 'password123'
  },
  validPatient: {
    email: 'patient1@example.com',
    password: 'password123'
  },
  invalidEmail: {
    email: 'not-an-email',
    password: 'password123'
  },
  wrongPassword: {
    email: 'doctor1@example.com',
    password: 'wrongpassword'
  }
};
