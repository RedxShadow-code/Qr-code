/**
 * Guarantees Vite React Fast Refresh preamble globals are initialized before
 * any React component or context module evaluates in dev mode, preventing
 * "@vitejs/plugin-react can't detect preamble" errors when cached HTML or
 * Service Worker navigation responses omit or delay the inline preamble script.
 */
if (
  import.meta.hot &&
  typeof window !== 'undefined' &&
  !(window as unknown as { $RefreshReg$?: unknown }).$RefreshReg$
) {
  await import('@vitejs/plugin-react/preamble');
}

export {};
