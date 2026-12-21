import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePWAInstall } from '../hooks/usePWAInstall';

describe('PWA Manifest & Installability', () => {
  it('has valid manifest.json with existing 192x192 and 512x512 any and maskable PNG icons', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const manifestPath = path.join(publicDir, 'manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(Array.isArray(manifest.icons)).toBe(true);

    const pngIcons = manifest.icons.filter((icon) => icon.type === 'image/png');
    expect(pngIcons.some((i) => i.sizes === '192x192' && i.purpose === 'any')).toBe(true);
    expect(pngIcons.some((i) => i.sizes === '512x512' && i.purpose === 'any')).toBe(true);
    expect(pngIcons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable')).toBe(true);

    for (const icon of manifest.icons) {
      const iconFile = path.join(publicDir, icon.src.replace(/^\//, ''));
      expect(fs.existsSync(iconFile)).toBe(true);
    }
  });

  it('captures beforeinstallprompt and triggers promptInstall', async () => {
    const { result } = renderHook(() => usePWAInstall());
    expect(result.current.canInstall).toBe(false);

    const promptMock = vi.fn().mockResolvedValue(undefined);
    const event = new Event('beforeinstallprompt');
    event.preventDefault = vi.fn();
    event.prompt = promptMock;
    event.userChoice = Promise.resolve({ outcome: 'accepted' });

    act(() => {
      window.dispatchEvent(event);
    });

    expect(event.preventDefault).toHaveBeenCalled();
    expect(result.current.canInstall).toBe(true);

    let choice;
    await act(async () => {
      choice = await result.current.promptInstall();
    });

    expect(promptMock).toHaveBeenCalledTimes(1);
    expect(choice.outcome).toBe('accepted');
    expect(result.current.canInstall).toBe(false);
    expect(result.current.isInstalled).toBe(true);
    expect(localStorage.getItem('fieldtracks_pwa_installed')).toBe('true');
  });
});
