import type { PaginatedResponse } from '../client/types.js';

type PageFetcher<T> = (page: number, perPage: number) => Promise<PaginatedResponse<T>>;

/**
 * Automatically fetches all pages of a paginated API endpoint.
 * @param fetcher - Function that fetches a single page
 * @param perPage - Number of items per page
 * @param maxItems - Optional maximum number of items to retrieve (0 = no limit)
 * @returns All items from all pages
 */
export async function fetchAllPages<T>(
  fetcher: PageFetcher<T>,
  perPage = 100,
  maxItems = 0
): Promise<T[]> {
  const allItems: T[] = [];
  let page = 1;
  let total = Infinity;

  while (allItems.length < total) {
    const response = await fetcher(page, perPage);
    allItems.push(...response.data);
    total = response.total;
    page++;

    if (response.data.length === 0) break;
    if (maxItems > 0 && allItems.length >= maxItems) break;
  }

  return maxItems > 0 ? allItems.slice(0, maxItems) : allItems;
}

/**
 * Fetches a specific page with metadata.
 */
export async function fetchPage<T>(
  fetcher: PageFetcher<T>,
  page = 1,
  perPage = 50
): Promise<{ items: T[]; total: number; page: number; perPage: number; totalPages: number }> {
  const response = await fetcher(page, perPage);
  return {
    items: response.data,
    total: response.total,
    page: response.page,
    perPage: response.perPage,
    totalPages: Math.ceil(response.total / response.perPage),
  };
}
