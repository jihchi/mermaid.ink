import { expect, test, vi } from 'vitest';
import renderSVG, { selectPresentationConfig } from '#@/helpers/renderSVG.js';

test('forwards only supported presentation options to the browser', async () => {
  const code = 'graph TD; A --> B';
  const encodedCode = Buffer.from(
    JSON.stringify({
      code,
      mermaid: {
        theme: 'forest',
        layout: 'elk',
        look: 'classic',
        securityLevel: 'strict',
        secure: [],
        dompurifyConfig: {},
        themeCSS: '',
        unknown: true,
      },
    })
  ).toString('base64url');
  const page = { evaluate: vi.fn() };

  await renderSVG({ page, encodedCode, theme: 'dark' });

  expect(page.evaluate).toHaveBeenCalledWith(
    expect.any(Function),
    code,
    { theme: 'dark', layout: 'elk', look: 'classic' },
    undefined,
    undefined
  );
});

test('does not forward invalid presentation values or require a config', () => {
  expect(selectPresentationConfig('{"theme":"base"}')).toEqual({
    theme: 'base',
  });
  expect(
    selectPresentationConfig({ theme: {}, layout: 'unknown', look: null })
  ).toEqual({});
  expect(selectPresentationConfig(undefined)).toEqual({});
});
