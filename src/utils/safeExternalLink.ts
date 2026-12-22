/**
 * Iframe-safe external link launcher.
 * Avoids `window.open` popups that are blocked inside embedded preview iframes,
 * using a detached `<a rel="noopener noreferrer">` click and optional clipboard fallback.
 */

export interface OpenExternalResult {
  opened: boolean;
  copied: boolean;
  url: string;
}

export async function openExternalSafely(url: string): Promise<OpenExternalResult> {
  if (!url || typeof window === 'undefined' || typeof document === 'undefined') {
    return { opened: false, copied: false, url };
  }

  let opened = false;
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    opened = true;
  } catch {
    opened = false;
  }

  let copied = false;
  if (!opened && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      copied = false;
    }
  }

  return { opened, copied, url };
}

/**
 * Checks whether the app is currently running inside an iframe (e.g. preview sandbox).
 */
export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Logs diagnostic messages only during local development so production consoles remain quiet.
 */
export function devLog(...args: unknown[]): void {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.info(...args);
  }
}
