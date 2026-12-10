import { expect, test, vi } from 'vitest';
import openMermaidPage from '#@/helpers/openMermaidPage.js';

test('serves renderer assets without allowing other browser requests', async () => {
  const page = {
    on: vi.fn(),
    setRequestInterception: vi.fn(),
    goto: vi.fn(),
  };
  await openMermaidPage({ newPage: async () => page });

  expect(page.setRequestInterception).toHaveBeenCalledWith(true);
  const [template] = page.goto.mock.calls[0];
  expect(new URL(template).protocol).toBe('https:');
  const [, handleRequest] = page.on.mock.calls[0];

  const mockRequest = (url, isNavigation = false) => ({
    url: () => url,
    method: () => 'GET',
    isNavigationRequest: () => isNavigation,
    respond: vi.fn(),
    abort: vi.fn(),
  });
  const html = mockRequest(template, true);
  handleRequest(html);
  await vi.waitFor(() => expect(html.respond).toHaveBeenCalledOnce());
  expect(html.respond).toHaveBeenCalledWith(
    expect.objectContaining({
      contentType: 'text/html; charset=utf-8',
      headers: expect.objectContaining({
        'content-security-policy':
          expect.stringContaining("default-src 'none'"),
      }),
    })
  );

  for (const url of [
    'https://example.invalid/font.woff2',
    'file:///example/placeholder.txt',
    new URL('/README.md', template).href,
  ]) {
    const blocked = mockRequest(url);
    handleRequest(blocked);
    expect(blocked.abort).toHaveBeenCalledWith('blockedbyclient');
    expect(blocked.respond).not.toHaveBeenCalled();
  }
});
