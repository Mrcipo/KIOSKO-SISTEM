import { useCallback, useEffect, useRef, useState } from 'react';

export function useMutation(fn, options = {}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const latestFn = useRef(fn);
  const latestOptions = useRef(options);
  const loadingRef = useRef(false);
  const mountedRef = useRef(true);

  latestFn.current = fn;
  latestOptions.current = options;

  useEffect(() => () => {
    mountedRef.current = false;
  }, []);

  const mutate = useCallback(async (...args) => {
    if (loadingRef.current) return undefined;
    loadingRef.current = true;
    if (mountedRef.current) {
      setLoading(true);
      setError(null);
    }
    try {
      const result = await latestFn.current(...args);
      if (mountedRef.current) latestOptions.current.onSuccess?.(result, ...args);
      return result;
    } catch (err) {
      if (mountedRef.current) {
        setError(err);
        latestOptions.current.onError?.(err, ...args);
      }
      throw err;
    } finally {
      loadingRef.current = false;
      if (mountedRef.current) setLoading(false);
    }
  }, []);

  return { mutate, loading, error, setError };
}
