import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import DraftAutoSaveIndicator from './DraftAutoSaveIndicator.jsx';

describe('DraftAutoSaveIndicator', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('Saving State', () => {
    it('should display "Saving..." with spinner when isSaving is true', () => {
      render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      expect(screen.getByText('Saving...')).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'Saving draft');
    });

    it('should show spinner icon when saving', () => {
      const { container } = render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      const spinner = container.querySelector('svg');
      expect(spinner).toBeInTheDocument();
    });

    it('should not fade out while saving', async () => {
      const { container } = render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      const indicator = container.querySelector('.draft-autosave-indicator');
      
      // Wait longer than fade-out timer
      await act(async () => {
        vi.advanceTimersByTime(5000);
      });
      
      expect(indicator).toBeInTheDocument();
    });
  });

  describe('Saved State', () => {
    it('should display "Saved" with checkmark when save completes', () => {
      const now = Date.now();
      render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now}
          saveError={null}
        />
      );

      expect(screen.getByText(/Saved/)).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveAttribute('aria-label', expect.stringContaining('Draft saved'));
    });

    it('should display "just now" for recent saves (< 5 seconds)', () => {
      const now = Date.now();
      render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now - 2000} // 2 seconds ago
          saveError={null}
        />
      );

      expect(screen.getByText(/just now/)).toBeInTheDocument();
    });

    it('should display relative time in seconds', () => {
      const now = Date.now();
      render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now - 30000} // 30 seconds ago
          saveError={null}
        />
      );

      expect(screen.getByText(/30 seconds ago/)).toBeInTheDocument();
    });

    it('should display relative time in minutes', () => {
      const now = Date.now();
      render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now - 120000} // 2 minutes ago
          saveError={null}
        />
      );

      expect(screen.getByText(/2 minutes ago/)).toBeInTheDocument();
    });

    it('should display relative time in hours', () => {
      const now = Date.now();
      render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now - 7200000} // 2 hours ago
          saveError={null}
        />
      );

      expect(screen.getByText(/2 hours ago/)).toBeInTheDocument();
    });

    it('should display relative time in days', () => {
      const now = Date.now();
      render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now - 172800000} // 2 days ago
          saveError={null}
        />
      );

      expect(screen.getByText(/2 days ago/)).toBeInTheDocument();
    });

    it('should use singular form for 1 minute', () => {
      const now = Date.now();
      render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now - 60000} // 1 minute ago
          saveError={null}
        />
      );

      expect(screen.getByText(/1 minute ago/)).toBeInTheDocument();
    });

    it('should fade out after 3 seconds in saved state', async () => {
      const now = Date.now();
      const { container } = render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now}
          saveError={null}
        />
      );

      const indicator = container.querySelector('.draft-autosave-indicator');
      expect(indicator).toBeInTheDocument();

      // After 3 seconds, should start fading
      await act(async () => {
        vi.advanceTimersByTime(3000);
      });
      
      expect(indicator).toHaveStyle({ opacity: '0' });

      // After fade animation (500ms more), should be removed
      await act(async () => {
        vi.advanceTimersByTime(500);
      });
      
      expect(container.querySelector('.draft-autosave-indicator')).not.toBeInTheDocument();
    });

    it('should update relative time display when lastSaveTime changes', async () => {
      const now = Date.now();
      
      const { rerender } = render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now - 60000} // 1 minute ago
          saveError={null}
        />
      );

      expect(screen.getByText(/1 minute ago/)).toBeInTheDocument();

      // Rerender with a different lastSaveTime
      rerender(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now - 120000} // 2 minutes ago
          saveError={null}
        />
      );

      expect(screen.getByText(/2 minutes ago/)).toBeInTheDocument();
    });
  });

  describe('Error State', () => {
    it('should display error message with alert icon when saveError is set', () => {
      render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={null}
          saveError="Network error"
        />
      );

      expect(screen.getByText(/Save failed: Network error/)).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'Save error: Network error');
    });

    it('should not fade out error state', async () => {
      const { container } = render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={null}
          saveError="Quota exceeded"
        />
      );

      const indicator = container.querySelector('.draft-autosave-indicator');
      
      // Wait longer than fade-out timer
      await act(async () => {
        vi.advanceTimersByTime(5000);
      });
      
      expect(indicator).toBeInTheDocument();
    });

    it('should display different error messages', () => {
      const { rerender } = render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={null}
          saveError="Quota exceeded"
        />
      );

      expect(screen.getByText(/Save failed: Quota exceeded/)).toBeInTheDocument();

      rerender(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={null}
          saveError="Database locked"
        />
      );

      expect(screen.getByText(/Save failed: Database locked/)).toBeInTheDocument();
    });
  });

  describe('State Transitions', () => {
    it('should transition from saving to saved', async () => {
      const { rerender } = render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      expect(screen.getByText('Saving...')).toBeInTheDocument();

      const now = Date.now();
      rerender(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now}
          saveError={null}
        />
      );

      expect(screen.getByText(/Saved/)).toBeInTheDocument();
    });

    it('should transition from saving to error', async () => {
      const { rerender } = render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      expect(screen.getByText('Saving...')).toBeInTheDocument();

      rerender(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={null}
          saveError="Network error"
        />
      );

      expect(screen.getByText(/Save failed: Network error/)).toBeInTheDocument();
    });

    it('should transition from error to saving', async () => {
      const { rerender } = render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={null}
          saveError="Network error"
        />
      );

      expect(screen.getByText(/Save failed: Network error/)).toBeInTheDocument();

      rerender(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      expect(screen.getByText('Saving...')).toBeInTheDocument();
    });
  });

  describe('Positioning', () => {
    it('should apply corner positioning by default', () => {
      const { container } = render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      const indicator = container.querySelector('.draft-autosave-indicator');
      const styles = window.getComputedStyle(indicator);
      
      expect(indicator).toHaveStyle({ position: 'absolute' });
    });

    it('should apply inline positioning when specified', () => {
      const { container } = render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
          position="inline"
        />
      );

      const indicator = container.querySelector('.draft-autosave-indicator');
      
      expect(indicator).toHaveStyle({ display: 'inline-block' });
    });
  });

  describe('Visibility', () => {
    it('should not render when no state is active', () => {
      const { container } = render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={null}
          saveError={null}
        />
      );

      expect(container.querySelector('.draft-autosave-indicator')).not.toBeInTheDocument();
    });

    it('should become visible when saving starts', async () => {
      const { container, rerender } = render(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={null}
          saveError={null}
        />
      );

      expect(container.querySelector('.draft-autosave-indicator')).not.toBeInTheDocument();

      rerender(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      expect(container.querySelector('.draft-autosave-indicator')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have role="status" for screen readers', () => {
      render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('should have aria-live="polite" for live updates', () => {
      render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      const status = screen.getByRole('status');
      expect(status).toHaveAttribute('aria-live', 'polite');
    });

    it('should have descriptive aria-label for each state', () => {
      const { rerender } = render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'Saving draft');

      const now = Date.now();
      rerender(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={now}
          saveError={null}
        />
      );

      expect(screen.getByRole('status')).toHaveAttribute('aria-label', expect.stringContaining('Draft saved'));

      rerender(
        <DraftAutoSaveIndicator
          isSaving={false}
          lastSaveTime={null}
          saveError="Network error"
        />
      );

      expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'Save error: Network error');
    });

    it('should mark icons as aria-hidden', () => {
      const { container } = render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      const icon = container.querySelector('svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    });
  });

  describe('Custom Props', () => {
    it('should apply custom className', () => {
      const { container } = render(
        <DraftAutoSaveIndicator
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
          className="custom-class"
        />
      );

      const indicator = container.querySelector('.draft-autosave-indicator');
      expect(indicator).toHaveClass('custom-class');
    });

    it('should accept draftId prop for debugging', () => {
      render(
        <DraftAutoSaveIndicator
          draftId="draft-123"
          isSaving={true}
          lastSaveTime={null}
          saveError={null}
        />
      );

      // Component should render without errors
      expect(screen.getByText('Saving...')).toBeInTheDocument();
    });
  });
});

