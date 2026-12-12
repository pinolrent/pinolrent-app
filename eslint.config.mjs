import expo from 'eslint-config-expo/flat.js'

export default [
  {
    // components/ui son las primitivas generadas por el CLI de gluestack: se
    // regeneran, no se editan a mano, así que no se les aplica el linter del
    // proyecto.
    ignores: [
      'dist/**',
      'web-build/**',
      'android/**',
      'ios/**',
      '.expo/**',
      'components/ui/**',
    ],
  },
  ...expo,
  {
    rules: {
      'react/no-unescaped-entities': 'off',
    },
  },
]
