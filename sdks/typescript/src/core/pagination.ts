export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** Walks every page from `start` onwards and yields each item */
export async function* paginate<TPage extends PageMeta, TItem>(
  fetchPage: (page: number) => Promise<TPage>,
  items: (page: TPage) => TItem[],
  start = 1,
): AsyncGenerator<TItem, void, undefined> {
  for (let page = start; ; page++) {
    const result = await fetchPage(page);
    yield* items(result);
    if (result.page >= result.totalPages || items(result).length === 0) return;
  }
}
