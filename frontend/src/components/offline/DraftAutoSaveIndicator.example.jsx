import React, { useState, useEffect } from 'react';
import DraftAutoSaveIndicator from './DraftAutoSaveIndicator';

/**
 * Example usage of DraftAutoSaveIndicator component
 * 
 * This example shows how to integrate the auto-save indicator
 * in a report creation or editing form.
 */

// Example 1: Basic usage with corner positioning
export const BasicExample = () => {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaveTime, setLastSaveTime] = useState(null);
  const [saveError, setSaveError] = useState(null);

  const handleAutoSave = async () => {
    setIsSaving(true);
    setSaveError(null);

    try {
      // Simulate auto-save operation
      await new Promise(resolve => setTimeout(resolve, 1000));
      setLastSaveTime(Date.now());
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ position: 'relative', padding: '24px', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
      <h2>Create New Report</h2>
      
      {/* Auto-save indicator positioned in corner */}
      <DraftAutoSaveIndicator
        draftId="draft-123"
        lastSaveTime={lastSaveTime}
        isSaving={isSaving}
        saveError={saveError}
        position="corner"
      />
      
      <form>
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="title">Title</label>
          <input
            id="title"
            type="text"
            style={{ width: '100%', padding: '8px', marginTop: '4px' }}
          />
        </div>
        
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            rows="4"
            style={{ width: '100%', padding: '8px', marginTop: '4px' }}
          />
        </div>
        
        <button type="button" onClick={handleAutoSave}>
          Trigger Auto-Save
        </button>
      </form>
    </div>
  );
};

// Example 2: Inline positioning below submit button
export const InlineExample = () => {
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaveTime, setLastSaveTime] = useState(null);
  const [saveError, setSaveError] = useState(null);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);

    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      setLastSaveTime(Date.now());
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <h2>Edit Report</h2>
      
      <form>
        <div style={{ marginBottom: '16px' }}>
          <label>Priority</label>
          <select style={{ width: '100%', padding: '8px', marginTop: '4px' }}>
            <option>Low</option>
            <option>Medium</option>
            <option>High</option>
          </select>
        </div>
        
        <button type="button" onClick={handleSave}>
          Save Draft
        </button>
        
        {/* Auto-save indicator positioned inline below button */}
        <DraftAutoSaveIndicator
          lastSaveTime={lastSaveTime}
          isSaving={isSaving}
          saveError={saveError}
          position="inline"
        />
      </form>
    </div>
  );
};

// Example 3: Integration with DraftManager auto-save
export const DraftManagerIntegration = () => {
  const [draftId] = useState('draft-456');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium'
  });
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaveTime, setLastSaveTime] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [autoSaveTimer, setAutoSaveTimer] = useState(null);

  // Auto-save every 30 seconds
  useEffect(() => {
    const timer = setInterval(async () => {
      if (formData.title || formData.description) {
        await performAutoSave();
      }
    }, 30000); // 30 seconds

    setAutoSaveTimer(timer);

    return () => {
      if (timer) {
        clearInterval(timer);
      }
    };
  }, [formData]);

  const performAutoSave = async () => {
    setIsSaving(true);
    setSaveError(null);

    try {
      // Simulate DraftManager.saveDraft() call
      console.log('Auto-saving draft:', draftId, formData);
      await new Promise(resolve => setTimeout(resolve, 800));
      
      setLastSaveTime(Date.now());
      console.log('Draft auto-saved successfully');
    } catch (error) {
      console.error('Auto-save failed:', error);
      setSaveError(error.message || 'Failed to save');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div style={{ position: 'relative', padding: '24px', maxWidth: '600px' }}>
      <h2>Create Report (Auto-save enabled)</h2>
      <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '16px' }}>
        Your changes are automatically saved every 30 seconds
      </p>
      
      {/* Auto-save indicator in corner */}
      <DraftAutoSaveIndicator
        draftId={draftId}
        lastSaveTime={lastSaveTime}
        isSaving={isSaving}
        saveError={saveError}
        position="corner"
      />
      
      <form>
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="title">Title</label>
          <input
            id="title"
            name="title"
            type="text"
            value={formData.title}
            onChange={handleChange}
            style={{ width: '100%', padding: '8px', marginTop: '4px', border: '1px solid #d1d5db', borderRadius: '4px' }}
            placeholder="Enter report title..."
          />
        </div>
        
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            rows="6"
            value={formData.description}
            onChange={handleChange}
            style={{ width: '100%', padding: '8px', marginTop: '4px', border: '1px solid #d1d5db', borderRadius: '4px' }}
            placeholder="Describe the issue..."
          />
        </div>
        
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="priority">Priority</label>
          <select
            id="priority"
            name="priority"
            value={formData.priority}
            onChange={handleChange}
            style={{ width: '100%', padding: '8px', marginTop: '4px', border: '1px solid #d1d5db', borderRadius: '4px' }}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            type="button"
            onClick={performAutoSave}
            style={{
              padding: '8px 16px',
              backgroundColor: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Save Now
          </button>
          
          <button
            type="submit"
            style={{
              padding: '8px 16px',
              backgroundColor: '#16a34a',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Submit Report
          </button>
        </div>
      </form>
    </div>
  );
};

// Example 4: Error state demonstration
export const ErrorStateExample = () => {
  const [lastSaveTime, setLastSaveTime] = useState(Date.now() - 120000); // 2 minutes ago
  const [saveError, setSaveError] = useState('Storage quota exceeded');

  const handleRetry = () => {
    setSaveError(null);
    // Retry logic here
  };

  return (
    <div style={{ position: 'relative', padding: '24px', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
      <h2>Report Form (Error State)</h2>
      
      {/* Show error state */}
      <DraftAutoSaveIndicator
        lastSaveTime={lastSaveTime}
        isSaving={false}
        saveError={saveError}
        position="corner"
      />
      
      <p style={{ color: '#dc2626', marginBottom: '16px' }}>
        Auto-save failed. Your changes may not be saved.
      </p>
      
      <button onClick={handleRetry}>
        Retry Save
      </button>
    </div>
  );
};

// Example 5: All states demonstration
export const AllStatesDemo = () => {
  const [currentState, setCurrentState] = useState('idle');
  const [lastSaveTime, setLastSaveTime] = useState(null);

  const states = {
    idle: { isSaving: false, lastSaveTime: null, saveError: null },
    saving: { isSaving: true, lastSaveTime: null, saveError: null },
    saved: { isSaving: false, lastSaveTime: Date.now(), saveError: null },
    'saved-old': { isSaving: false, lastSaveTime: Date.now() - 180000, saveError: null }, // 3 min ago
    error: { isSaving: false, lastSaveTime: null, saveError: 'Network connection lost' }
  };

  return (
    <div style={{ padding: '24px' }}>
      <h2>All States Demo</h2>
      
      <div style={{ marginBottom: '24px' }}>
        <p style={{ marginBottom: '12px' }}>Select a state to preview:</p>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {Object.keys(states).map(state => (
            <button
              key={state}
              onClick={() => setCurrentState(state)}
              style={{
                padding: '6px 12px',
                backgroundColor: currentState === state ? '#2563eb' : '#e5e7eb',
                color: currentState === state ? 'white' : '#374151',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              {state}
            </button>
          ))}
        </div>
      </div>
      
      <div style={{ position: 'relative', padding: '48px', border: '2px dashed #d1d5db', borderRadius: '8px', minHeight: '200px' }}>
        <p style={{ color: '#6b7280', marginBottom: '16px' }}>
          Current state: <strong>{currentState}</strong>
        </p>
        
        {currentState !== 'idle' && (
          <DraftAutoSaveIndicator
            {...states[currentState]}
            position="corner"
          />
        )}
      </div>
    </div>
  );
};

// Export all examples for Storybook or documentation
export default {
  BasicExample,
  InlineExample,
  DraftManagerIntegration,
  ErrorStateExample,
  AllStatesDemo
};

