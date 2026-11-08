import type { StorybookConfig } from '@storybook/react-vite';
import tailwindcss from '@tailwindcss/vite';
import { mergeConfig } from 'vite';

const config: StorybookConfig = {
  stories: ['../../../packages/ui/src/components/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: ['@storybook/addon-docs'],
  framework: '@storybook/react-vite',
  viteFinal: async (config) =>
    mergeConfig(config, {
      base:
        process.env.STORYBOOK_BASE_PATH ??
        (process.env.VERCEL === '1' ? '/portfolio/storybook/' : '/'),
      plugins: [tailwindcss()],
    }),
};

export default config;
