/**
 * StatusIndicator Component - Usage Example
 * 
 * This file demonstrates how to integrate the StatusIndicator component
 * into your application.
 */

import React from 'react';
import StatusIndicator from './StatusIndicator.jsx';

/**
 * Example 1: Basic Usage
 * Simply drop the component into your layout or header
 */
export function BasicExample() {
  return (
    <div style={{ padding: '20px' }}>
      <h2>Basic Status Indicator</h2>
      <StatusIndicator />
    </div>
  );
}

/**
 * Example 2: With Debug Mode (Development Only)
 * Shows additional debug information in the tooltip
 */
export function DebugExample() {
  const isDebugMode = process.env.NODE_ENV === 'development';
  
  return (
    <div style={{ padding: '20px' }}>
      <h2>Status Indicator with Debug Info</h2>
      <StatusIndicator isDebugMode={isDebugMode} />
    </div>
  );
}

/**
 * Example 3: In a Header/Navigation Bar
 * Typical placement in app header
 */
export function HeaderExample() {
  return (
    <header style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '16px 24px',
      backgroundColor: '#1f2937',
      color: '#ffffff',
    }}>
      <div>
        <h1 style={{ margin: 0 }}>FieldTracks</h1>
      </div>
      
      <nav style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        <a href="/reports" style={{ color: '#ffffff' }}>Reports</a>
        <a href="/create" style={{ color: '#ffffff' }}>Create</a>
        
        {/* Status Indicator in header */}
        <StatusIndicator />
      </nav>
    </header>
  );
}

/**
 * Example 4: Custom Styled Container
 * You can wrap it in a custom container with additional styles
 */
export function CustomStyledExample() {
  return (
    <div style={{
      position: 'fixed',
      top: '16px',
      right: '16px',
      zIndex: 1000,
      boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
      borderRadius: '12px',
      overflow: 'hidden',
    }}>
      <StatusIndicator className="custom-indicator" />
    </div>
  );
}

/**
 * Example 5: Responsive Layout
 * Different positions for mobile vs desktop
 */
export function ResponsiveExample() {
  return (
    <>
      {/* Mobile: Bottom fixed */}
      <div 
        className="mobile-only"
        style={{
          position: 'fixed',
          bottom: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1000,
        }}
      >
        <StatusIndicator />
      </div>

      {/* Desktop: Top right */}
      <div 
        className="desktop-only"
        style={{
          position: 'fixed',
          top: '16px',
          right: '16px',
          zIndex: 1000,
        }}
      >
        <StatusIndicator />
      </div>

      <style>{`
        @media (max-width: 768px) {
          .desktop-only { display: none; }
        }
        @media (min-width: 769px) {
          .mobile-only { display: none; }
        }
      `}</style>
    </>
  );
}

/**
 * Example 6: Integration with Layout Component
 * How to add to existing Layout.jsx
 */
export function LayoutIntegrationExample({ children }) {
  return (
    <div className="app-layout">
      <header className="app-header">
        <div className="header-content">
          <h1>FieldTracks</h1>
          
          {/* Add StatusIndicator to header */}
          <div className="header-actions">
            <StatusIndicator />
          </div>
        </div>
      </header>

      <main className="app-content">
        {children}
      </main>

      <footer className="app-footer">
        <p>© 2024 FieldTracks</p>
      </footer>
    </div>
  );
}

/**
 * Testing the Component
 * 
 * To test online/offline transitions in development:
 * 
 * 1. Open Chrome DevTools
 * 2. Go to Network tab
 * 3. Click the throttling dropdown (usually shows "No throttling")
 * 4. Select "Offline"
 * 
 * The StatusIndicator will update to show offline status and pending operations.
 * 
 * Or use the NetworkStatusMonitor directly:
 * 
 * ```javascript
 * import networkStatusMonitor from '../services/offline/NetworkStatusMonitor';
 * 
 * // Force offline for testing
 * networkStatusMonitor.forceStatus('offline');
 * 
 * // Resume normal detection
 * networkStatusMonitor.clearForcedStatus();
 * ```
 */

export default BasicExample;
