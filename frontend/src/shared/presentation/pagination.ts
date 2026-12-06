export function paginate<T>(items: readonly T[], page: number, size: number): {
  items: T[]; page: number; pageCount: number; total: number; start: number; end: number;
} {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const current = Math.max(1, Math.min(Math.trunc(page), pageCount));
  const offset = (current - 1) * size;
  return {
    items: items.slice(offset, offset + size), page: current, pageCount, total,
    start: total ? offset + 1 : 0, end: Math.min(offset + size, total),
  };
}
