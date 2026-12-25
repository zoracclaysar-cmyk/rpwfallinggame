import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'dev-dist/**',
      'node_modules/**',
      'capture/**',
      'public/**',
      '.playwright-browsers/**',
      '.playwright-cli/**',
      'pipeline/**',
      'story/**',
      'contracts/**',
      'scripts/**',
      'tests/**',
      'server/**',
      'data/**',
      'src/ask/**',
      'src/chapters/**',
      'src/design/**',
      'src/explore/**',
      'src/grid/**',
      'src/ingest/**',
      'src/player/**',
      'src/main.ts',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': 'off',
    },
  },
  firebaseRulesPlugin.configs['flat/recommended']
);
