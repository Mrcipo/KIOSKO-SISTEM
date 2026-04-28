import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Consolidates async loading/error/retry state for data-fetching effects.
 *
 * Usage:
 *   const { loading, error, retry } = useAsync(async () => {
 *     const res = await api.get('/items', { params: { page } });
 *     setItems(res.data);          // manage data state yourself
 *   }, [page]);
 *
 * - fn is called on mount and whenever deps change.
 * - retry() re-executes fn manually (e.g. after a network error).
 * - fn is held via ref so the latest closure is always called without
 *   including fn itself in the deps (avoids infinite loops).
 */
export function useAsync(fn, deps = [], options = {}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const latestFn = useRef(fn);
  const latestOptions = useRef(options);
  latestFn.current = fn;
  latestOptions.current = options;
  const cancelled = useRef(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const execute = useCallback(async () => {
    cancelled.current = false;
    setLoading(true);
    setError(null);
    try {
      const result = await latestFn.current();
      if (!cancelled.current) {
        setLoading(false);
        latestOptions.current.onSuccess?.(result);
      }
      return result;
    } catch (err) {
      if (!cancelled.current) {
        setError(err);
        setLoading(false);
        latestOptions.current.onError?.(err);
      }
      throw err;
    }
  }, deps); // deps intentionally controls re-execution, not fn

  useEffect(() => {
    execute().catch(() => {});
    return () => { cancelled.current = true; };
  }, [execute]);

  return { loading, error, retry: execute, setError };
}
