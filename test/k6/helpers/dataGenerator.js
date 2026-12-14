import exec from 'k6/execution';

export function generateUniqueUser() {
  const uniqueId = `${exec.vu.idInTest}_${exec.vu.iterationInInstance}_${Date.now()}`;
  return {
    name: `User Perf ${uniqueId}`,
    email: `user_${uniqueId}@ecommerce.test`,
    password: 'Password123!',
  };
}

export function getRandomItem(array) {
  return array[Math.floor(Math.random() * array.length)];
}