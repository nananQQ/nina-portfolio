// Resolve public assets against Vite's base without changing stored content paths.
export function assetUrl(path, base = import.meta.env?.BASE_URL ?? "./") {
  if (!path || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(path)) return path || "";
  return `${base.replace(/\/?$/, "/")}${path.replace(/^\/+/, "")}`;
}
