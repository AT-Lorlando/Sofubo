// @ts-check
import { createConfigForNuxt } from '@nuxt/eslint-config/flat'

// Rules of the UI guide, copied from the kaji-ui layer's eslint.config.mjs (keep them in sync).
export default createConfigForNuxt({
  features: { stylistic: false, typescript: true },
})
  .append({
    ignores: [
      '**/.nuxt/**',
      '**/.output/**',
      '**/node_modules/**',
      '.release-android/**',
      'android/**',
    ],
  })
  .append({
    files: ['**/*.ts', '**/*.vue', '**/*.mjs'],
    rules: {
      'vue/multi-word-component-names': 'off',
      // Prettier decides.
      'vue/html-self-closing': 'off',
      'vue/no-v-html': 'error',
      'vue/require-default-prop': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': 'error',
      'no-debugger': 'error',
      'prefer-const': 'error',
      'no-var': 'error',
      // UI guide (docs/ui-ux-regles.md)
      'no-alert': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'CatchClause > BlockStatement > ExpressionStatement > AssignmentExpression[right.type=/^(ArrayExpression|Literal)$/]',
          message: 'R3: a failed load is not an empty list',
        },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'navigator', property: 'clipboard', message: 'Use copyText/useCopy' },
      ],
      'vue/no-restricted-syntax': [
        'error',
        {
          selector:
            "VElement[rawName=/^(div|span|li|tr|td|Card|TableRow)$/] > VStartTag > VAttribute[directive=true][key.name.name='on'][key.argument.name='click']",
          message: 'F2: an action is a <button>, a navigation a link',
        },
        {
          selector:
            "VAttribute[key.argument.name='click'] CallExpression[callee.name='navigateTo']",
          message: 'F2: use NuxtLink :to',
        },
        {
          selector:
            "VAttribute[key.argument.name='click'] CallExpression[callee.object.name='router'][callee.property.name='push']",
          message: 'F2: use NuxtLink :to',
        },
      ],
    },
  })
