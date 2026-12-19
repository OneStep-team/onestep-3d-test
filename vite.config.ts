import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  if (mode !== 'service') return {
    plugins: [vue()],
    build: { rollupOptions: { input: ['index.html', 'viewer.html'] } },
  }

  return {
    plugins: [vue(), {
      name: 'service-title',
      transformIndexHtml: (html: string) => html.replace('한걸음 · 마을 실험실', '한걸음 · 우리 마을'),
    }],
    resolve: {
      alias: {
        './App.vue': './Service.vue',
        './OriginalAssets': './NoOriginals',
      },
    },
    appType: 'mpa' as const,
    publicDir: false,
    build: { outDir: 'dist-service', assetsInlineLimit: 0 },
  }
})
