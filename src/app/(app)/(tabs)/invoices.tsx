import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import type { Invoice, Paginated } from "@/lib/types";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const FILTERS = [
  { label: "All", value: "" },
  { label: "Unpaid", value: "unpaid" },
  { label: "Overdue", value: "overdue" },
  { label: "Paid", value: "paid" },
];

const statusTone: Record<
  string,
  { background: string; color: string; label: string }
> = {
  unpaid: { background: "#fff5df", color: "#946200", label: "Unpaid" },
  overdue: { background: "#fff0ef", color: "#b42318", label: "Overdue" },
  paid: { background: "#eaf7ef", color: "#267348", label: "Paid" },
  pending: { background: "#eef2ff", color: "#4f46e5", label: "Pending" },
};

const displayDate = (value: string) => {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-MY", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

export default function Invoices() {
  const router = useRouter();
  const [status, setStatus] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const { data, error, loading, refresh } = usePolling(
    () =>
      api<Paginated<Invoice>>(`/invoices${status ? `?status=${status}` : ""}`),
    { key: `invoices-${status || "all"}` },
  );

  async function onRefresh() {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  }

  if (loading && !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#4f46e5" />
        <Text style={styles.muted}>Loading invoices…</Text>
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.errorCard}>
        <Text style={styles.errorTitle}>Couldn’t load invoices</Text>
        <Text style={styles.muted}>{error.message}</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={data?.data ?? []}
      keyExtractor={(item) => String(item.id)}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#4f46e5"
        />
      }
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.eyebrow}>ACCOUNT</Text>
          <Text style={styles.title}>Invoices</Text>
          <Text style={styles.subtitle}>
            Keep track of your maintenance fees and payment status.
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
          >
            {FILTERS.map((filter) => {
              const active = filter.value === status;
              return (
                <Pressable
                  key={filter.value || "all"}
                  onPress={() => setStatus(filter.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.filter, active && styles.activeFilter]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      active && styles.activeFilterText,
                    ]}
                  >
                    {filter.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
          <Text style={styles.listLabel}>BILLING HISTORY</Text>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No invoices found</Text>
          <Text style={styles.muted}>
            There are no invoices in this category.
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const tone = statusTone[item.status] ?? {
          background: "#eef1f5",
          color: "#596579",
          label: item.status,
        };
        return (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              router.push({
                pathname: "/invoices/[id]",
                params: { id: String(item.id) },
              })
            }
            style={({ pressed }) => [styles.card, pressed && styles.pressed]}
          >
            <View style={styles.cardTop}>
              <View style={styles.periodWrap}>
                <Text style={styles.period}>{item.period}</Text>
                <Text style={styles.invoiceRef}>Invoice #{item.id}</Text>
              </View>
              <View
                style={[styles.badge, { backgroundColor: tone.background }]}
              >
                <Text style={[styles.badgeText, { color: tone.color }]}>
                  {tone.label}
                </Text>
              </View>
            </View>
            <Text style={styles.amount}>
              RM {Number(item.amount).toFixed(2)}
            </Text>
            <View style={styles.cardFooter}>
              <Text style={styles.dueLabel}>
                Due {displayDate(item.due_date)}
              </Text>
              <Text style={styles.openHint}>View details ›</Text>
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f4f6fa" },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 28 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 32,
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
  header: { paddingTop: 18, paddingBottom: 15 },
  eyebrow: {
    color: "#737f93",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 5,
  },
  title: {
    color: "#172033",
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  subtitle: { color: "#69768a", fontSize: 14, lineHeight: 20, marginTop: 9 },
  filters: { gap: 8, paddingVertical: 18 },
  filter: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#e9edf3",
  },
  activeFilter: { backgroundColor: "#4f46e5" },
  filterText: { color: "#596579", fontSize: 12, fontWeight: "600" },
  activeFilterText: { color: "#fff" },
  listLabel: {
    color: "#778397",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 10,
  },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e9f0",
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  pressed: { opacity: 0.76 },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  periodWrap: { flex: 1 },
  period: { color: "#1e293b", fontSize: 15, fontWeight: "600" },
  invoiceRef: { color: "#97a1b0", fontSize: 11, marginTop: 3 },
  badge: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  badgeText: { fontSize: 10, fontWeight: "700", textTransform: "capitalize" },
  amount: {
    color: "#172033",
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    letterSpacing: -0.4,
    marginTop: 17,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#edf0f4",
    paddingTop: 11,
    marginTop: 13,
  },
  dueLabel: { color: "#718096", fontSize: 12 },
  openHint: { color: "#4f46e5", fontSize: 11, fontWeight: "600" },
  emptyCard: {
    alignItems: "center",
    paddingVertical: 30,
    paddingHorizontal: 18,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    gap: 6,
  },
  emptyTitle: { color: "#263247", fontSize: 15, fontWeight: "700" },
});
