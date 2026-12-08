import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import { ReactElement, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";

type Props<T = { id: number }> = {
  path: string;
  renderItem?: (item: T, refresh: () => Promise<void>) => ReactElement;
  empty?: string;
  ListHeaderComponent?: ReactElement | null;
  contentContainerStyle?: StyleProp<ViewStyle>;
};

export function PollingList<T extends { id: number }>({
  path,
  renderItem,
  empty = "Nothing here yet.",
  ListHeaderComponent,
  contentContainerStyle,
}: Props<T>) {
  const [refreshing, setRefreshing] = useState(false);
  const { data, error, loading, refresh } = usePolling(
    () => api<{ data: T[] }>(path),
    { key: path },
  );

  if (loading && !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="small" color="#4f46e5" />
        <Text style={styles.muted}>Loading…</Text>
      </View>
    );
  }
  if (error && !data) {
    return (
      <View style={styles.messageCard}>
        <Text style={styles.errorTitle}>Couldn’t load this list</Text>
        <Text style={styles.muted}>{error.message}</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={data?.data ?? []}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={[styles.listContent, contentContainerStyle]}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={ListHeaderComponent ?? undefined}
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
      ListEmptyComponent={
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>All clear</Text>
          <Text style={styles.muted}>{empty}</Text>
        </View>
      }
      renderItem={({ item }) =>
        renderItem ? (
          renderItem(item, refresh)
        ) : (
          <View style={styles.defaultCard}>
            <Text style={styles.defaultText}>{JSON.stringify(item)}</Text>
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  listContent: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 28 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 32,
  },
  muted: { color: "#738096", fontSize: 13, lineHeight: 19 },
  messageCard: {
    margin: 20,
    padding: 18,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    gap: 5,
  },
  errorTitle: { color: "#172033", fontWeight: "700", fontSize: 15 },
  emptyCard: {
    alignItems: "center",
    paddingVertical: 34,
    paddingHorizontal: 20,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    gap: 6,
    marginTop: 4,
  },
  emptyTitle: { color: "#263247", fontSize: 15, fontWeight: "700" },
  defaultCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 15,
    marginBottom: 10,
  },
  defaultText: { color: "#334155", fontSize: 13 },
});
