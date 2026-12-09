import { useCallback, useEffect, useRef, useState } from 'react';

export function Notice({ n }) {
  if (!n) return null;
  return <div className={`notice ${n.type}`} role="alert">{n.text}</div>;
}

export function useGuard() {
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const run = async (fn) => {
    if (busy.current) return undefined;
    busy.current = true; setLoading(true);
    try { return await fn(); } finally { busy.current = false; setLoading(false); }
  };
  return [run, loading];
}

export function useLoad(fn, deps) {
  const [s, setS] = useState({ data: null, error: null, loading: true }); 
  const reload = useCallback(async () => {
    setS((p) => ({ ...p, loading: true }));
    try { setS({ data: await fn(), error: null, loading: false }); }
    catch (e) { setS({ data: null, error: e.message, loading: false }); }
  }, deps);
  useEffect(() => { reload(); }, [reload]);
  return { ...s, reload };
}
