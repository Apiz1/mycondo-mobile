import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import type { Invoice, Paginated } from "@/lib/types";
import { useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    RefreshControl,
    Text,
    View,
} from "react-native";

const FILTERS = [
  { label: "All", value: "" },
  { label: "Unpaid", value: "unpaid" },
  { label: "Overdue", value: "overdue" },
  { label: "Paid", value: "paid" },
];

const COLORS: Record<string, string> = {
  unpaid: "#d97706",
  overdue: "#dc2626",
  paid: "#16a34a",
  pending: "#2563eb",
};

export default function Invoices() {
  const [status, setStatus] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const { data, error, loading, refresh } = usePolling(
    () =>
      api<Paginated<Invoice>>(`/invoices${status ? `?status=${status}` : ""}`),
    { key: status },
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", gap: 8, padding: 12 }}>
        {FILTERS.map((f) => {
          const active = f.value === status;
          return (
            <Pressable
              key={f.label}
              onPress={() => setStatus(f.value)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: active ? "#2563eb" : "#e5e7eb",
              }}
            >
              <Text style={{ color: active ? "#fff" : "#111" }}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {loading && !data ? (
        <ActivityIndicator style={{ marginTop: 32 }} />
      ) : error && !data ? (
        <Text style={{ padding: 16, color: "#b91c1c" }}>
          Could not load invoices: {error.message}
        </Text>
      ) : (
        <FlatList
          data={data?.data ?? []}
          keyExtractor={(item) => String(item.id)}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={{ padding: 12, gap: 10 }}
          ListEmptyComponent={
            <Text style={{ textAlign: "center", marginTop: 32 }}>
              No invoices.
            </Text>
          }
          renderItem={({ item }) => (
            <View
              style={{
                padding: 14,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: "#e5e7eb",
                gap: 4,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                <Text style={{ fontSize: 16, fontWeight: "600" }}>
                  {item.period}
                </Text>
                <Text
                  style={{
                    color: COLORS[item.status] ?? "#6b7280",
                    fontWeight: "600",
                  }}
                >
                  {item.status.toUpperCase()}
                </Text>
              </View>
              <Text style={{ fontSize: 20 }}>
                RM {Number(item.amount).toFixed(2)}
              </Text>
              <Text style={{ color: "#6b7280" }}>Due {item.due_date}</Text>
            </View>
          )}
        />
      )}
    </View>
  );
}
