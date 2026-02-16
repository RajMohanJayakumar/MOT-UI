import type { Preview } from '@storybook/react';

const preview: Preview = {
  parameters: {
    actions: { argTypesRegex: '^on[A-Z].*' },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/,
      },
    },
    backgrounds: {
      default: 'dark',
      values: [
        { name: 'dark', value: '#1f2937' },
        { name: 'light', value: '#f9fafb' },
        { name: 'canvas', value: '#111827' },
      ],
    },
    layout: 'fullscreen',
  },
  tags: ['autodocs'],
};

export default preview;

