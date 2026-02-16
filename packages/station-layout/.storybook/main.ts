import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(js|jsx|ts|tsx|mdx)'],
  addons: [
    '@storybook/addon-essentials',
    '@storybook/addon-interactions',
    '@storybook/addon-a11y',
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  viteFinal: async (config) => {
    // Add any custom Vite config for Konva
    return {
      ...config,
      define: {
        ...config.define,
        // Konva needs this for SSR-like environments
        'process.env': {},
      },
      optimizeDeps: {
        ...config.optimizeDeps,
        include: [
          ...(config.optimizeDeps?.include ?? []),
          'konva',
          'react-konva',
        ],
      },
    };
  },
  docs: {
    autodocs: 'tag',
  },
};

export default config;

