import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

// Keep file:// previews independent of a local server, including the batch worker.
const portraits = Object.fromEntries(
  readdirSync('public/stage')
    .filter((name) => name.endsWith('.svg'))
    .map((name) => [
      '/stage/' + name,
      'data:image/svg+xml;base64,' + readFileSync('public/stage/' + name).toString('base64'),
    ]),
);
const offline = {
  name: 'local-game-assets',
  enforce: 'pre',
  transform(source, id) {
    if (!id.endsWith('.tsx')) return;
    const worker =
      /new Worker\(new URL\('\.\.\/workers\/statistics\.worker\.ts', import\.meta\.url\), \{\s*type: 'module',?\s*\}\)/g;
    if (source.includes('new Worker(')) {
      source =
        "import LocalWorker from '../workers/statistics.worker.ts?worker&inline';\n" +
        source.replace(worker, 'new LocalWorker()');
    }
    return source.replace(
      /src=\{(\s*(?:import\.meta\.env\.BASE_URL|art)\s*\+[^>]+?\.svg['`]\s*)\}/g,
      'src={localPortraits[$1]}',
    );
  },
};
const { output } = await build({
  configFile: false,
  plugins: [offline, react()],
  define: { __INTRO_VIDEO__: 'false' },
  build: {
    write: false,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 1400,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const script = output.find((file) => file.type === 'chunk' && file.isEntry).code;
const css = output.find((file) => file.fileName.endsWith('.css')).source;
const shell = readFileSync('index.html', 'utf8');
const credits = readFileSync('public/stage/CREDITS.txt', 'utf8');
const html = shell
  .replace('</head>', () => `<style>${css}</style></head>`)
  .replace(
    '<script type="module" src="/src/main.tsx"></script>',
    () =>
      `<!--${credits}--><script type="module">const localPortraits=${JSON.stringify(portraits)};\n${script.replaceAll('</script', '<\\/script')}</script>`,
  );
writeFileSync('玩转扑克牌.html', html);
