import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Runs an async loader and tracks { data, loading, error }.
 * With `refetchOnFocus`, data reloads each time the screen regains focus,
 * so lists reflect changes made on other screens.
 */
export default function useAsync(loader, deps = [], { refetchOnFocus = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const mounted = useRef(true);
  const loaded = useRef(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps);

  const load = useCallback(
    async ({ silent = false, pull = false } = {}) => {
      if (pull) setRefreshing(true);
      else if (!silent) setLoading(true);
      setError(null);
      try {
        const result = await run();
        if (mounted.current) setData(result);
      } catch (e) {
        if (mounted.current) setError(e.message || 'Something went wrong');
      } finally {
        if (mounted.current) {
          setLoading(false);
          setRefreshing(false);
          loaded.current = true;
        }
      }
    },
    [run],
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!loaded.current || refetchOnFocus) {
        load({ silent: loaded.current });
      }
    }, [load, refetchOnFocus]),
  );

  return {
    data,
    loading,
    refreshing,
    error,
    reload: () => load(),
    refresh: () => load({ pull: true }),
    setData,
  };
}
