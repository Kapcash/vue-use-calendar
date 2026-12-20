import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import vuePlugin from 'eslint-plugin-vue';
import vueParser from 'vue-eslint-parser';
import globals from 'globals';

/** Flat config. ESLint 9 no longer reads `.eslintrc.js`, which is why `yarn lint` had been
 *  exiting with a configuration error rather than linting anything. */
const rules = {
  '@typescript-eslint/ban-ts-comment': 'warn',
  '@typescript-eslint/no-non-null-assertion': 'off',
  '@typescript-eslint/no-inferrable-types': 'off',
  '@typescript-eslint/no-unused-vars': ['warn', { ignoreRestSiblings: true }],
  'no-trailing-spaces': 'off',
  'no-console': 'off',
  'no-use-before-define': 'off',
  'no-inner-declarations': 'off',
  'vue/no-v-html': 'off',
  semi: ['error', 'always'],
  quotes: ['error', 'single', { avoidEscape: true }],
  // Type-only names are `import type`; a module imported for both gets one import with
  // inline `type` specifiers.
  '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports', fixStyle: 'inline-type-imports' }],
  '@typescript-eslint/no-import-type-side-effects': 'error',
  'no-duplicate-imports': 'error',
  // More than three parameters means an options object.
  'max-params': ['error', 3],
  'comma-dangle': ['error', 'always-multiline'],
  // Named functions are declarations. Arrows stay for callbacks and one-line getters.
  'func-style': ['error', 'declaration', { allowArrowFunctions: true }],
  'no-restricted-syntax': ['error', {
    selector: 'VariableDeclarator > ArrowFunctionExpression[body.type="BlockStatement"]',
    message: 'Use a `function` declaration. Arrows are for callbacks and one-line getters.',
  }],
  'lines-between-class-members': ['error', 'always', { exceptAfterSingleLine: true }],
};

export default [
  { ignores: ['dist/**', 'example/dist/**', 'docs/**', 'node_modules/**', 'coverage/**'] },
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: { sourceType: 'module', ecmaVersion: 'latest' },
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { '@typescript-eslint': tsPlugin },
    rules: { ...tsPlugin.configs.recommended.rules, ...rules },
  },
  {
    // `utils/date-lib.ts` is the library's only door to `date-fns`.
    files: ['lib/**/*.ts'],
    ignores: ['lib/utils/date-lib.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ group: ['date-fns', 'date-fns/*'], message: 'Import date helpers from `utils/date-lib`.' }],
      }],
    },
  },
  // Spread the plugin's own flat configs rather than cherry-picking their rules: they also
  // install the .vue processor, without which every eslint-disable comment in a SFC is
  // reported as an unmatched directive.
  ...vuePlugin.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: { parser: tsParser, sourceType: 'module', ecmaVersion: 'latest' },
      globals: { ...globals.browser },
    },
    plugins: { '@typescript-eslint': tsPlugin },
    rules: { ...tsPlugin.configs.recommended.rules, ...rules },
  },
  {
    files: ['tests/**/*.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
  {
    // Build and config files run in Node.
    files: ['*.config.js', '*.config.ts', 'example/*.config.js'],
    languageOptions: { globals: { ...globals.node } },
  },
];
