export const HOME_PAGE_SIZE = 9;

/** The `page` search parameter. 1 when it is missing or not a positive integer. */
export function parsePage(value: string | string[] | undefined) {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return 1;

  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

/** First, last, current and its neighbours. `null` marks a gap. */
export function pageNumbers(current: number, total: number) {
  const shown = [1, current - 1, current, current + 1, total]
    .filter((page) => page >= 1 && page <= total)
    .filter((page, index, pages) => pages.indexOf(page) === index);

  return shown.flatMap((page, index) => {
    const skipped = index > 0 ? page - shown[index - 1] - 1 : 0;
    // A gap of one page is shown as that page.
    if (skipped === 1) return [page - 1, page];
    return skipped > 1 ? [null, page] : [page];
  });
}
