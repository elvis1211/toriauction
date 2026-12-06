const INTERNAL_ORIGIN = "https://torii.invalid";

export function loginDestination(next: string | null): string | undefined {
  if (!next?.startsWith("/")) return undefined;
  try {
    const url = new URL(next, INTERNAL_ORIGIN);
    const path = decodeURIComponent(url.pathname);
    if (url.origin !== INTERNAL_ORIGIN || path.startsWith("//") || path.startsWith("/\\")) return undefined;
    return url.pathname + url.search + url.hash;
  } catch {
    return undefined;
  }
}
