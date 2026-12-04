/**
 * Гибридная маршрутизация:
 * - В веб-сборке (`npm run build` / dev) используем чистые URL (`/topics/scale-up`) для SEO и OpenGraph.
 * - В автономном файле (`dist-single/index.html` или `file://`) используем HashRouter (`#/topics/scale-up`).
 */
export const isHashRouterMode: boolean =
  import.meta.env.MODE === 'single' ||
  (typeof window !== 'undefined' && window.location.protocol === 'file:')

/** Внутренний href для сырых HTML-ссылок (`renderMd` / `renderSafe`). */
export function appHref(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  return isHashRouterMode ? `#${clean}` : clean
}

/** Полный URL для шаринга (портфолио, экзамен, формула песочницы). */
export function appFullUrl(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`
  if (typeof window === 'undefined') return clean
  return isHashRouterMode
    ? `${window.location.origin}${window.location.pathname}#${clean}`
    : `${window.location.origin}${clean}`
}
