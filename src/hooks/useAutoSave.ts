"use client";

import { useState, useEffect, useRef, useCallback } from "react";

interface UseAutoSaveOptions {
  /** Debounce ms before firing save after last change. Default 1500. */
  delay?: number;
  /** Gate the entire hook. When false, no snapshot is taken and no save fires. */
  enabled?: boolean;
  /** Called after a successful save. */
  onSuccess?: () => void;
  /** Called after a failed save. */
  onError?: (err: string) => void;
}

interface UseAutoSaveResult<T> {
  /** True while a save request is in-flight. */
  saving: boolean;
  /** True when current data differs from the last saved snapshot. */
  hasChanges: boolean;
  /** Timestamp of the last successful save. */
  lastSavedAt: Date | null;
  /** Last error message, if any. */
  error: string | null;
  /** Force-save the current data immediately (skips debounce). */
  saveNow: () => Promise<void>;
  /** Mark the current data as the "saved" snapshot without firing a save.
   *  Call this after an external load (e.g. refetch from server) so the
   *  freshly-loaded data is not treated as a change. */
  reset: () => void;
}

/**
 * Robust auto-save hook.
 *
 * - Detects changes via JSON.stringify snapshot comparison (no deep-equals lib).
 * - Debounces saves so rapid typing only triggers one network request.
 * - Uses refs internally to avoid effect loops / re-renders.
 * - The save function is captured in a ref so it can be a fresh closure on
 *   every render without re-triggering the change-detection effect.
 * - When `enabled` flips from false -> true, the current data is captured as
 *   the "saved" baseline — this is how we avoid firing a save immediately
 *   after the initial server load.
 * - The snapshot saved is the snapshot of the data we actually sent, NOT the
 *   latest data — so if the user kept typing during the save, we correctly
 *   detect "still has unsaved changes" and fire another save.
 */
export function useAutoSave<T>(
  data: T,
  saveFn: (data: T) => Promise<{ success: boolean; error?: string }>,
  options: UseAutoSaveOptions = {}
): UseAutoSaveResult<T> {
  const { delay = 1500, enabled = true, onSuccess, onError } = options;

  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  // String snapshot of the data we last successfully saved.
  const savedSnapshotRef = useRef<string>("");
  // String snapshot of the current data (updated every render).
  const currentSnapshotRef = useRef<string>("");
  // Refs so the debounced timer callback always sees the latest values.
  const saveFnRef = useRef(saveFn);
  const dataRef = useRef(data);
  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  const savingRef = useRef(false);
  const enabledRef = useRef(false);

  saveFnRef.current = saveFn;
  dataRef.current = data;
  onSuccessRef.current = onSuccess;
  onErrorRef.current = onError;

  // Compute current snapshot string every render.
  const dataStr = JSON.stringify(data);
  currentSnapshotRef.current = dataStr;

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  // Internal: run a save against the current data.
  const runSave = useCallback(async () => {
    if (savingRef.current) return;
    const snapshotToSave = currentSnapshotRef.current;
    if (snapshotToSave === savedSnapshotRef.current) return;

    savingRef.current = true;
    setSaving(true);
    setError(null);

    try {
      const result = await saveFnRef.current(dataRef.current);
      if (result.success) {
        // Mark the snapshot we just saved as the baseline.
        savedSnapshotRef.current = snapshotToSave;
        // If the user typed more during the save, current will differ from
        // snapshot we just saved — keep hasChanges=true so we re-fire.
        if (currentSnapshotRef.current !== snapshotToSave) {
          setHasChanges(true);
        } else {
          setHasChanges(false);
        }
        setLastSavedAt(new Date());
        setError(null);
        onSuccessRef.current?.();
      } else {
        const msg = result.error || "Save failed";
        setError(msg);
        onErrorRef.current?.(msg);
      }
    } catch (e) {
      const msg = (e as Error)?.message || "Connection error";
      setError(msg);
      onErrorRef.current?.(msg);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }, []);

  // When `enabled` first flips to true, capture the current data as the saved
  // baseline so the initial load does not trigger a save.
  useEffect(() => {
    if (enabled && !enabledRef.current) {
      enabledRef.current = true;
      savedSnapshotRef.current = currentSnapshotRef.current;
      setHasChanges(false);
      setError(null);
    } else if (!enabled && enabledRef.current) {
      // Disabled mid-flight — clear any pending save.
      clearTimer();
      enabledRef.current = false;
    }
  }, [enabled]);

  // Change detection + debounced schedule.
  useEffect(() => {
    if (!enabledRef.current) return;
    if (savingRef.current) return;

    if (currentSnapshotRef.current !== savedSnapshotRef.current) {
      setHasChanges(true);
      setError(null);
      clearTimer();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        void runSave();
      }, delay);
    } else {
      setHasChanges(false);
    }

    return () => {
      clearTimer();
    };
  }, [dataStr, delay, runSave]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, []);

  const saveNow = useCallback(async () => {
    clearTimer();
    await runSave();
  }, [runSave]);

  const reset = useCallback(() => {
    savedSnapshotRef.current = currentSnapshotRef.current;
    setHasChanges(false);
    setError(null);
  }, []);

  return { saving, hasChanges, lastSavedAt, error, saveNow, reset };
}
