import { useAuth } from "@/auth/AuthProvider";
import { api, ApiError } from "@/lib/api";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

type Errors = Record<string, string[]> | undefined;

export default function Profile() {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [emailPassword, setEmailPassword] = useState("");
  const [detailsBusy, setDetailsBusy] = useState(false);
  const [detailsMsg, setDetailsMsg] = useState<string | null>(null);
  const [detailsOk, setDetailsOk] = useState(false);
  const [detailsErrors, setDetailsErrors] = useState<Errors>(undefined);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);
  const [passwordOk, setPasswordOk] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<Errors>(undefined);

  const emailChanged =
    email.trim().toLowerCase() !== (user?.email ?? "").toLowerCase();
  const initials = (user?.name ?? "MyCondo")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  async function saveDetails() {
    if (detailsBusy) return;
    setDetailsBusy(true);
    setDetailsMsg(null);
    setDetailsOk(false);
    setDetailsErrors(undefined);
    try {
      const res = await api<{ data: any }>("/me", {
        method: "PATCH",
        body: {
          name: name.trim(),
          phone: phone.trim() || null,
          email: email.trim(),
          ...(emailChanged && { current_password: emailPassword }),
        },
      });
      updateUser(res.data);
      setEmailPassword("");
      setDetailsOk(true);
      setDetailsMsg("Profile details saved.");
    } catch (e) {
      if (e instanceof ApiError) {
        setDetailsErrors(e.errors);
        setDetailsMsg(e.message);
      } else setDetailsMsg("Cannot reach the server. Check your connection.");
    } finally {
      setDetailsBusy(false);
    }
  }

  async function changePassword() {
    if (passwordBusy) return;
    setPasswordBusy(true);
    setPasswordMsg(null);
    setPasswordOk(false);
    setPasswordErrors(undefined);
    try {
      await api("/me/password", {
        method: "PATCH",
        body: { current_password: currentPassword, password: newPassword },
      });
      setCurrentPassword("");
      setNewPassword("");
      setPasswordOk(true);
      setPasswordMsg("Password updated. Your other devices were signed out.");
    } catch (e) {
      if (e instanceof ApiError) {
        setPasswordErrors(e.errors);
        setPasswordMsg(e.message);
      } else setPasswordMsg("Cannot reach the server. Check your connection.");
    } finally {
      setPasswordBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <Text style={styles.backArrow}>‹</Text>
            <Text style={styles.backText}>Back</Text>
          </Pressable>

          <Text style={styles.eyebrow}>ACCOUNT</Text>
          <Text style={styles.title}>My profile</Text>
          <Text style={styles.subtitle}>
            Manage your personal details and password.
          </Text>

          <View style={styles.identity}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials || "M"}</Text>
            </View>
            <View style={styles.identityCopy}>
              <Text style={styles.identityName} numberOfLines={1}>
                {user?.name || "My account"}
              </Text>
              {!!user?.role && <Text style={styles.role}>{user.role}</Text>}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Personal details</Text>
            <Text style={styles.sectionHint}>
              Update the information linked to your account.
            </Text>

            <Text style={styles.label}>Name</Text>
            <TextInput
              accessibilityLabel="Name"
              value={name}
              onChangeText={setName}
              autoComplete="name"
              style={[
                styles.input,
                !!detailsErrors?.name?.[0] && styles.inputError,
              ]}
            />
            {!!detailsErrors?.name?.[0] && (
              <Text style={styles.fieldError}>{detailsErrors.name[0]}</Text>
            )}

            <Text style={styles.label}>
              Phone <Text style={styles.optional}>(optional)</Text>
            </Text>
            <TextInput
              accessibilityLabel="Phone"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              autoComplete="tel"
              placeholder="Phone number"
              placeholderTextColor="#9aa5b4"
              style={[
                styles.input,
                !!detailsErrors?.phone?.[0] && styles.inputError,
              ]}
            />
            {!!detailsErrors?.phone?.[0] && (
              <Text style={styles.fieldError}>{detailsErrors.phone[0]}</Text>
            )}

            <Text style={styles.label}>Email</Text>
            <TextInput
              accessibilityLabel="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              style={[
                styles.input,
                !!detailsErrors?.email?.[0] && styles.inputError,
              ]}
            />
            {!!detailsErrors?.email?.[0] && (
              <Text style={styles.fieldError}>{detailsErrors.email[0]}</Text>
            )}

            {emailChanged && (
              <View style={styles.passwordNotice}>
                <Text style={styles.noticeText}>
                  Enter your current password to change your email.
                </Text>
                <Text style={styles.label}>Current password</Text>
                <TextInput
                  accessibilityLabel="Password to change email"
                  value={emailPassword}
                  onChangeText={setEmailPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="current-password"
                  style={styles.input}
                />
                {!!detailsErrors?.current_password?.[0] && (
                  <Text style={styles.fieldError}>
                    {detailsErrors.current_password[0]}
                  </Text>
                )}
              </View>
            )}
            {!!detailsMsg && (
              <Text
                accessibilityRole={detailsOk ? "text" : "alert"}
                style={[
                  styles.feedback,
                  detailsOk ? styles.success : styles.failure,
                ]}
              >
                {detailsMsg}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => void saveDetails()}
              disabled={detailsBusy}
              style={({ pressed }) => [
                styles.button,
                pressed && styles.pressed,
                detailsBusy && styles.disabled,
              ]}
            >
              {detailsBusy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Save changes</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Change password</Text>
            <Text style={styles.sectionHint}>
              Use at least 8 characters. Your other devices will be signed out.
            </Text>
            <Text style={styles.label}>Current password</Text>
            <TextInput
              accessibilityLabel="Current password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="current-password"
              style={[
                styles.input,
                !!passwordErrors?.current_password?.[0] && styles.inputError,
              ]}
            />
            {!!passwordErrors?.current_password?.[0] && (
              <Text style={styles.fieldError}>
                {passwordErrors.current_password[0]}
              </Text>
            )}
            <Text style={styles.label}>New password</Text>
            <TextInput
              accessibilityLabel="New password"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="new-password"
              style={[
                styles.input,
                !!passwordErrors?.password?.[0] && styles.inputError,
              ]}
            />
            {!!passwordErrors?.password?.[0] && (
              <Text style={styles.fieldError}>
                {passwordErrors.password[0]}
              </Text>
            )}
            {!!passwordMsg && (
              <Text
                accessibilityRole={passwordOk ? "text" : "alert"}
                style={[
                  styles.feedback,
                  passwordOk ? styles.success : styles.failure,
                ]}
              >
                {passwordMsg}
              </Text>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => void changePassword()}
              disabled={passwordBusy}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
                passwordBusy && styles.disabled,
              ]}
            >
              {passwordBusy ? (
                <ActivityIndicator color="#4f46e5" />
              ) : (
                <Text style={styles.secondaryText}>Update password</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#f4f6fa" },
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 32 },
  back: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingRight: 12,
    minHeight: 38,
    marginBottom: 15,
  },
  backArrow: { color: "#4f46e5", fontSize: 27, lineHeight: 28, marginRight: 5 },
  backText: { color: "#4f46e5", fontSize: 13, fontWeight: "600" },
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
  subtitle: {
    color: "#69768a",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 7,
    marginBottom: 19,
  },
  identity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    backgroundColor: "#eef2ff",
    borderWidth: 1,
    borderColor: "#dfe3ff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#4f46e5",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  identityCopy: { flex: 1 },
  identityName: { color: "#252a51", fontSize: 17, fontWeight: "700" },
  role: {
    color: "#6366a0",
    fontSize: 12,
    textTransform: "capitalize",
    marginTop: 4,
  },
  card: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e9f0",
    borderRadius: 16,
    padding: 17,
    marginBottom: 14,
  },
  sectionTitle: { color: "#1e293b", fontSize: 17, fontWeight: "700" },
  sectionHint: {
    color: "#69768a",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
    marginBottom: 4,
  },
  label: {
    color: "#465368",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 14,
    marginBottom: 7,
  },
  optional: { color: "#929dad", fontWeight: "400" },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    color: "#1e293b",
    fontSize: 14,
  },
  inputError: { borderColor: "#dc7770" },
  fieldError: { color: "#b42318", fontSize: 11, marginTop: 5 },
  passwordNotice: {
    backgroundColor: "#f6f7ff",
    borderRadius: 11,
    padding: 12,
    marginTop: 14,
  },
  noticeText: { color: "#545d91", fontSize: 12, lineHeight: 18 },
  feedback: {
    fontSize: 12,
    lineHeight: 18,
    borderRadius: 9,
    padding: 10,
    marginTop: 13,
  },
  success: { color: "#267348", backgroundColor: "#eaf7ef" },
  failure: { color: "#b42318", backgroundColor: "#fff0ef" },
  button: {
    minHeight: 47,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#4f46e5",
    borderRadius: 10,
    marginTop: 18,
  },
  buttonText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  secondaryButton: {
    minHeight: 47,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#d8dcf8",
    borderRadius: 10,
    marginTop: 18,
  },
  secondaryText: { color: "#4f46e5", fontSize: 14, fontWeight: "600" },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.55 },
});
