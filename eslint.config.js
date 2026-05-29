import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-unused-vars': ['error', {
        argsIgnorePattern: '^_',
      }],
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
      'no-restricted-imports': ['error', {
        patterns: [
          {
            group: ['idb', 'idb/*'],
            message: 'Import idb only from storage/local/idb.ts. UI/FSRS code must use StorageProvider.',
          },
          {
            group: ['@supabase/supabase-js', '@supabase/supabase-js/*'],
            message: 'Import supabase-js only from storage/cloud/supabase.ts. UI/FSRS code must use StorageProvider.',
          },
        ],
      }],
    },
  },
  {
    files: ['src/storage/index.ts', 'src/storage/sync.ts'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },
  {
    files: ['src/storage/local/idb.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          {
            group: ['@supabase/supabase-js', '@supabase/supabase-js/*'],
            message: 'Import supabase-js only from storage/cloud/supabase.ts.',
          },
        ],
      }],
    },
  },
  {
    files: ['src/storage/cloud/supabase.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          {
            group: ['idb', 'idb/*'],
            message: 'Import idb only from storage/local/idb.ts.',
          },
        ],
      }],
    },
  },
)
