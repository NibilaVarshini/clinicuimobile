module.exports = {
  preset: '@react-native/jest-preset',
  transform: {
    '^.+\\.jsx$': 'babel-jest',
  },
  setupFiles: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    // Use lucide's CommonJS build; its default ESM build is .mjs.
    '^lucide-react-native$': '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
  // These packages ship untranspiled ESM/TS and must go through Babel.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native|@react-navigation|lucide-react-native)[^/]*/)',
  ],
};
