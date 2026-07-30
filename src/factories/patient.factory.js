const { faker } = require('@faker-js/faker');

/**
 * Patient entity factory.
 * Generates patient credentials and profile details.
 */
const createPatientObject = (index, passwordHash) => {
  const userId = faker.string.uuid();
  const profileId = faker.string.uuid();
  const gender = faker.helpers.arrayElement(['MALE', 'FEMALE']);
  const fullName = faker.person.fullName({ sex: gender === 'MALE' ? 'male' : 'female' });
  const email = `patient${index}@example.com`;
  const phone = `+1555${(index + 1000).toString().padStart(6, '0')}`;
  const dateOfBirth = faker.date
    .birthdate({ min: 18, max: 90, mode: 'age' })
    .toISOString()
    .split('T')[0];

  return {
    user: {
      id: userId,
      email,
      password: passwordHash,
      role: 'PATIENT',
      isActive: true
    },
    profile: {
      id: profileId,
      userId,
      fullName,
      phone,
      gender,
      dateOfBirth
    }
  };
};

module.exports = {
  createPatientObject
};
