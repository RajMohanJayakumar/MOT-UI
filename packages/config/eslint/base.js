module.exports = {
	// Use TypeScript-aware parser so we can lint .ts/.tsx files across the monorepo
	parser: '@typescript-eslint/parser',
	extends: ['eslint:recommended'],
	env: {
	  node: true,
	  browser: true,
	  es2022: true,
	},
	parserOptions: {
	  ecmaVersion: 2022,
	  sourceType: 'module',
	},
	rules: {
	  // Allow console.warn / console.error but disallow other console usage
	  'no-console': ['warn', { allow: ['warn', 'error'] }],
	  // Rely on TypeScript for undefined variable checks
	  'no-undef': 'off',
	  // Indentation is handled by editorconfig/prettier; avoid tab/space noise in lint
	  'no-mixed-spaces-and-tabs': 'off',
	  'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
	},
};

