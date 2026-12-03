// invoices/[id].tsx   (create an "invoices" folder inside (app))
import { usePolling } from "@/hooks/usePolling";
import { api } from "@/lib/api";
import { useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, Text } from "react-native";

export default function InvoiceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading, error } = usePolling(
    () => api<{ data: any }>(`/invoices/${id}`),
    { key: id },
  );

  if (loading && !data) return <Text>Loading…</Text>;
  if (error && !data) return <Text>Error: {error.message}</Text>;

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      {/* TODO: design the invoice summary and the payments history (data.data.payments) */}
      <Text>{JSON.stringify(data?.data, null, 2)}</Text>

      {/* TODO: upload transfer proof (expo-image-picker + FormData, POST /invoices/{id}/payments) */}
      <Pressable>
        <Text>Upload transfer proof</Text>
      </Pressable>
      {/* TODO: Billplz (POST /invoices/{id}/pay/billplz, open payment_url in WebBrowser) */}
      <Pressable>
        <Text>Pay with Billplz</Text>
      </Pressable>
      {/* TODO: Stripe button, using your Stripe checkout endpoint */}
      <Pressable>
        <Text>Pay with Stripe</Text>
      </Pressable>
    </ScrollView>
  );
}
