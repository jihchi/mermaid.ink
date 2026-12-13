import getOptionsFromCode from '#@/helpers/getOptionsFromCode.js';

const themes = new Set(['base', 'dark', 'default', 'forest', 'neutral']);
const layouts = new Set(['dagre', 'elk', 'tidy-tree']);
const looks = new Set(['classic', 'handDrawn', 'neo']);

export function selectPresentationConfig(config, theme) {
  const options = typeof config === 'string' ? JSON.parse(config) : config;
  const result = {};
  const selectedTheme = theme ?? options?.theme;
  if (themes.has(selectedTheme)) result.theme = selectedTheme;
  if (layouts.has(options?.layout)) result.layout = options.layout;
  if (looks.has(options?.look)) result.look = options.look;
  return result;
}

/**
 * Renders a Mermaid diagram to SVG in the given Puppeteer page.
 *
 * @param {{page: import('puppeteer').Page, encodedCode: string, bgColor: string | undefined, size: {width: number | undefined, height: number | undefined}, theme: string | undefined}} options - Render options
 * @returns {Promise<void>} Resolves when rendering is complete
 * @throws {Error} If deserialization, configuration parsing, or Mermaid rendering fails
 */
export default async ({ page, encodedCode, bgColor, size, theme }) => {
  const { code, mermaid: config } = getOptionsFromCode(encodedCode);
  const configObj = selectPresentationConfig(config, theme);

  await page.evaluate(
    (def, cfg, bgColor, size) => window.App.render(def, cfg, bgColor, size),
    code,
    configObj,
    bgColor,
    size
  );
};
