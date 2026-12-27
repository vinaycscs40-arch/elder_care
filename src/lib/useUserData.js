import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/**
 * Store a page's JSON data in Supabase, scoped to the signed-in user.
 * A user-specific local cache keeps the UI usable when the network is down.
 */
export default function useUserData(userId, dataKey, initialValue) {
  const [snapshot, setSnapshot] = useState({
    ownerId: null,
    dataKey: null,
    value: initialValue,
    ready: false,
  });
  const [syncStatus, setSyncStatus] = useState(userId ? 'loading' : 'local');

  const matchesCurrentUser = snapshot.ownerId === userId && snapshot.dataKey === dataKey;
  const value = matchesCurrentUser ? snapshot.value : initialValue;
  const ready = matchesCurrentUser && snapshot.ready;

  useEffect(() => {
    let active = true;

    if (!userId || !supabase) {
      setSnapshot({ ownerId: userId, dataKey, value: initialValue, ready: true });
      setSyncStatus('local');
      return () => { active = false; };
    }

    setSyncStatus('loading');
    setSnapshot({ ownerId: userId, dataKey, value: initialValue, ready: false });

    const load = async () => {
      const cacheKey = `eldercare:${userId}:${dataKey}`;
      try {
        const { data, error } = await supabase
          .from('user_app_data')
          .select('payload')
          .eq('user_id', userId)
          .eq('data_key', dataKey)
          .maybeSingle();

        if (error) throw error;
        if (!active) return;

        let nextValue = data?.payload;
        if (nextValue === undefined) {
          try {
            const cached = localStorage.getItem(cacheKey);
            nextValue = cached === null ? initialValue : JSON.parse(cached);
          } catch {
            nextValue = initialValue;
          }
        }
        setSnapshot({ ownerId: userId, dataKey, value: nextValue, ready: true });
        setSyncStatus('synced');
      } catch (error) {
        console.error(`Could not load ${dataKey} from Supabase.`, error);
        if (!active) return;
        let cachedValue = initialValue;
        try {
          const cached = localStorage.getItem(cacheKey);
          if (cached !== null) cachedValue = JSON.parse(cached);
        } catch {
          // Ignore invalid local cache and use the provided default.
        }
        setSnapshot({ ownerId: userId, dataKey, value: cachedValue, ready: true });
        setSyncStatus('error');
      }
    };

    load();
    return () => { active = false; };
  }, [userId, dataKey, initialValue]);

  useEffect(() => {
    if (!ready || !userId || !supabase) return undefined;

    let active = true;
    setSyncStatus('saving');
    const cacheKey = `eldercare:${userId}:${dataKey}`;
    try {
      localStorage.setItem(cacheKey, JSON.stringify(value));
    } catch (error) {
      console.warn('Could not update the local data cache.', error);
    }

    const save = async () => {
      const { error } = await supabase.from('user_app_data').upsert({
        user_id: userId,
        data_key: dataKey,
        payload: value,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,data_key' });
      if (error && active) {
        console.error(`Could not save ${dataKey} to Supabase.`, error);
        setSyncStatus('error');
      } else if (active) {
        setSyncStatus('synced');
      }
    };
    save();

    return () => { active = false; };
  }, [ready, userId, dataKey, value]);

  const setValue = (nextValue) => {
    setSnapshot(current => {
      if (current.ownerId !== userId || current.dataKey !== dataKey) return current;
      return {
        ...current,
        value: typeof nextValue === 'function' ? nextValue(current.value) : nextValue,
      };
    });
  };

  return [value, setValue, !ready, syncStatus];
}
