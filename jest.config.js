module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/__tests__/**',
  ],
  moduleNameMapper: {
    '^obsidian$': '<rootDir>/__mocks__/obsidian.ts',
  },
  testPathIgnorePatterns: [
    '/node_modules/',
    '/src/__tests__/gmail-oauth2-modal.test.ts',
    '/src/__tests__/api-oauth2.test.ts',
    '/src/__tests__/gmail-client.test.ts',
    '/src/__tests__/outlook-client.test.ts',
  ],
};