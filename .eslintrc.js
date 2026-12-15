module.exports = {
  root: true,
  extends: '@react-native',
  overrides: [
    {
      files: ['*.{spec,test}.jsx', '**/__{mocks,tests}__/**/*.jsx'],
      env: {
        jest: true,
      },
    },
  ],
};
