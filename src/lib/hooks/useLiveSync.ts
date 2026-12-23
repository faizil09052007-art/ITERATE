"use client";

import { useEffect, useRef } from "react";

export type LiveVersionsMap = Record<string, number>;

export function useLiveSync(
  endpoint: string,
  onChanges: (changedScopes: string[], versions: LiveVersionsMap) => void,
  options?: {
    intervalMs?: number;
    enabled?: boolean;
  }
) {
  const intervalMs = options?.intervalMs ?? 2000;
  const enabled = options?.enabled ?? true;
  const lastVersionsRef = useRef<LiveVersionsMap | null>(null);
  const onChangesRef = useRef(onChanges);

  useEffect(() => {
    onChangesRef.current = onChanges;
  }, [onChanges]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    let cancelled = false;
    let timerId: number | null = null;
    let backoffMs = intervalMs;
    let inFlight = false;

    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const scheduleNext = (delay: number) => {
      clearTimer();
      if (cancelled || document.visibilityState === "hidden") return;
      timerId = window.setTimeout(() => {
        void poll();
      }, delay);
    };

    const poll = async () => {
      if (
        cancelled ||
        inFlight ||
        document.visibilityState === "hidden" ||
        navigator.onLine === false
      ) {
        return;
      }

      inFlight = true;
      try {
        const res = await fetch(endpoint, { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`Sync HTTP ${res.status}`);
        }
        const json = (await res.json()) as {
          ok?: boolean;
          data?: { versions?: LiveVersionsMap };
        };
        const versions = json?.data?.versions;
        if (!cancelled && json?.ok && versions) {
          backoffMs = intervalMs;
          const prev = lastVersionsRef.current;
          if (!prev) {
            lastVersionsRef.current = versions;
          } else {
            const changed: string[] = [];
            for (const [scope, ver] of Object.entries(versions)) {
              if (typeof ver === "number" && ver !== prev[scope]) {
                changed.push(scope);
              }
            }
            lastVersionsRef.current = versions;
            if (changed.length > 0) {
              onChangesRef.current(changed, versions);
            }
          }
        }
      } catch {
        backoffMs = Math.min(8000, backoffMs * 2);
      } finally {
        inFlight = false;
        scheduleNext(backoffMs);
      }
    };

    const handleVisibleOrOnline = () => {
      if (document.visibilityState === "visible" && navigator.onLine !== false) {
        backoffMs = intervalMs;
        clearTimer();
        void poll();
      } else {
        clearTimer();
      }
    };

    void poll();
    document.addEventListener("visibilitychange", handleVisibleOrOnline);
    window.addEventListener("online", handleVisibleOrOnline);
    window.addEventListener("offline", clearTimer);

    return () => {
      cancelled = true;
      clearTimer();
      document.removeEventListener("visibilitychange", handleVisibleOrOnline);
      window.removeEventListener("online", handleVisibleOrOnline);
      window.removeEventListener("offline", clearTimer);
    };
  }, [endpoint, intervalMs, enabled]);
}
