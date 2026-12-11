import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import App from '../App'

// Mock all offline services
vi.mock('../services/offline/OfflineDatabase', () => ({
  default: {
    initialize: vi.fn(() => Promise.resolve()),
    getDatabase: vi.fn()
  }
}))

vi.mock('../services/offline/NetworkStatusMonitor', () => ({
  default: {
    start: vi.fn(),
    stop: vi.fn(),
    getStatusInfo: vi.fn(() => ({ status: 'online', isOnline: true })),
    isMonitoring: false
  }
}))

vi.mock('../services/offline/OperationQueue', () => ({
  default: {
    initialize: vi.fn(() => Promise.resolve()),
    getCount: vi.fn(() => Promise.resolve(0))
  }
}))

vi.mock('../services/offline/PersistenceLayer', () => ({
  default: {
    reports: {},
    drafts: {},
    operations: {},
    metadata: {}
  }
}))

// Mock service worker registration
const mockServiceWorker = {
  register: vi.fn(() => Promise.resolve({ scope: '/' }))
}

describe('App Initialization Sequence', () => {
  beforeEach(() => {
    // Mock navigator.serviceWorker
    Object.defineProperty(window.navigator, 'serviceWorker', {
      value: mockServiceWorker,
      writable: true,
      configurable: true
    })

    // Clear all mocks before each test
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should initialize offline infrastructure on mount', async () => {
    const offlineDatabase = await import('../services/offline/OfflineDatabase')
    const networkStatusMonitor = await import('../services/offline/NetworkStatusMonitor')
    const operationQueue = await import('../services/offline/OperationQueue')

    render(<App />)

    // Should show loading state initially
    expect(screen.getByText(/initializing offline infrastructure/i)).toBeInTheDocument()

    // Wait for initialization to complete
    await waitFor(() => {
      expect(offlineDatabase.default.initialize).toHaveBeenCalledTimes(1)
    })

    // Verify boot sequence
    expect(offlineDatabase.default.initialize).toHaveBeenCalled()
    expect(mockServiceWorker.register).toHaveBeenCalledWith('/service-worker.js')
    expect(networkStatusMonitor.default.start).toHaveBeenCalled()
    expect(operationQueue.default.getCount).toHaveBeenCalled()
    expect(operationQueue.default.initialize).toHaveBeenCalled()
  })

  it('should handle initialization failures gracefully', async () => {
    const offlineDatabase = await import('../services/offline/OfflineDatabase')
    
    // Mock initialization failure
    offlineDatabase.default.initialize.mockRejectedValueOnce(
      new Error('IndexedDB not available')
    )

    render(<App />)

    // Wait for error handling
    await waitFor(() => {
      expect(screen.getByText(/offline features may be limited/i)).toBeInTheDocument()
    })

    // App should still continue despite error (graceful degradation)
    expect(screen.getByText(/IndexedDB not available/i)).toBeInTheDocument()
  })

  it('should display pending operations count after initialization', async () => {
    const operationQueue = await import('../services/offline/OperationQueue')
    
    // Mock 3 pending operations
    operationQueue.default.getCount.mockResolvedValueOnce(3)

    // Spy on console.log to verify message
    const consoleLogSpy = vi.spyOn(console, 'log')

    render(<App />)

    await waitFor(() => {
      expect(operationQueue.default.getCount).toHaveBeenCalled()
    })

    // Verify console message about pending operations
    expect(consoleLogSpy).toHaveBeenCalledWith(
      expect.stringContaining('Loaded 3 pending operations')
    )
    expect(consoleLogSpy).toHaveBeenCalledWith(
      expect.stringContaining('3 pending operations awaiting synchronization')
    )

    consoleLogSpy.mockRestore()
  })

  it('should cleanup on unmount', async () => {
    const networkStatusMonitor = await import('../services/offline/NetworkStatusMonitor')
    
    // Set monitoring to true
    networkStatusMonitor.default.isMonitoring = true

    const { unmount } = render(<App />)

    // Wait for initialization
    await waitFor(() => {
      expect(networkStatusMonitor.default.start).toHaveBeenCalled()
    })

    // Unmount component
    unmount()

    // Verify cleanup was called
    expect(networkStatusMonitor.default.stop).toHaveBeenCalled()
  })

  it('should continue if service worker registration fails', async () => {
    const offlineDatabase = await import('../services/offline/OfflineDatabase')
    
    // Mock service worker registration failure
    mockServiceWorker.register.mockRejectedValueOnce(
      new Error('Service Worker registration failed')
    )

    // Spy on console.warn
    const consoleWarnSpy = vi.spyOn(console, 'warn')

    render(<App />)

    await waitFor(() => {
      expect(offlineDatabase.default.initialize).toHaveBeenCalled()
    })

    // Should warn but continue
    expect(consoleWarnSpy).toHaveBeenCalledWith(
      expect.stringContaining('Service Worker registration failed')
    )

    consoleWarnSpy.mockRestore()
  })

  it('should log all initialization steps', async () => {
    const consoleLogSpy = vi.spyOn(console, 'log')

    render(<App />)

    await waitFor(() => {
      expect(consoleLogSpy).toHaveBeenCalledWith(
        expect.stringContaining('Starting offline infrastructure initialization')
      )
    })

    // Verify all steps are logged
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Step 1: Initializing OfflineDatabase'))
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Step 2: Registering Service Worker'))
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Step 3: Starting NetworkStatusMonitor'))
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Step 4: Loading persisted data'))
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Step 5: UI components ready'))
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Step 6:'))
    expect(consoleLogSpy).toHaveBeenCalledWith(expect.stringContaining('Offline infrastructure initialization complete'))

    consoleLogSpy.mockRestore()
  })
})
