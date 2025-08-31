// ESLint v9 config format (CommonJS)
module.exports = [
  {
    files: ['**/*.ts'],
    rules: {
      // Prevent usage of unclear testing methods in behavioral tests
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='expectRow']",
          message: '❌ Use visual format instead of expectRow() - see visualTestHelper.ts'
        },
        {
          selector: "CallExpression[callee.property.name='expectRowCount']",
          message: '❌ Use visual format or simple expect().toContain() instead of expectRowCount()'
        },
        {
          selector: "CallExpression[callee.property.name='expectFileSection']",
          message: '❌ Use expect(html).toContain("filename") instead of expectFileSection()'
        }
      ]
    }
  },
  {
    // Allow debug methods in TDD test files
    files: ['*TDD*.test.ts', '*debug*.test.ts'],
    rules: {
      'no-restricted-syntax': 'off'
    }
  }
];
