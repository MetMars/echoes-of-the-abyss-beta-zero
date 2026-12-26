import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  // 只读引用工作区根下的像素素材目录：dev/preview 直接从 assets/pixel 提供静态文件，
  // build 时由 Vite 原样复制到 game/dist（不修改 assets/ 内任何文件）。
  publicDir: '../assets/pixel',
  server: {
    host: '0.0.0.0',
    port: 5173,
    // 允许 dev 模式只读加载工作区根下的 docs/design/tuning-v0.1.json（生产构建直接内联进 bundle）
    fs: { allow: ['..'] },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    sourcemap: true,
  },
});
