import React, { useState, useEffect } from 'react';
import { Check, Loader, AlertCircle } from 'lucide-react';
import './DraftAutoSaveIndicator.css';

export default function DraftAutoSaveIndicator({ 
  lastSaveTime, 
  isSaving = false, 
  saveError = null 
}) {
  const [timeAgo, setTimeAgo] = useState('');
  const [showSaved, setShowSaved] = useState(false);

  useEffect(() => {
    if (!lastSaveTime) {
      setTimeAgo('');
      return;
    }

    const updateTimeAgo = () => {
      const now = Date.now();
      const diff = now - lastSaveTime;
      
      if (diff < 5000) {
        setTimeAgo('just now');
      } else if (diff < 60000) {
        setTimeAgo(`${Math.floor(diff / 1000)}s ago`);
      } else if (diff < 3600000) {
        setTimeAgo(`${Math.floor(diff / 60000)}m ago`);
      } else {
        setTimeAgo(`${Math.floor(diff / 3600000)}h ago`);
      }
    };

    updateTimeAgo();
    const interval = setInterval(updateTimeAgo, 10000); // Update every 10s

    return () => clearInterval(interval);
  }, [lastSaveTime]);

  useEffect(() => {
    if (!isSaving && lastSaveTime && !saveError) {
      setShowSaved(true);
      const timer = setTimeout(() => setShowSaved(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isSaving, lastSaveTime, saveError]);

  if (saveError) {
    return (
      <div className="draft-autosave-indicator error" role="alert">
        <AlertCircle size={14} />
        <span>Save failed: {saveError}</span>
      </div>
    );
  }

  if (isSaving) {
    return (
      <div className="draft-autosave-indicator saving" aria-live="polite">
        <Loader size={14} className="spinner" />
        <span>Saving...</span>
      </div>
    );
  }

  if (showSaved) {
    return (
      <div className="draft-autosave-indicator saved" role="status" aria-live="polite">
        <Check size={14} />
        <span>Saved</span>
      </div>
    );
  }

  if (timeAgo) {
    return (
      <div className="draft-autosave-indicator idle">
        <span>Last saved {timeAgo}</span>
      </div>
    );
  }

  return null;
}
