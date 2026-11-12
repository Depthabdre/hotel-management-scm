/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    roots: ['<rootDir>/src', '<rootDir>/test'],
    testMatch: ['**/*.spec.ts', '**/*.test.ts'],
    testTimeout: 30000,
    setupFiles: ['<rootDir>/test/setup-env.ts'],
    moduleNameMapper: {
        '^@scalar/express-api-reference$': '<rootDir>/test/mocks/scalar.ts',
        'providers/email.provider$': '<rootDir>/test/mocks/email.provider.ts',
        'providers/telegram.provider$': '<rootDir>/test/mocks/telegram.provider.ts',
        'providers/cloudinary.provider$': '<rootDir>/test/mocks/cloudinary.provider.ts',
        '^@react-pdf/renderer$': '<rootDir>/test/mocks/react-pdf.ts'
    },
};
