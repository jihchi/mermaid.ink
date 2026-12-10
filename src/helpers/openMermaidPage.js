import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

// Fulfill renderer assets from disk without granting Chromium a file: origin
// or exposing a web server. No other requests are sent to the network.
const origin = 'https://renderer.invalid';
const template = '/src/static/mermaid.html';
const assets = [
  /^\/src\/static\/mermaid\.(?:html|mjs)$/,
  /^\/node_modules\/(?:mermaid|@mermaid-js\/(?:layout-tidy-tree|mermaid-zenuml))\/dist\/(?:[\w.-]+\/)*[\w.-]+\.mjs$/,
  /^\/node_modules\/@fortawesome\/fontawesome-free\/(?:css\/all\.min\.css|webfonts\/[\w-]+\.woff2)$/,
];
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
};
const headers = {
  'content-security-policy':
    "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src data:; base-uri 'none'; form-action 'none'",
  'x-content-type-options': 'nosniff',
};

async function serveAsset(request) {
  const url = new URL(request.url());
  if (
    url.origin !== origin ||
    request.method() !== 'GET' ||
    !assets.some((pattern) => pattern.test(url.pathname)) ||
    (request.isNavigationRequest() && url.pathname !== template)
  ) {
    await request.abort('blockedbyclient');
    return;
  }

  const file = new URL(`../..${url.pathname}`, import.meta.url);
  let body;
  try {
    body = await readFile(file);
  } catch {
    await request.respond({ status: 404, headers });
    return;
  }
  await request.respond({
    contentType: contentTypes[extname(url.pathname)],
    headers,
    body,
  });
}

export default async (browserContext) => {
  const page = await browserContext.newPage();
  page.on('request', (request) => {
    // A request can disappear if the render times out and its context closes.
    void serveAsset(request).catch(() =>
      request.abort('failed').catch(() => {})
    );
  });
  await page.setRequestInterception(true);
  await page.goto(`${origin}${template}`);
  return page;
};
