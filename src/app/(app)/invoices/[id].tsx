import { usePolling } from "@/hooks/usePolling";
import { api, ApiError } from "@/lib/api";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type Payment = {
  id: number;
  amount?: number | string;
  method?: string;
  status?: string;
  created_at?: string;
  review_note?: string | null;
};

type Invoice = {
  id: number;
  period?: string;
  amount?: number | string;
  due_date?: string;
  status?: string;
  payments?: Payment[];
};

const statusTone = (status?: string) => {
  switch (status) {
    case "paid":
      return { label: "Paid", background: "#eaf7ef", color: "#267348" };
    case "overdue":
      return { label: "Overdue", background: "#fff0ef", color: "#b42318" };
    case "pending":
      return {
        label: "Pending review",
        background: "#fff5df",
        color: "#946200",
      };
    case "cancelled":
      return { label: "Cancelled", background: "#eef1f5", color: "#596579" };
    default:
      return {
        label: status ? status.replaceAll("_", " ") : "Unpaid",
        background: "#eef2ff",
        color: "#4f46e5",
      };
  }
};

const methodLabel = (method?: string) => {
  if (method === "transfer") return "Bank transfer";
  if (method === "billplz") return "Online · Billplz";
  if (method === "stripe") return "Online · Stripe";
  return method ? method.replaceAll("_", " ") : "Payment";
};

const GATEWAYS = {
  billplz: "/pay/billplz",
  stripe: "/pay/stripe", // TODO: confirm this matches the backend route.
} as const;

const formatDate = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-MY", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

export default function InvoiceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, loading, error, refresh } = usePolling(
    () => api<{ data: Invoice }>(`/invoices/${id}`),
    { key: id },
  );

  const [proof, setProof] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
    });
    if (!result.canceled) setProof(result.assets[0]);
  };

  const submitProof = async () => {
    if (!proof) return;
    setBusy(true);
    setFormError(null);
    try {
      const form = new FormData();
      form.append("proof", new File(proof.uri) as any);
      if (note.trim()) form.append("note", note.trim());
      await api(`/invoices/${id}/payments`, { method: "POST", form });
      setProof(null);
      setNote("");
      await refresh();
      Alert.alert("Submitted", "Your payment proof was sent for review.");
    } catch (e) {
      if (e instanceof ApiError)
        setFormError(e.errors?.proof?.[0] ?? e.errors?.note?.[0] ?? e.message);
      else setFormError("Upload failed. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  const payOnline = async (gateway: keyof typeof GATEWAYS) => {
    setPaying(gateway);
    try {
      const res = await api<any>(`/invoices/${id}${GATEWAYS[gateway]}`, {
        method: "POST",
        body: { client: "mobile" },
      });
      const url =
        res.payment_url ??
        res.checkout_url ??
        res.url ??
        res.data?.payment_url ??
        res.data?.url;
      if (!url) throw new Error("No payment URL returned");

      await WebBrowser.openAuthSessionAsync(
        url,
        Linking.createURL("payments/return"),
      );
      await refresh();
    } catch (e) {
      Alert.alert("Payment", e instanceof ApiError ? e.message : String(e));
    } finally {
      setPaying(null);
    }
  };

  const cancelPayment = (payment: Payment) => {
    Alert.alert(
      "Cancel this payment?",
      "Your online payment will be cancelled and you can choose another way to pay.",
      [
        { text: "Keep it", style: "cancel" },
        {
          text: "Cancel payment",
          style: "destructive",
          onPress: async () => {
            setCancelling(true);
            try {
              await api(`/payments/${payment.id}/cancel`, { method: "POST" });
            } catch (e) {
              Alert.alert(
                "Payment",
                e instanceof ApiError
                  ? e.message
                  : "Could not cancel the payment.",
              );
            } finally {
              await refresh();
              setCancelling(false);
            }
          },
        },
      ],
    );
  };

  if (loading && !data)
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#4f46e5" />
        <Text style={styles.muted}>Loading invoice…</Text>
      </View>
    );
  if (error && !data)
    return (
      <View style={styles.errorCard}>
        <Text style={styles.errorTitle}>Couldn’t load this invoice</Text>
        <Text style={styles.muted}>{error.message}</Text>
      </View>
    );

  const invoice = data?.data;
  if (!invoice) return null;
  const tone = statusTone(invoice.status);
  const payments = invoice.payments ?? [];

  const pendingOnline = payments.find(
    (p) =>
      p.status === "pending" &&
      (p.method === "billplz" || p.method === "stripe"),
  );
  const pendingGateway =
    pendingOnline?.method === "stripe" ? "stripe" : "billplz";

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to invoices"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/invoices")
        }
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <Text style={styles.backArrow}>‹</Text>
        <Text style={styles.backText}>All invoices</Text>
      </Pressable>
      <Text style={styles.eyebrow}>BILLING</Text>
      <Text style={styles.pageTitle}>Invoice details</Text>

      <View style={styles.summaryCard}>
        <View style={styles.summaryTop}>
          <View>
            <Text style={styles.period}>
              {invoice.period || "Maintenance fee"}
            </Text>
            <Text style={styles.invoiceNumber}>Invoice #{invoice.id}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: tone.background }]}>
            <Text style={[styles.badgeText, { color: tone.color }]}>
              {tone.label}
            </Text>
          </View>
        </View>
        <Text style={styles.amountLabel}>AMOUNT DUE</Text>
        <Text style={styles.amount}>
          RM {Number(invoice.amount ?? 0).toFixed(2)}
        </Text>
        <View style={styles.dueRow}>
          <Text style={styles.dueLabel}>Due date</Text>
          <Text style={styles.dueDate}>{formatDate(invoice.due_date)}</Text>
        </View>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Payment history</Text>
        <Text style={styles.count}>{payments.length}</Text>
      </View>
      {payments.length > 0 ? (
        payments.map((payment) => {
          const paymentTone = statusTone(payment.status);
          return (
            <View key={payment.id} style={styles.paymentCard}>
              <View style={styles.paymentTop}>
                <View style={styles.paymentCopy}>
                  <Text style={styles.paymentMethod}>
                    {methodLabel(payment.method)}
                  </Text>
                  <Text style={styles.paymentDate}>
                    {formatDate(payment.created_at)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.smallBadge,
                    { backgroundColor: paymentTone.background },
                  ]}
                >
                  <Text
                    style={[
                      styles.smallBadgeText,
                      { color: paymentTone.color },
                    ]}
                  >
                    {paymentTone.label}
                  </Text>
                </View>
              </View>
              <Text style={styles.paymentAmount}>
                RM {Number(payment.amount ?? 0).toFixed(2)}
              </Text>
              {!!payment.review_note && (
                <Text style={styles.reviewNote}>{payment.review_note}</Text>
              )}
            </View>
          );
        })
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No payments yet</Text>
          <Text style={styles.muted}>
            Payment activity for this invoice will appear here.
          </Text>
        </View>
      )}

      {invoice.status !== "paid" && (
        <View style={styles.uploadCard}>
          <Text style={styles.sectionTitle}>Submit transfer proof</Text>
          <Text style={styles.uploadHint}>
            Upload a clear image of your bank transfer receipt for review.
          </Text>

          <Pressable
            onPress={() => void pickImage()}
            disabled={busy}
            style={({ pressed }) => [styles.picker, pressed && styles.pressed]}
          >
            {proof ? (
              <Image source={{ uri: proof.uri }} style={styles.preview} />
            ) : (
              <View style={styles.pickerPlaceholder}>
                <View style={styles.uploadIcon}>
                  <Text style={styles.uploadIconText}>↑</Text>
                </View>
                <Text style={styles.pickerTitle}>Choose an image</Text>
                <Text style={styles.pickerSubtext}>
                  JPG or PNG from your photo library
                </Text>
              </View>
            )}
          </Pressable>
          {proof && (
            <Pressable
              onPress={() => setProof(null)}
              style={styles.removePhoto}
            >
              <Text style={styles.removePhotoText}>Remove image</Text>
            </Pressable>
          )}

          <Text style={styles.inputLabel}>
            Note <Text style={styles.optional}>(optional)</Text>
          </Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Add a reference or short note"
            placeholderTextColor="#9aa5b4"
            style={styles.input}
            maxLength={500}
            multiline
            textAlignVertical="top"
          />
          {!!formError && (
            <Text accessibilityRole="alert" style={styles.formError}>
              {formError}
            </Text>
          )}
          <Pressable
            onPress={() => void submitProof()}
            disabled={!proof || busy}
            style={({ pressed }) => [
              styles.submitButton,
              pressed && styles.pressed,
              (!proof || busy) && styles.disabled,
            ]}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>Submit for review</Text>
            )}
          </Pressable>
        </View>
      )}

      {invoice.status !== "paid" && (
        <View style={styles.onlinePaymentCard}>
          <Text style={styles.sectionTitle}>Pay online</Text>
          <Text style={styles.uploadHint}>
            Choose a secure payment provider. You can return here to check the
            payment status.
          </Text>
          {pendingOnline ? (
            <View style={styles.gatewayButtons}>
              {/* TODO: design */}
              <Text style={styles.uploadHint}>
                Your {pendingGateway === "stripe" ? "Stripe" : "Billplz"}{" "}
                payment has been started. Finish it, or cancel it to choose
                another way to pay.
              </Text>
              <Pressable
                onPress={() => void payOnline(pendingGateway)}
                disabled={!!paying || cancelling}
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed && styles.pressed,
                  (!!paying || cancelling) && styles.disabled,
                ]}
              >
                {paying === pendingGateway ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitText}>Continue to payment</Text>
                )}
              </Pressable>
              <Pressable
                onPress={() => cancelPayment(pendingOnline)}
                disabled={!!paying || cancelling}
                style={({ pressed }) => [
                  styles.stripeButton,
                  pressed && styles.pressed,
                  (!!paying || cancelling) && styles.disabled,
                ]}
              >
                {cancelling ? (
                  <ActivityIndicator color="#4f46e5" />
                ) : (
                  <Text style={styles.stripeText}>
                    Cancel and choose another method
                  </Text>
                )}
              </Pressable>
            </View>
          ) : (
            <View style={styles.gatewayButtons}>
              <Pressable
                onPress={() => void payOnline("billplz")}
                disabled={!!paying}
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed && styles.pressed,
                  !!paying && styles.disabled,
                ]}
              >
                {paying === "billplz" ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitText}>Pay with Billplz</Text>
                )}
              </Pressable>
              <Pressable
                onPress={() => void payOnline("stripe")}
                disabled={!!paying}
                style={({ pressed }) => [
                  styles.stripeButton,
                  pressed && styles.pressed,
                  !!paying && styles.disabled,
                ]}
              >
                {paying === "stripe" ? (
                  <ActivityIndicator color="#4f46e5" />
                ) : (
                  <Text style={styles.stripeText}>Pay with card (Stripe)</Text>
                )}
              </Pressable>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f4f6fa" },
  content: { padding: 20, paddingBottom: 36 },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 18,
    paddingVertical: 4,
    paddingRight: 10,
  },
  backArrow: {
    color: "#4f46e5",
    fontSize: 27,
    lineHeight: 28,
    marginRight: 5,
    marginTop: -2,
  },
  backText: { color: "#4f46e5", fontSize: 13, fontWeight: "600" },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 32,
  },
  muted: { color: "#738096", fontSize: 13, lineHeight: 19 },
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
  eyebrow: {
    color: "#737f93",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginBottom: 5,
  },
  pageTitle: {
    color: "#172033",
    fontSize: 27,
    lineHeight: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginBottom: 17,
  },
  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 18,
  },
  summaryTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  period: { color: "#1e293b", fontSize: 16, fontWeight: "700" },
  invoiceNumber: { color: "#8a95a5", fontSize: 11, marginTop: 4 },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  badgeText: { fontSize: 10, fontWeight: "700", textTransform: "capitalize" },
  amountLabel: {
    color: "#8994a4",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
    marginTop: 23,
  },
  amount: {
    color: "#172033",
    fontSize: 32,
    lineHeight: 39,
    fontWeight: "700",
    letterSpacing: -0.8,
    marginTop: 3,
  },
  dueRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "#edf0f4",
    marginTop: 17,
    paddingTop: 12,
  },
  dueLabel: { color: "#7b8798", fontSize: 12 },
  dueDate: { color: "#344054", fontSize: 12, fontWeight: "600" },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 27,
    marginBottom: 11,
  },
  sectionTitle: { color: "#253247", fontSize: 17, fontWeight: "700" },
  count: {
    color: "#778397",
    fontSize: 11,
    fontWeight: "600",
    backgroundColor: "#e9edf3",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: "hidden",
  },
  paymentCard: {
    backgroundColor: "#fff",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 14,
    marginBottom: 9,
  },
  paymentTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  paymentCopy: { flex: 1 },
  paymentMethod: { color: "#344054", fontSize: 13, fontWeight: "600" },
  paymentDate: { color: "#929dad", fontSize: 11, marginTop: 4 },
  smallBadge: { borderRadius: 18, paddingHorizontal: 8, paddingVertical: 4 },
  smallBadgeText: {
    fontSize: 9,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  paymentAmount: {
    color: "#1e293b",
    fontSize: 16,
    fontWeight: "700",
    marginTop: 12,
  },
  reviewNote: { color: "#68758a", fontSize: 12, lineHeight: 18, marginTop: 8 },
  emptyCard: {
    backgroundColor: "#fff",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 17,
    gap: 4,
  },
  emptyTitle: { color: "#344054", fontSize: 14, fontWeight: "600" },
  uploadCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 17,
    marginTop: 26,
  },
  onlinePaymentCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 17,
    marginTop: 13,
  },
  gatewayButtons: { gap: 9 },
  uploadHint: {
    color: "#778397",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
    marginBottom: 15,
  },
  picker: {
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderStyle: "dashed",
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#fafbfe",
  },
  pickerPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 146,
    padding: 16,
  },
  uploadIcon: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eef2ff",
    borderRadius: 11,
    marginBottom: 9,
  },
  uploadIconText: { color: "#4f46e5", fontSize: 20, fontWeight: "600" },
  pickerTitle: { color: "#344054", fontSize: 13, fontWeight: "600" },
  pickerSubtext: { color: "#929dad", fontSize: 11, marginTop: 4 },
  preview: { width: "100%", height: 210, resizeMode: "cover" },
  removePhoto: { alignSelf: "flex-end", paddingVertical: 8 },
  removePhotoText: { color: "#b42318", fontSize: 11, fontWeight: "600" },
  inputLabel: {
    color: "#465368",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 12,
    marginBottom: 6,
  },
  optional: { color: "#929dad", fontWeight: "400" },
  input: {
    minHeight: 82,
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderRadius: 10,
    padding: 11,
    color: "#1e293b",
    fontSize: 13,
    backgroundColor: "#fff",
  },
  formError: {
    color: "#b42318",
    backgroundColor: "#fff0ef",
    padding: 10,
    borderRadius: 9,
    fontSize: 12,
    marginTop: 11,
  },
  submitButton: {
    minHeight: 47,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4f46e5",
    borderRadius: 10,
    marginTop: 15,
  },
  submitText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  stripeButton: {
    minHeight: 47,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#d8dcf8",
  },
  stripeText: { color: "#4f46e5", fontSize: 14, fontWeight: "600" },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.75 },
});
