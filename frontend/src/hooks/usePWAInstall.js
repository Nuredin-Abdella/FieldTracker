import { useEffect, useState, useCallback } from 'react';

let deferredPrompt = null;
let installedState = false;
let initializedListeners = false;
const subscribers = new Set();

function isStandaloneMode() {
  if (typeof window === 'undefined') return false;
  if (window.navigator?.standalone === true) return true;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(display-mode: standalone)').matches;
  }
  return false;
}

function notifySubscribers() {
  const snapshot = {
    canInstall: Boolean(deferredPrompt) && !installedState && !isStandaloneMode(),
    isInstalled: installedState || isStandaloneMode(),
  };
  subscribers.forEach((cb) => cb(snapshot));
}

function ensureGlobalListeners() {
  if (initializedListeners || typeof window === 'undefined') return;
  initializedListeners = true;

  if (isStandaloneMode()) {
    installedState = true;
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedState = true;
    notifySubscribers();
  });
}

// Register immediately at module load so early beforeinstallprompt events are never missed
ensureGlobalListeners();

export function usePWAInstall() {
  const [state, setState] = useState(() => ({
    canInstall: Boolean(deferredPrompt) && !installedState && !isStandaloneMode(),
    isInstalled: installedState || isStandaloneMode(),
  }));

  useEffect(() => {
    ensureGlobalListeners();
    const handler = (next) => setState(next);
    subscribers.add(handler);
    handler({
      canInstall: Boolean(deferredPrompt) && !installedState && !isStandaloneMode(),
      isInstalled: installedState || isStandaloneMode(),
    });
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
        installedState = true;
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
