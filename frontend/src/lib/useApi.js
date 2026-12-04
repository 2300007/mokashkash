import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

/** تحميل بيانات من الـ API مع حالة تحميل وخطأ وإعادة تحميل */
export default function useApi(path, { deps = [], skip = false } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(!skip);
  const ctrl = useRef(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!path) return;
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    if (!silent) setLoading(true);
    try {
      const d = await api(path, { signal: c.signal });
      setData(d); setError(null);
    } catch (e) {
      if (e.name !== 'AbortError') setError(e);
    } finally {
      if (ctrl.current === c) setLoading(false);
    }
  }, [path]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!skip) load();
    return () => ctrl.current?.abort();
  }, [load, skip, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps

  return { data, setData, error, loading, reload: load };
}
