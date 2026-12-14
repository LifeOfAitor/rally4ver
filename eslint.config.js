// ESLint reads the code without running it and flags likely mistakes. Rules: the ones Expo maintains.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([expoConfig, { ignores: ['android/*', 'ios/*', 'muestras-voz/*'] }]);
