import { defineConfig } from 'vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import { nitro } from 'nitro/vite';
import viteReact from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { startBuildOptions } from './start-build-modes';

export default defineConfig(({ mode }) => {
  const buildMode = process.env.TANSTACK_EXAMPLE_MODE || mode;
  return {
    plugins: [
      tailwindcss(),
      tanstackStart(startBuildOptions(buildMode)),
      nitro({
        routeRules: {
          '/isr': {
            isr: 10,
            headers: {
              'Cache-Tag': 'isr-demo',
            },
          },
          '/revalidate/**': {
            isr: 60,
            headers: {
              'Cache-Tag': 'revalidate-demo',
            },
          },
          '/revalidate-shared': { isr: 60, headers: { 'Cache-Tag': 'revalidate-demo' } },
          '/revalidate-control': { isr: 60, headers: { 'Cache-Tag': 'revalidate-control' } },
          '/api/**': {
            headers: {
              'x-esa-template': 'tanstack-start-hybrid',
            },
          },
        },
        prerender: {
          routes: buildMode === 'spa' ? [] : ['/ssg'],
        },
      }),
      viteReact(),
    ],
  };
});
