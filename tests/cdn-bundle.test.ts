import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as core from '../src/index.js';

beforeAll(() => {
  execFileSync(process.execPath, ['scripts/build-cdn.mjs']);
});

afterEach(() => vi.unstubAllGlobals());

function mockFetch() {
  return vi.fn(async () => Response.json([{ id: 1 }]));
}

async function checkClient(api: typeof core, fetchMock: ReturnType<typeof mockFetch>) {
  expect(Object.keys(api).sort()).toEqual(Object.keys(core).sort());
  expect(api.default).toBe(api.Jet);

  const jet = new api.Jet({ baseUrl: 'https://api.test/' });
  const response = await jet.get('users');
  expect(fetchMock).toHaveBeenCalledWith(
    'https://api.test/users',
    expect.objectContaining({ method: 'GET' }),
  );
  expect(response.status).toBe(200);
  expect(response.data).toEqual([{ id: 1 }]);
}

describe.each(['', '.min'])('CDN bundles (%s.js)', (suffix) => {
  it('exposes the core API on window.JetFetch in a classic script', async () => {
    const script = readFileSync(`dist/cdn/jet-fetch${suffix}.js`, 'utf8');
    const fetchMock = mockFetch();
    const browser = { fetch: fetchMock, Headers, AbortController, URLSearchParams };
    const api = runInNewContext(`window = globalThis;\n${script}\nwindow.JetFetch`, browser);
    await checkClient(api, fetchMock);
  });

  it('imports the standalone browser module', async () => {
    const fetchMock = mockFetch();
    vi.stubGlobal('fetch', fetchMock);
    const code = readFileSync(`dist/cdn/jet-fetch.esm${suffix}.js`, 'utf8');
    // A data URL prevents relative imports from resolving against the source tree.
    const url = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`;
    const api = await import(/* @vite-ignore */ url);
    await checkClient(api, fetchMock);
  });
});
