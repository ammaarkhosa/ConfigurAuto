import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'

export default [
  { ignores: ['dist/**','backend/**','artifacts/**','node_modules/**'] },
  js.configs.recommended,
  { files: ['**/*.{js,jsx}'], plugins: {react}, languageOptions: {
    ecmaVersion: 'latest', sourceType: 'module', parserOptions: {ecmaFeatures:{jsx:true}},
    globals: {...globals.browser,...globals.node},
  }, rules: {'react/jsx-uses-vars':'error','no-unused-vars':['error',{argsIgnorePattern:'^_'}],
    'no-empty':['error',{allowEmptyCatch:true}]} },
]
