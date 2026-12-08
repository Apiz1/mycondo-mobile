import { usePolling } from "@/hooks/usePolling";
import { useUnreadCount } from "@/hooks/useUnreadCount";
import { api } from "@/lib/api";
import type { AppNotification, Paginated } from "@/lib/types";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";

const formatDate = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-MY", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
};

export default function Notifications() {
  const [refreshing, setRefreshing] = useState(false);
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const { data, error, loading, refresh } = usePolling(
    () => api<Paginated<AppNotification>>("/notifications"),
    { key: "/notifications" },
  );
  const { count: unreadCount, refresh: refreshCount } = useUnreadCount();
  const notifications = data?.data ?? [];

  async function markRead(item: AppNotification) {
    if (item.read_at || busyIds.includes(item.id)) return;
    setActionError(null);
    setBusyIds((ids) => [...ids, item.id]);
    try {
      await api(`/notifications/${item.id}/read`, { method: "PATCH" });
      await Promise.all([refresh(), refreshCount()]);
    } catch {
      setActionError(
        "Could not mark this notification as read. Please try again.",
      );
    } finally {
      setBusyIds((ids) => ids.filter((id) => id !== item.id));
    }
  }

  async function markAllRead() {
    if (unreadCount === 0 || markingAll) return;
    setActionError(null);
    setMarkingAll(true);
    try {
      await api("/notifications/read-all", { method: "POST" });
      await Promise.all([refresh(), refreshCount()]);
    } catch {
      setActionError("Could not mark all as read. Please try again.");
    } finally {
      setMarkingAll(false);
    }
  }

  if (loading && !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#4f46e5" />
        <Text style={styles.muted}>Loading notifications…</Text>
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.errorCard}>
        <Text style={styles.errorTitle}>Couldn’t load notifications</Text>
        <Text style={styles.muted}>{error.message}</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={notifications}
      keyExtractor={(item) => String(item.id)}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor="#4f46e5"
          onRefresh={async () => {
            setRefreshing(true);
            try {
              await refresh();
            } finally {
              setRefreshing(false);
            }
          }}
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.eyebrow}>UPDATES</Text>
          <View style={styles.headingRow}>
            <View style={styles.headingCopy}>
              <Text style={styles.title}>Notifications</Text>
              <Text style={styles.subtitle}>
                {unreadCount ? `${unreadCount} unread` : "You’re all caught up"}
              </Text>
            </View>
            {unreadCount > 0 && (
              <Pressable
                onPress={markAllRead}
                disabled={markingAll}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.markAllButton,
                  pressed && styles.pressed,
                  markingAll && styles.disabled,
                ]}
              >
                {markingAll ? (
                  <ActivityIndicator size="small" color="#4f46e5" />
                ) : (
                  <Text style={styles.markAllText}>Mark all read</Text>
                )}
              </Pressable>
            )}
          </View>
          {actionError && (
            <Text accessibilityRole="alert" style={styles.actionError}>
              {actionError}
            </Text>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <Text style={styles.emptyIconText}>✓</Text>
          </View>
          <Text style={styles.emptyTitle}>Nothing new</Text>
          <Text style={styles.muted}>
            You don’t have any notifications right now.
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const isUnread = !item.read_at;
        const busy = busyIds.includes(item.id);
        return (
          <Pressable
            onPress={() => void markRead(item)}
            disabled={!isUnread || busy}
            accessibilityRole={isUnread ? "button" : undefined}
            accessibilityLabel={`${isUnread ? "Unread notification" : "Read notification"}: ${item.title || item.message || "Update"}`}
            style={({ pressed }) => [
              styles.card,
              isUnread && styles.unreadCard,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.cardTop}>
              <View style={[styles.dot, !isUnread && styles.readDot]} />
              <View style={styles.cardMain}>
                <View style={styles.titleRow}>
                  <Text
                    style={[styles.cardTitle, isUnread && styles.unreadTitle]}
                    numberOfLines={2}
                  >
                    {item.title || "Community update"}
                  </Text>
                  {busy && <ActivityIndicator size="small" color="#4f46e5" />}
                </View>
                {!!item.message && (
                  <Text style={styles.body}>{item.message}</Text>
                )}
                {!!item.created_at && (
                  <Text style={styles.date}>{formatDate(item.created_at)}</Text>
                )}
              </View>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f4f6fa" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 32,
  },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 28 },
  header: { paddingTop: 18, paddingBottom: 17 },
  eyebrow: {
    color: "#737f93",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headingCopy: { flex: 1 },
  title: {
    color: "#172033",
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  subtitle: { color: "#69768a", fontSize: 13, marginTop: 5 },
  markAllButton: {
    minHeight: 38,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#d8dcf8",
    backgroundColor: "#fff",
  },
  markAllText: { color: "#4f46e5", fontSize: 12, fontWeight: "600" },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e9f0",
    borderRadius: 14,
    padding: 15,
    marginBottom: 10,
  },
  unreadCard: { borderColor: "#cfd3fa", backgroundColor: "#fff" },
  cardTop: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4f46e5",
    marginTop: 6,
  },
  readDot: { backgroundColor: "#d5dbe5" },
  cardMain: { flex: 1 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    color: "#344054",
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "500",
  },
  unreadTitle: { color: "#1e293b", fontWeight: "700" },
  body: { color: "#69768a", fontSize: 13, lineHeight: 19, marginTop: 5 },
  date: { color: "#96a0af", fontSize: 11, marginTop: 9 },
  emptyCard: {
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 28,
    marginTop: 4,
  },
  emptyIcon: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 19,
    backgroundColor: "#eef7f1",
    marginBottom: 12,
  },
  emptyIconText: { color: "#267348", fontSize: 18, fontWeight: "700" },
  emptyTitle: {
    color: "#263247",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 5,
  },
  muted: {
    color: "#738096",
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
  errorCard: {
    margin: 20,
    padding: 18,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    gap: 5,
  },
  errorTitle: { color: "#172033", fontWeight: "700", fontSize: 15 },
  actionError: { color: "#b42318", fontSize: 12, lineHeight: 18, marginTop: 9 },
  pressed: { opacity: 0.78 },
  disabled: { opacity: 0.6 },
});
