import js from '@eslint/js'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// Layers from the bottom up, as in the Coinchecker layout: a layer imports only the layers
// below it, and another layer only through its index.ts.
const LAYERS = ['res', 'utils', 'data', 'components', 'screens', 'navigation']

// Deep imports allowed on purpose: data/hooks and data/scene stay out of the data barrel, so
// three.js, Rapier and the QR library do not reach the first bundle; links import
// navigation/routes directly, because the router imports the components that hold the links.
const ALLOWED_DEEP = ['data/hooks', 'data/scene', 'navigation/routes']
const LINKS = 'navigation/routes'

function layerRules(layer) {
  const above = LAYERS.slice(LAYERS.indexOf(layer) + 1)
  // The router imports the error screen eagerly and the other screens lazily.
  const deep = layer === 'navigation' ? [...ALLOWED_DEEP, 'screens/[^/]+'] : ALLOWED_DEEP
  const patterns = [
    {
      regex: `^@/(?!(${deep.join('|')})$)[^/]+/.+`,
      message: 'Import another layer through its index.ts, e.g. @/components or @/data.',
    },
    {
      regex: `^@/${layer}(/.*)?$`,
      message: `Inside ${layer} import with a relative path.`,
    },
  ]
  if (above.length > 0) {
    // Components and screens link to screens through navigation/routes.
    const links = layer === 'components' || layer === 'screens' ? `(?!${LINKS}$)` : ''
    patterns.push({
      regex: `^@/${links}(${above.join('|')})(/.*)?$`,
      message: `${layer} may import only the layers below it.`,
    })
  }
  return {
    files: [`src/${layer}/**/*.{ts,tsx}`],
    rules: { 'no-restricted-imports': ['error', { patterns }] },
  }
}

export default defineConfig(
  { ignores: ['dist', 'coverage', 'src/data/types/schema.d.ts'] },
  {
    files: ['src/**/*.{ts,tsx}', '__tests__/**/*.{ts,tsx}'],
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
      'no-console': 'error',
    },
  },
  // The logger is the one place that writes to the console.
  { files: ['src/utils/logger.ts'], rules: { 'no-console': 'off' } },
  ...LAYERS.map(layerRules),
  {
    files: ['*.{js,ts}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: globals.node },
  },
)
