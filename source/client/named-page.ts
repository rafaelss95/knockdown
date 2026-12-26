import { copy } from '#source/client/copy';

const EMPTY_BRAND = '<div class="brand-name"></div>';
const EMPTY_TITLE = '<title></title>';

export function namedPage(html: string): string {
  const { firstTitle, productName } = copy.app;
  return html
    .replace(EMPTY_BRAND, `<div class="brand-name">${productName}</div>`)
    .replace(EMPTY_TITLE, `<title>${firstTitle}</title>`);
}
