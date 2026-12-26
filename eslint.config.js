// Règles communes : repère les variables oubliées ou inutiles dans le front, le back et les tests.
import js from '@eslint/js';
import globals from 'globals';
import ts from 'typescript-eslint';

export default [
  { ignores: ['node_modules', 'donnees', 'docs', 'front/commun/lib', 'mobile'] },
  js.configs.recommended,
  ...ts.configs.recommended.map(c => ({ ...c, files: ['back/**/*.ts'] })),
  {
    rules: {
      'one-var': ['error', 'never'],
      'prefer-const': ['error', { destructuring: 'all' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  {
    files: ['back/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'no-undef': 'off',
    },
  },
  { files: ['front/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['tests/**', 'outils/**'], languageOptions: { globals: globals.node } },
];
