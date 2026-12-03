import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { AppState } from "react-native";

export function usePolling<T>(
  fetcher: () => Promise<T>,
  options: { intervalMs?: number; key?: string } = {},
) {
  const { intervalMs = 10_000, key = "" } = options;
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const runRef = useRef<() => Promise<void>>(async () => {});

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      let timer: ReturnType<typeof setInterval> | undefined;

      const run = async () => {
        try {
          const result = await fetcherRef.current();
          if (alive) {
            setData(result);
            setError(null);
          }
        } catch (e) {
          if (alive) setError(e as Error);
        } finally {
          if (alive) setLoading(false);
        }
      };
      runRef.current = run;

      const start = () => {
        run();
        timer = setInterval(run, intervalMs);
      };
      const stop = () => {
        if (timer) clearInterval(timer);
        timer = undefined;
      };

      start();
      const sub = AppState.addEventListener("change", (state) => {
        stop();
        if (state === "active") start();
      });

      return () => {
        alive = false;
        stop();
        sub.remove();
      };
    }, [intervalMs, key]),
  );

  const refresh = useCallback(() => runRef.current(), []);
  return { data, error, loading, refresh };
}
