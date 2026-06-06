import { useCallback, useRef } from "react";

const NOTIF_AVAILABLE = typeof Notification !== "undefined";

export default function useNotification() {
  const permitted = useRef(NOTIF_AVAILABLE && Notification.permission === "granted");

  const requestPermission = useCallback(async () => {
    if (!NOTIF_AVAILABLE) return false;
    if (Notification.permission === "granted") {
      permitted.current = true;
      return true;
    }
    if (Notification.permission === "denied") return false;
    try {
      const result = await Notification.requestPermission();
      permitted.current = result === "granted";
      return permitted.current;
    } catch {
      return false;
    }
  }, []);

  const notify = useCallback(
    async (title, body = "", icon = "/favicon.ico") => {
      if (!NOTIF_AVAILABLE || Notification.permission === "denied") return;
      if (!permitted.current) {
        const ok = await requestPermission();
        if (!ok) return;
      }
      try {
        new Notification(title, { body, icon });
      } catch { /* ignore */ }
    },
    [requestPermission]
  );

  return { notify, requestPermission };
}
