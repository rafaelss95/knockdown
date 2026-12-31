import { copy } from '#source/client/copy';

const EMPTY_BRAND = '<div class="brand-name" data-part="brand-name"></div>';
const EMPTY_TITLE = '<title></title>';

export function namedPage(html: string): string {
  return html
    .replace(
      EMPTY_BRAND,
      `<div class="brand-name" data-part="brand-name">${copy.app.productName}</div>`,
    )
    .replace(EMPTY_TITLE, `<title>${copy.app.firstTitle}</title>`);
}
