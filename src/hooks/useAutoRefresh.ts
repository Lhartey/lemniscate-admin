import { useState, useEffect, useCallback, useRef } from 'react';

interface AutoRefreshConfig {
  enabled: boolean;
  baseInterval?: number; // Base interval in milliseconds (default: 30000)
  minInterval?: number; // Minimum interval in milliseconds (default: 5000)
  maxInterval?: number; // Maximum interval in milliseconds (default: 60000)
  backoffFactor?: number; // Factor to increase interval after errors (default: 1.5)
  maxRetries?: number; // Maximum number of retries after errors (default: 3)
}

interface AutoRefreshState {
  lastUpdateTime: Date | null;
  currentInterval: number;
  errorCount: number;
  isVisible: boolean;
}

export function useAutoRefresh(
  callback: () => Promise<void>,
  config: AutoRefreshConfig
) {
  const {
    enabled,
    baseInterval = 30000,
    minInterval = 5000,
    maxInterval = 60000,
    backoffFactor = 1.5,
    maxRetries = 3
  } = config;

  const [state, setState] = useState<AutoRefreshState>({
    lastUpdateTime: null,
    currentInterval: baseInterval,
    errorCount: 0,
    isVisible: true
  });

  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastCallTimeRef = useRef<number>(0);

  // Handle visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      const isVisible = document.visibilityState === 'visible';
      setState(prev => ({ ...prev, isVisible }));
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Cleanup function
  const cleanup = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  // Reset state
  const resetState = useCallback(() => {
    setState({
      lastUpdateTime: new Date(),
      currentInterval: baseInterval,
      errorCount: 0,
      isVisible: document.visibilityState === 'visible'
    });
  }, [baseInterval]);

  // Handle successful update
  const handleSuccess = useCallback(() => {
    setState(prev => ({
      ...prev,
      lastUpdateTime: new Date(),
      errorCount: 0,
      // Gradually decrease interval on success, but not below base interval
      currentInterval: Math.max(
        baseInterval,
        prev.currentInterval / backoffFactor
      )
    }));
  }, [baseInterval, backoffFactor]);

  // Handle error
  const handleError = useCallback(() => {
    setState(prev => {
      const newErrorCount = prev.errorCount + 1;
      return {
        ...prev,
        errorCount: newErrorCount,
        // Increase interval on error, but not above max interval
        currentInterval: newErrorCount > maxRetries
          ? maxInterval
          : Math.min(
              maxInterval,
              prev.currentInterval * backoffFactor
            )
      };
    });
  }, [maxRetries, maxInterval, backoffFactor]);

  // Debounced refresh function
  const refresh = useCallback(async () => {
    const now = Date.now();
    const timeSinceLastCall = now - lastCallTimeRef.current;

    // Prevent calls that are too close together
    if (timeSinceLastCall < minInterval) {
      return;
    }

    lastCallTimeRef.current = now;

    try {
      await callback();
      handleSuccess();
    } catch (error) {
      handleError();
      console.error('Auto-refresh error:', error);
    }
  }, [callback, handleSuccess, handleError, minInterval]);

  // Setup auto-refresh
  useEffect(() => {
    cleanup();

    if (!enabled || !state.isVisible || state.errorCount > maxRetries) {
      return cleanup;
    }

    // Initial call
    if (!state.lastUpdateTime) {
      refresh();
    }

    // Setup next refresh
    timeoutRef.current = setTimeout(refresh, state.currentInterval);

    return cleanup;
  }, [
    enabled,
    state.isVisible,
    state.errorCount,
    state.currentInterval,
    state.lastUpdateTime,
    maxRetries,
    refresh,
    cleanup
  ]);

  return {
    lastUpdateTime: state.lastUpdateTime,
    currentInterval: state.currentInterval,
    errorCount: state.errorCount,
    isVisible: state.isVisible,
    reset: resetState,
    refresh
  };
}
