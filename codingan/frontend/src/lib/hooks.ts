'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api } from './api';
import type { Meta } from './types';

/** Muat data dari API. path null berarti belum perlu memuat. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const latest = useRef(path);
  latest.current = path;

  const reload = useCallback(async () => {
    if (!path) return;
    try {
      const result = await api<T>(path);
      if (latest.current === path) {
        setData(result);
        setError('');
      }
    } catch (e) {
      if (latest.current === path) setError((e as Error).message);
    }
  }, [path]);

  useEffect(() => {
    setData(undefined);
    setError('');
    reload();
  }, [reload]);

  return { data, error, reload };
}

/** Jalankan aksi dengan status sibuk dan pesan gagal yang seragam. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (action: () => Promise<unknown>, success?: string) => {
    setBusy(true);
    try {
      await action();
      if (success) toast.success(success);
      return true;
    } catch (e) {
      toast.error((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, run };
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
}

export const useMeta = () => useApi<Meta>('/meta').data;
