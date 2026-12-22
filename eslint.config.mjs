import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
    { ignores: ['**/dist', '**/node_modules'] },
    js.configs.recommended,
    { files: ['src/**/*.js', 'api/**/*.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
    { files: ['public/js/**/*.js'], languageOptions: { globals: globals.browser } },
    { files: ['tests/**/*.mjs'], languageOptions: { globals: globals.node } },
    {
        files: ['web/**/*.{ts,tsx}'],
        extends: [tseslint.configs.recommended, reactHooks.configs['recommended-latest']],
        languageOptions: { globals: globals.browser }
    }
);
