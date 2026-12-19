import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import postcss from 'postcss'
import prefix from 'postcss-prefix-selector'
import { themeCSS } from './theme.mjs'

// Scope the original library theme, then derive its dark palette before
// applying the workbench overrides. Dev, production and wheels share this CSS.
function workbenchStyles() {
  return {
    name: 'skillnet-styles',
    generateBundle(this: {
      emitFile: (file: { type: 'asset'; fileName: string; source: string }) => string
    }) {
      this.emitFile({
        type: 'asset',
        fileName: 'NOTICE.txt',
        source: readFileSync(resolve(__dirname, 'NOTICE'), 'utf8'),
      })
    },
    resolveId(id: string) {
      if (id === 'virtual:workbench.css') return '\0workbench.css'
    },
    async load(this: { addWatchFile: (id: string) => void }, id: string) {
      if (id !== '\0workbench.css') return
      const read = (file: string) => {
        const path = resolve(__dirname, 'src', file + '.css')
        this.addWatchFile(path)
        return readFileSync(path, 'utf8')
      }
      const scoped = await postcss([
        prefix({
          prefix: '.skillnet-shell',
          transform(scope, selector, prefixed) {
            return [':root', 'html', 'body'].includes(selector) ? scope : prefixed
          },
        }),
      ]).process(read('styles'), { from: undefined })
      const item = (name: string) => read('styles/' + name)
      const light = [scoped.css, item('adapter'), item('spacing')].join('\n')
      const rest = [
        'theme',
        'typography',
        'select',
        'interaction',
        'workbench-dialogs',
        'relation-inspector',
        'skill-list',
        'catalog-filters',
        'motion',
        'web',
        'actions',
      ]
      return [light, themeCSS(light), ...rest.map(item)].join('\n')
    },
  }
}

export default defineConfig({
  plugins: [react({ jsxRuntime: 'classic' }), workbenchStyles()],
  esbuild: {
    jsx: 'transform',
    jsxFactory: 'skillnetElement',
    jsxFragment: 'SkillNetFragment',
    jsxInject:
      "import { skillnetElement } from '/src/i18n'; import { Fragment as SkillNetFragment } from 'react';",
    tsconfigRaw: { compilerOptions: { jsx: 'react' } },
  },
  build: {
    outDir: '../static',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: { manualChunks: { react: ['react', 'react-dom/client'], yaml: ['yaml'] } },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/api': { target: 'http://127.0.0.1:8765', changeOrigin: true } },
  },
})
