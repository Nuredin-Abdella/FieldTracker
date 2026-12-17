import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function collectDistFiles(dir, baseDir = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const files = []

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...collectDistFiles(fullPath, baseDir))
    } else if (entry.isFile()) {
      const relPath = '/' + path.relative(baseDir, fullPath).replace(/\\/g, '/')
      if (
        relPath !== '/service-worker.js' &&
        relPath !== '/index.html' &&
        relPath !== '/manifest.json' &&
        relPath !== '/offline.html' &&
        !relPath.endsWith('.map')
      ) {
        files.push(relPath)
      }
    }
  }

  return files.sort()
}

function precacheServiceWorkerPlugin() {
  let outDir = 'dist'

  return {
    name: 'precache-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir || 'dist')
    },
    closeBundle() {
      const swPath = path.join(outDir, 'service-worker.js')
      if (!fs.existsSync(swPath)) {
        return
      }

      const assets = collectDistFiles(outDir)
      const indexPath = path.join(outDir, 'index.html')
      const indexContent = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, 'utf8') : ''
      const buildHash = crypto
        .createHash('sha256')
        .update(JSON.stringify(assets))
        .update(indexContent)
        .digest('hex')
        .slice(0, 10)

      let swContent = fs.readFileSync(swPath, 'utf8')
      swContent = swContent
        .replace("const BUILD_VERSION = 'dev';", `const BUILD_VERSION = '${buildHash}';`)
        .replace(
          'const PRECACHE_BUILD_ASSETS = [];',
          `const PRECACHE_BUILD_ASSETS = ${JSON.stringify(assets)};`
        )

      fs.writeFileSync(swPath, swContent, 'utf8')
    }
  }
}

export default defineConfig({
  plugins: [react(), precacheServiceWorkerPlugin()],
  publicDir: 'public',
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '/api/v1')
      }
    }
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.js']
  }
})
