/**
 * Forgiving search across Arabic and French spellings:
 * strips tashkeel/tatweel, unifies alef/ya/ta-marbuta forms and Latin accents.
 */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ظ/g, 'ذ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesQuery(haystack: string[], query: string): boolean {
  const q = normalizeText(query);
  if (!q) return true;
  const text = normalizeText(haystack.join(' '));
  return q.split(' ').every((token) => text.includes(token));
}
