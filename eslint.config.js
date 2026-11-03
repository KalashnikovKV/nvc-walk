import js from '@eslint/js'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Feature-Sliced Design: a layer imports only the layers below it, never a sibling slice,
// and another slice only through its public API (index.ts).
const LAYERS = ['shared', 'entities', 'features', 'widgets', 'pages', 'app']
const SLICED = new Set(['entities', 'features', 'widgets', 'pages'])

function fsdBoundaries(layer) {
  const above = LAYERS.slice(LAYERS.indexOf(layer) + 1)
  const patterns = [
    {
      group: [...SLICED].map((sliced) => `@/${sliced}/*/**`),
      message: 'Import another slice through its public API: @/<layer>/<slice>.',
    },
  ]
  if (above.length > 0) {
    patterns.push({
      group: above.flatMap((upper) => [`@/${upper}`, `@/${upper}/**`]),
      message: `${layer} may import only the layers below it.`,
    })
  }
  if (SLICED.has(layer)) {
    patterns.push({
      group: [`@/${layer}/*`],
      message: `Slices of ${layer} must not import each other; use a relative path inside a slice.`,
    })
  }
  return {
    files: [`src/${layer}/**/*.{ts,tsx}`],
    rules: { 'no-restricted-imports': ['error', { patterns }] },
  }
}

export default tseslint.config(
  { ignores: ['dist', 'src/shared/api/schema.d.ts'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': 'warn',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  ...LAYERS.map(fsdBoundaries),
  {
    files: ['*.{js,ts}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: globals.node },
  },
)
