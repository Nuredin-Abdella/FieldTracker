import React, { useState, useEffect } from 'react';
import { Check, Loader, AlertCircle } from 'lucide-react';
import './DraftAutoSaveIndicator.css';

function formatRelativeTime(timestamp) {
  const diffMs = Math.max(0, Date.now() - timestamp);
  const diffSeconds = Math.floor(diffMs / 1000);

  if (diffSeconds < 5) {
    return 'just now';
  }
  if (diffSeconds < 60) {
    return `${diffSeconds} ${diffSeconds === 1 ? 'second' : 'seconds'} ago`;
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes} ${diffMinutes === 1 ? 'minute' : 'minutes'} ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
}

export default function DraftAutoSaveIndicator({
  lastSaveTime = null,
  isSaving = false,
  saveError = null,
  position = 'corner',
  className = '',
  draftId
}) {
  const [relativeTime, setRelativeTime] = useState('');
  const [isFading, setIsFading] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    if (!lastSaveTime || isSaving || saveError) {
      setRelativeTime('');
      return;
    }

    const update = () => {
      setRelativeTime(formatRelativeTime(lastSaveTime));
    };

    update();
    const interval = setInterval(update, 10000);
    return () => clearInterval(interval);
  }, [lastSaveTime, isSaving, saveError]);

  useEffect(() => {
    if (isSaving || saveError || !lastSaveTime) {
      setIsFading(false);
      setIsHidden(false);
      return;
    }

    setIsFading(false);
    setIsHidden(false);

    const fadeTimer = setTimeout(() => {
      setIsFading(true);
    }, 3000);

    const hideTimer = setTimeout(() => {
      setIsHidden(true);
    }, 3500);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [isSaving, saveError, lastSaveTime]);

  if (!isSaving && !saveError && (!lastSaveTime || isHidden)) {
    return null;
  }

  const positionStyle =
    position === 'inline'
      ? { display: 'inline-block' }
      : { position: 'absolute', top: '16px', right: '16px' };

  const opacityStyle = !isSaving && !saveError && isFading ? { opacity: 0 } : { opacity: 1 };

  const baseStyle = {
    ...positionStyle,
    ...opacityStyle,
    transition: 'opacity 0.5s ease'
  };

  if (saveError) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={`Save error: ${saveError}`}
        data-draft-id={draftId}
        className={`draft-autosave-indicator error ${className}`.trim()}
        style={baseStyle}
      >
        <AlertCircle size={14} aria-hidden="true" />
        <span>Save failed: {saveError}</span>
      </div>
    );
  }

  if (isSaving) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label="Saving draft"
        data-draft-id={draftId}
        className={`draft-autosave-indicator saving ${className}`.trim()}
        style={baseStyle}
      >
        <Loader size={14} className="spinner" aria-hidden="true" />
        <span>Saving...</span>
      </div>
    );
  }

  const displayRelative = relativeTime || formatRelativeTime(lastSaveTime);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Draft saved ${displayRelative}`}
      data-draft-id={draftId}
      className={`draft-autosave-indicator saved ${className}`.trim()}
      style={baseStyle}
    >
      <Check size={14} aria-hidden="true" />
      <span>Saved ({displayRelative})</span>
    </div>
  );
}
