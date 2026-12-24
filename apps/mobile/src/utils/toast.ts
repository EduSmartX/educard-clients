/**
 * Toast utility — event-based bridge to the ToastProvider.
 * Used in non-component code (hooks, services) where React context isn't available.
 */

type ToastType = 'success' | 'error' | 'info' | 'warning';
type ToastListener = (type: ToastType, message: string) => void;

const listeners: Set<ToastListener> = new Set();

// Deduplication: prevent same toast showing twice within 1 second
let lastToastKey = '';
let lastToastTime = 0;

/** Show a toast; before ToastProvider mounts, development builds log it instead. */
export function showToast(type: ToastType, message: string): void {
  const key = `${type}:${message}`;
  const now = Date.now();
  if (key === lastToastKey && now - lastToastTime < 1000) {
    return;
  }
  lastToastKey = key;
  lastToastTime = now;

  if (listeners.size > 0) {
    listeners.forEach(listener => listener(type, message));
  } else if (__DEV__) {
    console.log(`[Toast:${type}] ${message}`);
  }
}

export function subscribeToToasts(listener: ToastListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
