import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";

export function useUnreadCount() {
  const { data, refresh } = usePolling(
    () => api<{ count: number }>("/notifications/unread-count"),
    { key: "/notifications/unread-count" },
  );

  return { count: data?.count ?? 0, refresh };
}
