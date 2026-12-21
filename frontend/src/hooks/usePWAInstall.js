import { useEffect, useState, useCallback } from 'react';

const INSTALLED_STORAGE_KEY = 'fieldtracks_pwa_installed';

let deferredPrompt = null;
let initializedListeners = false;
const subscribers = new Set();

function readStoredInstalled() {
  try {
    return localStorage.getItem(INSTALLED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeStoredInstalled(value) {
  try {
    if (value) {
      localStorage.setItem(INSTALLED_STORAGE_KEY, 'true');
    } else {
      localStorage.removeItem(INSTALLED_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  if (window.navigator?.standalone === true) return true;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(display-mode: standalone)').matches;
  }
  return false;
}

function getCurrentSnapshot() {
  const installed = isStandaloneMode() || readStoredInstalled();
  return {
    canInstall: Boolean(deferredPrompt) && !installed,
    isInstalled: installed,
  };
}

function notifySubscribers() {
  const snapshot = getCurrentSnapshot();
  subscribers.forEach((cb) => cb(snapshot));
}

function ensureGlobalListeners() {
  if (initializedListeners || typeof window === 'undefined') return;
  initializedListeners = true;

  if (isStandaloneMode()) {
    writeStoredInstalled(true);
  }

  if (typeof navigator !== 'undefined' && typeof navigator.getInstalledRelatedApps === 'function') {
    navigator
      .getInstalledRelatedApps()
      .then((apps) => {
        if (Array.isArray(apps) && apps.length > 0) {
          writeStoredInstalled(true);
          notifySubscribers();
        }
      })
      .catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    writeStoredInstalled(false);
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    writeStoredInstalled(true);
    notifySubscribers();
  });
}

// Register immediately at module load so early beforeinstallprompt events are never missed
ensureGlobalListeners();

export function usePWAInstall() {
  const [state, setState] = useState(() => getCurrentSnapshot());

  useEffect(() => {
    ensureGlobalListeners();
    const handler = (next) => setState(next);
    subscribers.add(handler);
    handler(getCurrentSnapshot());
    return () => {
      subscribers.delete(handler);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return { outcome: 'unavailable' };
    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult?.outcome === 'accepted') {
        deferredPrompt = null;
        writeStoredInstalled(true);
        notifySubscribers();
      }
      return choiceResult || { outcome: 'dismissed' };
    } catch {
      return { outcome: 'error' };
    }
  }, []);

  return {
    canInstall: state.canInstall,
    isInstalled: state.isInstalled,
    promptInstall,
  };
}
