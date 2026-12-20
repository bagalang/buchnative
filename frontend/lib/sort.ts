export function newestFirst<T>(
  rows: T[],
  dateOf?: (row: T) => string | undefined
): T[] {
  const idOf = (r: T) => (r as { id?: number }).id ?? 0;
  return [...rows].sort((a, b) => {
    const da = (dateOf?.(a) ?? "").slice(0, 10);
    const db = (dateOf?.(b) ?? "").slice(0, 10);
    if (da !== db) return da < db ? 1 : -1;
    return idOf(b) - idOf(a);
  });
}
