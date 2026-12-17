/**
 * Builds `<base>/<path>?token=<token>` with exactly one `/` between base and
 * path (`app://` + `activate` -> `app://activate?token=...`).
 */
export function buildAppLink(base: string, path: string, token: string): string {
  const cleanPath = path.replace(/^\/+/, '');
  // A scheme-only base (`app://`) already ends in the separator.
  const prefix = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\/$/.test(base)
    ? base
    : `${base.replace(/\/+$/, '')}/`;
  return `${prefix}${cleanPath}?token=${encodeURIComponent(token)}`;
}
