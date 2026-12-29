import { build } from 'esbuild';

for (const format of ['iife', 'esm']) {
  for (const minify of [false, true]) {
    const name = format === 'iife' ? 'jet-fetch' : 'jet-fetch.esm';
    await build({
      entryPoints: ['src/index.ts'],
      bundle: true,
      platform: 'browser',
      target: 'es2020',
      format,
      globalName: format === 'iife' ? 'JetFetch' : undefined,
      minify,
      sourcemap: true,
      outfile: `dist/cdn/${name}${minify ? '.min' : ''}.js`,
    });
  }
}
