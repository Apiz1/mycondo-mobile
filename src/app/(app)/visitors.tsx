import { usePolling } from "@/hooks/usePolling";
import { ApiError, api } from "@/lib/api";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

type Visitor = {
  id: number;
  name: string;
  vehicle_plate?: string | null;
  visit_date: string;
  status: string;
  code?: string | null;
  expired?: boolean;
  unit?: { label?: string } | null;
  checked_in_at?: string | null;
  checked_out_at?: string | null;
};

const today = () => new Date().toLocaleDateString("en-CA");
const statusTone = (status: string, expired?: boolean) => {
  if (expired)
    return { label: "Expired", background: "#eef1f5", color: "#596579" };
  if (status === "checked_in")
    return { label: "Checked in", background: "#eaf7ef", color: "#267348" };
  if (status === "checked_out")
    return { label: "Checked out", background: "#eef1f5", color: "#596579" };
  if (status === "cancelled")
    return { label: "Cancelled", background: "#fff0ef", color: "#b42318" };
  return { label: "Pending", background: "#fff5df", color: "#946200" };
};

export default function Visitors() {
  const [qrId, setQrId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [plate, setPlate] = useState("");
  const [visitDate, setVisitDate] = useState(today());
  const [unitId, setUnitId] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const { data, error, loading, refresh } = usePolling(
    () => api<{ data: Visitor[] }>("/visitors"),
    { key: "/visitors" },
  );
  const visitors = data?.data ?? [];

  async function register() {
    if (!name.trim() || !visitDate) return;
    setBusy(true);
    setFormError(null);
    setFieldErrors({});
    try {
      await api("/visitors", {
        method: "POST",
        body: {
          name: name.trim(),
          vehicle_plate: plate.trim() || null,
          visit_date: visitDate,
          ...(unitId.trim() ? { unit_id: Number(unitId) } : {}),
        },
      });
      setName("");
      setPlate("");
      setVisitDate(today());
      setUnitId("");
      await refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        setFieldErrors(err.errors ?? {});
      } else setFormError("Could not create the visitor pass.");
    } finally {
      setBusy(false);
    }
  }

  function confirmCancel(visitor: Visitor) {
    Alert.alert(
      "Cancel visitor pass?",
      `Cancel the pass for ${visitor.name}?`,
      [
        { text: "Keep pass", style: "cancel" },
        {
          text: "Cancel pass",
          style: "destructive",
          onPress: () => void cancel(visitor),
        },
      ],
    );
  }

  async function cancel(visitor: Visitor) {
    setBusyId(visitor.id);
    setFormError(null);
    try {
      await api(`/visitors/${visitor.id}/cancel`, { method: "POST" });
      await refresh();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Could not cancel this pass.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function shareCode(visitor: Visitor) {
    if (!visitor.code) return;
    try {
      await Share.share({
        message: `Your MyCondo visitor pass for ${visitor.visit_date}.\nEntry code: ${visitor.code}\nShow this code to the guard at the gate.`,
      });
    } catch {
      // sharing isn't available, or the sheet was closed
    }
  }

  if (loading && !data) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#4f46e5" />
        <Text style={styles.muted}>Loading visitor passes…</Text>
      </View>
    );
  }

  if (error && !data) {
    return (
      <View style={styles.errorCard}>
        <Text style={styles.errorTitle}>Couldn’t load visitor passes</Text>
        <Text style={styles.muted}>{error.message}</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <FlatList
        style={styles.screen}
        contentContainerStyle={styles.content}
        data={visitors}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
            <Text style={styles.eyebrow}>BUILDING ACCESS</Text>
            <Text style={styles.title}>Visitor passes</Text>
            <Text style={styles.subtitle}>
              Register a guest and share their pass code at the entrance.
            </Text>

            <View style={styles.formCard}>
              <Text style={styles.formTitle}>Register a visitor</Text>
              <Text style={styles.formHint}>
                Passes are valid for the selected date.
              </Text>
              {!!formError && (
                <Text accessibilityRole="alert" style={styles.errorMessage}>
                  {formError}
                </Text>
              )}
              <Text style={styles.label}>Visitor name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                maxLength={100}
                placeholder="Full name"
                placeholderTextColor="#9aa5b4"
                style={styles.input}
                autoCapitalize="words"
              />
              {!!fieldErrors.name?.[0] && (
                <Text style={styles.fieldError}>{fieldErrors.name[0]}</Text>
              )}
              <Text style={styles.label}>Visit date</Text>
              <TextInput
                value={visitDate}
                onChangeText={setVisitDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#9aa5b4"
                style={styles.input}
              />
              {!!fieldErrors.visit_date?.[0] && (
                <Text style={styles.fieldError}>
                  {fieldErrors.visit_date[0]}
                </Text>
              )}
              <Text style={styles.label}>
                Vehicle plate <Text style={styles.optional}>(optional)</Text>
              </Text>
              <TextInput
                value={plate}
                onChangeText={setPlate}
                maxLength={20}
                placeholder="e.g. ABC 1234"
                placeholderTextColor="#9aa5b4"
                style={styles.input}
                autoCapitalize="characters"
              />
              {!!fieldErrors.vehicle_plate?.[0] && (
                <Text style={styles.fieldError}>
                  {fieldErrors.vehicle_plate[0]}
                </Text>
              )}
              {!!fieldErrors.unit_id?.[0] && (
                <>
                  <Text style={styles.label}>Unit ID</Text>
                  <TextInput
                    value={unitId}
                    onChangeText={setUnitId}
                    placeholder="Enter your unit ID"
                    placeholderTextColor="#9aa5b4"
                    style={styles.input}
                    keyboardType="number-pad"
                  />
                  <Text style={styles.fieldError}>
                    {fieldErrors.unit_id[0]}
                  </Text>
                </>
              )}
              <Pressable
                onPress={() => void register()}
                disabled={busy || !name.trim() || !visitDate}
                style={({ pressed }) => [
                  styles.submit,
                  pressed && styles.pressed,
                  (busy || !name.trim() || !visitDate) && styles.disabled,
                ]}
              >
                {busy ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitText}>Create pass</Text>
                )}
              </Pressable>
            </View>
            <Text style={styles.listLabel}>YOUR VISITORS</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No visitor passes</Text>
            <Text style={styles.muted}>
              Your registered visitors will appear here.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const tone = statusTone(item.status, item.expired);
          return (
            <View style={styles.visitorCard}>
              <View style={styles.visitorTop}>
                <View style={styles.visitorIdentity}>
                  <Text style={styles.visitorName}>{item.name}</Text>
                  <Text style={styles.unit}>
                    {item.unit?.label ? `Unit ${item.unit.label}` : "Visitor"}
                  </Text>
                </View>
                <View
                  style={[styles.badge, { backgroundColor: tone.background }]}
                >
                  <Text style={[styles.badgeText, { color: tone.color }]}>
                    {tone.label}
                  </Text>
                </View>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>DATE</Text>
                <Text style={styles.metaValue}>{item.visit_date}</Text>
              </View>
              {!!item.vehicle_plate && (
                <View style={styles.metaRow}>
                  <Text style={styles.metaLabel}>VEHICLE</Text>
                  <Text style={styles.metaValue}>{item.vehicle_plate}</Text>
                </View>
              )}
              {(item.status === "checked_in" ||
                (item.status === "pending" && !item.expired)) &&
                !!item.code && (
                  <View style={styles.codeBox}>
                    <View>
                      <Text style={styles.codeLabel}>
                        {item.status === "checked_in"
                          ? "CHECK-OUT CODE"
                          : "ENTRY CODE"}
                      </Text>
                      <Text style={styles.code}>{item.code}</Text>
                    </View>
                    <Text style={styles.codeHint}>
                      {item.status === "checked_in"
                        ? "Needed when leaving"
                        : "Share with your guest"}
                    </Text>
                  </View>
                )}
              {item.status === "pending" && !item.expired && !!item.code && (
                <Pressable
                  onPress={() => void shareCode(item)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.shareButton,
                    pressed && styles.pressed,
                  ]}
                >
                  {/* TODO: design */}
                  <Text style={styles.shareText}>Share code</Text>
                </Pressable>
              )}
              {(item.status === "checked_in" ||
                (item.status === "pending" && !item.expired)) &&
                !!item.code && (
                  <>
                    <Pressable
                      onPress={() => setQrId(qrId === item.id ? null : item.id)}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.shareButton,
                        pressed && styles.pressed,
                      ]}
                    >
                      {/* TODO: design */}
                      <Text style={styles.shareText}>
                        {qrId === item.id ? "Hide QR code" : "Show QR code"}
                      </Text>
                    </Pressable>
                    {qrId === item.id && (
                      <View style={styles.qrBox}>
                        {/* TODO: design */}
                        <QRCode value={item.code} size={170} />
                      </View>
                    )}
                  </>
                )}

              {item.checked_in_at && (
                <Text style={styles.visitTime}>
                  Checked in{" "}
                  {new Date(item.checked_in_at).toLocaleTimeString("en-MY", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </Text>
              )}
              {item.status === "pending" && (
                <Pressable
                  onPress={() => confirmCancel(item)}
                  disabled={busyId === item.id}
                  style={({ pressed }) => [
                    styles.cancelButton,
                    pressed && styles.pressed,
                  ]}
                >
                  {busyId === item.id ? (
                    <ActivityIndicator color="#b42318" size="small" />
                  ) : (
                    <Text style={styles.cancelText}>Cancel pass</Text>
                  )}
                </Pressable>
              )}
            </View>
          );
        }}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
  header: { paddingTop: 18, paddingBottom: 17 },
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
  formCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e9f0",
    borderRadius: 15,
    padding: 16,
    marginTop: 20,
  },
  formTitle: { color: "#1e293b", fontSize: 16, fontWeight: "700" },
  formHint: { color: "#79869a", fontSize: 12, marginTop: 4, marginBottom: 15 },
  label: {
    color: "#465368",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: 11,
  },
  optional: { color: "#96a0af", fontWeight: "400" },
  input: {
    height: 46,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    color: "#1e293b",
    fontSize: 14,
  },
  fieldError: { color: "#b42318", fontSize: 11, marginTop: 4 },
  errorMessage: {
    color: "#b42318",
    backgroundColor: "#fff0ef",
    borderRadius: 9,
    padding: 10,
    fontSize: 12,
    marginTop: 12,
  },
  submit: {
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4f46e5",
    borderRadius: 10,
    marginTop: 16,
  },
  submitText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.76 },
  listLabel: {
    color: "#778397",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
    marginTop: 24,
    marginBottom: 10,
  },
  visitorCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e9f0",
    borderRadius: 14,
    padding: 15,
    marginBottom: 10,
  },
  visitorTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 14,
  },
  visitorIdentity: { flex: 1 },
  visitorName: { color: "#1e293b", fontSize: 16, fontWeight: "600" },
  unit: { color: "#7b8798", fontSize: 12, marginTop: 4 },
  badge: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  badgeText: { fontSize: 10, fontWeight: "700" },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 7,
    borderTopWidth: 1,
    borderTopColor: "#f0f2f5",
  },
  metaLabel: {
    color: "#8a95a5",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  metaValue: { color: "#465368", fontSize: 12, fontWeight: "500" },
  codeBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f5f6ff",
    borderWidth: 1,
    borderColor: "#e5e7ff",
    borderRadius: 11,
    padding: 12,
    marginTop: 10,
  },
  codeLabel: {
    color: "#7279b3",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
  },
  code: {
    color: "#3730a3",
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: 2,
    marginTop: 4,
  },
  codeHint: { color: "#767da8", fontSize: 10 },
  visitTime: { color: "#267348", fontSize: 11, marginTop: 10 },
  cancelButton: {
    alignSelf: "flex-start",
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: "#fff7f6",
    marginTop: 12,
  },
  cancelText: { color: "#b42318", fontSize: 12, fontWeight: "600" },
  emptyCard: {
    alignItems: "center",
    paddingVertical: 28,
    paddingHorizontal: 18,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    gap: 6,
  },
  emptyTitle: { color: "#263247", fontSize: 15, fontWeight: "700" },

  shareButton: {
    alignSelf: "flex-start",
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: "#f0f2ff",
    marginTop: 12,
  },
  shareText: { color: "#4f46e5", fontSize: 12, fontWeight: "600" },

  qrBox: {
    alignSelf: "center",
    padding: 14,
    backgroundColor: "#fff",
    borderRadius: 12,
    marginTop: 12,
  },
});
