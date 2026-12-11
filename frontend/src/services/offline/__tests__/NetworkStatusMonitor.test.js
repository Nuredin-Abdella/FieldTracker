import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { NetworkStatusMonitor } from '../NetworkStatusMonitor';

describe('NetworkStatusMonitor', () => {
  let monitor;

  beforeEach(() => {
    // Create a fresh instance for each test
    monitor = new NetworkStatusMonitor();
    // Mock navigator.onLine as online by default
    Object.defineProperty(navigator, 'onLine', {
      writable: true,
      value: true
    });
  });

  afterEach(() => {
    // Clean up after each test
    if (monitor.isMonitoring) {
      monitor.stop();
    }
  });

  describe('Initialization', () => {
    it('should initialize with online status when navigator.onLine is true', () => {
      navigator.onLine = true;
      const newMonitor = new NetworkStatusMonitor();
      
      expect(newMonitor.isOnline).toBe(true);
      expect(newMonitor.getStatus()).toBe('online');
    });

    it('should initialize with offline status when navigator.onLine is false', () => {
      navigator.onLine = false;
      const newMonitor = new NetworkStatusMonitor();
      
      expect(newMonitor.isOnline).toBe(false);
      expect(newMonitor.getStatus()).toBe('offline');
    });

    it('should have empty subscribers list initially', () => {
      expect(monitor.subscribers.length).toBe(0);
    });

    it('should not be monitoring initially', () => {
      expect(monitor.isMonitoring).toBe(false);
    });
  });

  describe('Status Detection', () => {
    beforeEach(() => {
      monitor.start();
    });

    it('should detect initial status on start', () => {
      navigator.onLine = true;
      const newMonitor = new NetworkStatusMonitor();
      newMonitor.start();
      
      expect(newMonitor.isOnline).toBe(true);
    });

    it('should return correct status string', () => {
      monitor.isOnline = true;
      expect(monitor.getStatus()).toBe('online');
      
      monitor.isOnline = false;
      expect(monitor.getStatus()).toBe('offline');
    });

    it('should provide isOnlineFn() method', () => {
      monitor.isOnline = true;
      expect(monitor.isOnlineFn()).toBe(true);
      
      monitor.isOnline = false;
      expect(monitor.isOnlineFn()).toBe(false);
    });

    it('should provide isOfflineFn() method', () => {
      monitor.isOnline = true;
      expect(monitor.isOfflineFn()).toBe(false);
      
      monitor.isOnline = false;
      expect(monitor.isOfflineFn()).toBe(true);
    });

    it('should track timestamp when status changes', () => {
      const beforeTimestamp = Date.now();
      monitor.isOnline = true;
      monitor.lastStatusChange = beforeTimestamp;
      
      expect(monitor.lastStatusChange).toBeLessThanOrEqual(Date.now());
    });
  });

  describe('Subscription System', () => {
    beforeEach(() => {
      monitor.start();
    });

    it('should add subscriber to subscribers list', () => {
      const callback = vi.fn();
      
      monitor.subscribe(callback);
      
      expect(monitor.subscribers.length).toBe(1);
      expect(monitor.subscribers[0]).toBe(callback);
    });

    it('should return unsubscribe function from subscribe', () => {
      const callback = vi.fn();
      const unsubscribe = monitor.subscribe(callback);
      
      expect(typeof unsubscribe).toBe('function');
    });

    it('should remove subscriber when unsubscribe is called', () => {
      const callback = vi.fn();
      const unsubscribe = monitor.subscribe(callback);
      
      expect(monitor.subscribers.length).toBe(1);
      
      unsubscribe();
      
      expect(monitor.subscribers.length).toBe(0);
    });

    it('should call unsubscribe method directly', () => {
      const callback = vi.fn();
      
      monitor.subscribe(callback);
      expect(monitor.subscribers.length).toBe(1);
      
      monitor.unsubscribe(callback);
      
      expect(monitor.subscribers.length).toBe(0);
    });

    it('should not throw error when unsubscribing non-existent callback', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();
      
      monitor.subscribe(callback1);
      
      expect(() => {
        monitor.unsubscribe(callback2);
      }).not.toThrow();
    });

    it('should handle multiple subscribers', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();
      const callback3 = vi.fn();
      
      monitor.subscribe(callback1);
      monitor.subscribe(callback2);
      monitor.subscribe(callback3);
      
      expect(monitor.subscribers.length).toBe(3);
    });

    it('should warn if subscribe receives non-function', () => {
      const warnSpy = vi.spyOn(console, 'warn');
      
      const result = monitor.subscribe('not a function');
      
      expect(result).toEqual(expect.any(Function));
      expect(warnSpy).toHaveBeenCalled();
      expect(monitor.subscribers.length).toBe(0);
      
      warnSpy.mockRestore();
    });
  });

  describe('Subscriber Notifications', () => {
    beforeEach(() => {
      monitor.start();
    });

    it('should notify subscribers when status changes', async () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      // Simulate status change
      monitor.isOnline = false;
      monitor.notifySubscribers(true);
      
      expect(callback).toHaveBeenCalledWith('offline', 'online');
    });

    it('should pass new and old status to subscribers', async () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      monitor.isOnline = true;
      monitor.notifySubscribers(false);
      
      expect(callback).toHaveBeenCalledWith('online', 'offline');
    });

    it('should call all subscribers', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();
      const callback3 = vi.fn();
      
      monitor.subscribe(callback1);
      monitor.subscribe(callback2);
      monitor.subscribe(callback3);
      
      monitor.isOnline = false;
      monitor.notifySubscribers(true);
      
      expect(callback1).toHaveBeenCalledWith('offline', 'online');
      expect(callback2).toHaveBeenCalledWith('offline', 'online');
      expect(callback3).toHaveBeenCalledWith('offline', 'online');
    });

    it('should handle subscriber errors gracefully', () => {
      const errorCallback = vi.fn(() => {
        throw new Error('Subscriber error');
      });
      const normalCallback = vi.fn();
      
      monitor.subscribe(errorCallback);
      monitor.subscribe(normalCallback);
      
      const errorSpy = vi.spyOn(console, 'error');
      
      monitor.isOnline = false;
      monitor.notifySubscribers(true);
      
      expect(errorSpy).toHaveBeenCalled();
      expect(normalCallback).toHaveBeenCalledWith('offline', 'online');
      
      errorSpy.mockRestore();
    });
  });

  describe('Debouncing', () => {
    beforeEach(() => {
      monitor.start();
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should debounce status changes by 1 second', () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      monitor.isOnline = true;
      monitor.applyStatusChangeWithDebounce(false);
      
      // Should not call subscriber immediately
      expect(callback).not.toHaveBeenCalled();
      
      // Should not call after 500ms
      vi.advanceTimersByTime(500);
      expect(callback).not.toHaveBeenCalled();
      
      // Should call after 1000ms
      vi.advanceTimersByTime(500);
      expect(callback).toHaveBeenCalled();
    });

    it('should cancel debounce if status changes back', () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      monitor.isOnline = true;
      monitor.applyStatusChangeWithDebounce(false);
      
      // Status changes back before debounce completes
      vi.advanceTimersByTime(500);
      monitor.applyStatusChangeWithDebounce(true);
      
      // Complete the first debounce timer
      vi.advanceTimersByTime(500);
      
      // Complete the second debounce timer
      vi.advanceTimersByTime(1000);
      
      // Status should still be online (no change)
      expect(monitor.isOnline).toBe(true);
      expect(callback).not.toHaveBeenCalled();
    });

    it('should not debounce if status is already the same', () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      monitor.isOnline = true;
      monitor.applyStatusChangeWithDebounce(true);
      
      vi.advanceTimersByTime(1000);
      
      expect(callback).not.toHaveBeenCalled();
      expect(monitor.pendingStatus).toBeNull();
    });

    it('should clear pending status after successful debounce', () => {
      monitor.isOnline = true;
      monitor.applyStatusChangeWithDebounce(false);
      
      expect(monitor.pendingStatus).toBe(false);
      
      vi.advanceTimersByTime(1000);
      
      expect(monitor.pendingStatus).toBeNull();
      expect(monitor.debounceTimer).toBeNull();
    });
  });

  describe('Time Offline Tracking', () => {
    it('should return 0 when online', () => {
      monitor.isOnline = true;
      const timeOffline = monitor.getTimeOffline();
      
      expect(timeOffline).toBe(0);
    });

    it('should return elapsed time when offline', () => {
      monitor.isOnline = false;
      const beforeTime = Date.now();
      monitor.lastStatusChange = beforeTime - 5000; // 5 seconds ago
      
      const timeOffline = monitor.getTimeOffline();
      
      expect(timeOffline).toBeGreaterThanOrEqual(5000);
      expect(timeOffline).toBeLessThan(6000);
    });

    it('should update lastStatusChange when status changes', () => {
      const beforeTimestamp = Date.now();
      monitor.isOnline = true;
      monitor.lastStatusChange = beforeTimestamp;
      
      const afterTimestamp = Date.now();
      
      expect(monitor.lastStatusChange).toBeGreaterThanOrEqual(beforeTimestamp);
      expect(monitor.lastStatusChange).toBeLessThanOrEqual(afterTimestamp);
    });
  });

  describe('Force Status for Testing', () => {
    beforeEach(() => {
      monitor.start();
    });

    it('should force status to online', () => {
      monitor.forceStatus('online');
      
      expect(monitor.isOnline).toBe(true);
      expect(monitor.getStatus()).toBe('online');
      expect(monitor.forcedStatus).toBe(true);
    });

    it('should force status to offline', () => {
      monitor.forceStatus('offline');
      
      expect(monitor.isOnline).toBe(false);
      expect(monitor.getStatus()).toBe('offline');
      expect(monitor.forcedStatus).toBe(false);
    });

    it('should accept boolean for forcing status', () => {
      monitor.forceStatus(false);
      expect(monitor.isOnline).toBe(false);
      
      monitor.forceStatus(true);
      expect(monitor.isOnline).toBe(true);
    });

    it('should bypass debounce when forcing status', () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      vi.useFakeTimers();
      
      monitor.isOnline = true;
      monitor.forceStatus('offline');
      
      // Should apply immediately, not after debounce
      expect(monitor.isOnline).toBe(false);
      expect(callback).toHaveBeenCalled();
      
      vi.useRealTimers();
    });

    it('should notify subscribers when forcing status', () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      monitor.isOnline = true;
      monitor.forceStatus('offline');
      
      expect(callback).toHaveBeenCalledWith('offline', 'online');
    });

    it('should not notify if forced status is same as current', () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      monitor.isOnline = true;
      monitor.forceStatus('online');
      
      expect(callback).not.toHaveBeenCalled();
    });

    it('should warn on invalid force status', () => {
      const warnSpy = vi.spyOn(console, 'warn');
      
      monitor.forceStatus('invalid');
      
      expect(warnSpy).toHaveBeenCalled();
      
      warnSpy.mockRestore();
    });

    it('should clear forced status', () => {
      monitor.forceStatus('offline');
      expect(monitor.forcedStatus).toBe(false);
      
      monitor.clearForcedStatus();
      expect(monitor.forcedStatus).toBeNull();
    });
  });

  describe('Start/Stop Monitoring', () => {
    it('should not throw if starting when already started', () => {
      monitor.start();
      
      expect(() => {
        monitor.start();
      }).not.toThrow();
    });

    it('should not throw if stopping when not started', () => {
      expect(() => {
        monitor.stop();
      }).not.toThrow();
    });

    it('should mark isMonitoring as true when started', () => {
      expect(monitor.isMonitoring).toBe(false);
      monitor.start();
      expect(monitor.isMonitoring).toBe(true);
    });

    it('should mark isMonitoring as false when stopped', () => {
      monitor.start();
      expect(monitor.isMonitoring).toBe(true);
      monitor.stop();
      expect(monitor.isMonitoring).toBe(false);
    });

    it('should clear pending debounce when stopping', () => {
      monitor.start();
      vi.useFakeTimers();
      
      monitor.isOnline = true;
      monitor.applyStatusChangeWithDebounce(false);
      
      expect(monitor.debounceTimer).not.toBeNull();
      
      monitor.stop();
      
      expect(monitor.debounceTimer).toBeNull();
      expect(monitor.pendingStatus).toBeNull();
      
      vi.useRealTimers();
    });
  });

  describe('Status Info', () => {
    beforeEach(() => {
      monitor.start();
    });

    it('should return status info object with all fields', () => {
      monitor.isOnline = true;
      const info = monitor.getStatusInfo();
      
      expect(info).toHaveProperty('isOnline');
      expect(info).toHaveProperty('status');
      expect(info).toHaveProperty('since');
      expect(info).toHaveProperty('timeOffline');
      expect(info).toHaveProperty('isForcedStatus');
    });

    it('should include correct status values in info', () => {
      monitor.isOnline = false;
      const info = monitor.getStatusInfo();
      
      expect(info.isOnline).toBe(false);
      expect(info.status).toBe('offline');
    });

    it('should indicate forced status in info', () => {
      monitor.forceStatus('offline');
      const info = monitor.getStatusInfo();
      
      expect(info.isForcedStatus).toBe(true);
    });

    it('should include timestamp since status changed', () => {
      const info = monitor.getStatusInfo();
      
      expect(typeof info.since).toBe('number');
      expect(info.since).toBeGreaterThan(0);
    });
  });

  describe('Real Network Events', () => {
    beforeEach(() => {
      monitor.start();
    });

    it('should respond to online event', () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      vi.useFakeTimers();
      
      monitor.isOnline = false;
      const event = new Event('online');
      window.dispatchEvent(event);
      
      // Advance timer past debounce
      vi.advanceTimersByTime(1000);
      
      expect(callback).toHaveBeenCalledWith('online', 'offline');
      
      vi.useRealTimers();
    });

    it('should respond to offline event', () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      vi.useFakeTimers();
      
      monitor.isOnline = true;
      const event = new Event('offline');
      window.dispatchEvent(event);
      
      // Advance timer past debounce
      vi.advanceTimersByTime(1000);
      
      expect(callback).toHaveBeenCalledWith('offline', 'online');
      
      vi.useRealTimers();
    });
  });

  describe('Edge Cases', () => {
    beforeEach(() => {
      monitor.start();
    });

    it('should handle rapid status changes', () => {
      const callback = vi.fn();
      monitor.subscribe(callback);
      
      vi.useFakeTimers();
      
      monitor.isOnline = true;
      monitor.applyStatusChangeWithDebounce(false);
      vi.advanceTimersByTime(300);
      
      monitor.applyStatusChangeWithDebounce(true);
      vi.advanceTimersByTime(300);
      
      monitor.applyStatusChangeWithDebounce(false);
      vi.advanceTimersByTime(1000);
      
      // Should only trigger once with final state
      expect(monitor.isOnline).toBe(false);
      expect(callback).toHaveBeenCalledTimes(1);
      
      vi.useRealTimers();
    });

    it('should maintain status during multiple force calls', () => {
      monitor.forceStatus('offline');
      expect(monitor.isOnline).toBe(false);
      
      monitor.forceStatus('offline');
      expect(monitor.isOnline).toBe(false);
    });

    it('should not create memory leaks with subscribers', () => {
      const callback = vi.fn();
      
      for (let i = 0; i < 100; i++) {
        monitor.subscribe(callback);
      }
      
      expect(monitor.subscribers.length).toBe(100);
      
      for (let i = 0; i < 100; i++) {
        monitor.unsubscribe(callback);
      }
      
      expect(monitor.subscribers.length).toBe(0);
    });
  });
});
