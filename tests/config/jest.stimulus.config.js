module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/..'],
  testMatch: [
    '**/stimulus/**/*.test.js',
    '**/stimulus/**/*.spec.js'
  ],
  transform: {
    '^.+\\.js$': 'babel-jest',
  },
  collectCoverageFrom: [
    '../src/webview/controllers/**/*.js',
    '../src/webview/utils/**/*.js',
    '!../src/webview/**/*.d.ts',
  ],
  moduleFileExtensions: ['js', 'json'],
  testTimeout: 10000,
  setupFilesAfterEnv: ['<rootDir>/../stimulus/setup.js'],
  verbose: true,
  // Handle ES modules
  transformIgnorePatterns: [
    'node_modules/(?!(@hotwired/stimulus)/)'
  ],
  // Module name mapping for tests
  moduleNameMapper: {
    '^stimulus$': '@hotwired/stimulus'
  }
};
