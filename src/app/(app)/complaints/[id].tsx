import { usePolling } from "@/hooks/usePolling";
import { api, API_URL, ApiError, getToken } from "@/lib/api";
import type { Complaint } from "@/lib/types";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

const statusTone = (status?: string) => {
  switch (status) {
    case "resolved":
      return { label: "Resolved", background: "#eaf7ef", color: "#267348" };
    case "closed":
      return { label: "Closed", background: "#eef1f5", color: "#596579" };
    case "in_progress":
      return { label: "In progress", background: "#fff5df", color: "#946200" };
    default:
      return {
        label: status?.replaceAll("_", " ") || "Open",
        background: "#eef2ff",
        color: "#4f46e5",
      };
  }
};

const formatDate = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-MY", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
};

export default function ComplaintDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, loading, error, refresh } = usePolling(
    () => api<{ data: Complaint }>(`/complaints/${id}`),
    { key: id },
  );
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const sendComment = async () => {
    if (!comment.trim()) return;
    setSending(true);
    setCommentError(null);
    try {
      await api(`/complaints/${id}/comments`, {
        method: "POST",
        body: { body: comment.trim() },
      });
      setComment("");
      await refresh();
    } catch (e) {
      setCommentError(
        e instanceof ApiError
          ? (Object.values(e.errors ?? {})[0]?.[0] ?? e.message)
          : "Could not send your comment.",
      );
    } finally {
      setSending(false);
    }
  };

  if (loading && !data)
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#4f46e5" />
        <Text style={styles.muted}>Loading complaint…</Text>
      </View>
    );
  if (error && !data)
    return (
      <View style={styles.errorCard}>
        <Text style={styles.errorTitle}>Couldn’t load this complaint</Text>
        <Text style={styles.muted}>{error.message}</Text>
        <Pressable onPress={() => router.back()} style={styles.backTextButton}>
          <Text style={styles.backText}>Back to complaints</Text>
        </Pressable>
      </View>
    );

  const complaint = data?.data;
  if (!complaint) return null;
  const tone = statusTone(complaint.status);
  const comments = complaint.comments ?? [];
  const canComment = complaint.status !== "closed";

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.backButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.backArrow}>‹</Text>
          <Text style={styles.backText}>All complaints</Text>
        </Pressable>

        <View style={styles.headerCard}>
          <View style={styles.metaTop}>
            <Text style={styles.category}>
              {complaint.category?.replaceAll("_", " ") || "Complaint"}
            </Text>
            <View style={[styles.badge, { backgroundColor: tone.background }]}>
              <Text style={[styles.badgeText, { color: tone.color }]}>
                {tone.label}
              </Text>
            </View>
          </View>
          <Text style={styles.title}>{complaint.title}</Text>
          {!!complaint.created_at && (
            <Text style={styles.date}>
              Filed {formatDate(complaint.created_at)}
            </Text>
          )}
          <View style={styles.divider} />
          <Text style={styles.description}>{complaint.description}</Text>
        </View>

        {complaint.has_photo && (
          <View style={styles.photoCard}>
            <Text style={styles.sectionTitle}>Attached photo</Text>
            <Image
              source={{
                uri: `${API_URL}/complaints/${id}/photo`,
                headers: { Authorization: `Bearer ${getToken()}` },
              }}
              style={styles.photo}
              contentFit="cover"
            />
          </View>
        )}

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Conversation</Text>
            <Text style={styles.sectionHint}>
              Updates from you and the management team
            </Text>
          </View>
          <Text style={styles.commentCount}>{comments.length}</Text>
        </View>

        {comments.length ? (
          comments.map((item) => (
            <View key={item.id} style={styles.commentCard}>
              <View style={styles.commentTop}>
                <Text style={styles.author}>
                  {item.author?.name || "Community member"}
                </Text>
                {!!item.author?.role && (
                  <Text style={styles.role}>{item.author.role}</Text>
                )}
              </View>
              <Text style={styles.commentBody}>{item.body}</Text>
              {!!item.created_at && (
                <Text style={styles.commentDate}>
                  {formatDate(item.created_at)}
                </Text>
              )}
            </View>
          ))
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.muted}>
              No comments yet. Add a message if you have more details.
            </Text>
          </View>
        )}

        {canComment ? (
          <View style={styles.replyCard}>
            <Text style={styles.replyTitle}>Add a comment</Text>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Write a message…"
              placeholderTextColor="#9aa5b4"
              multiline
              textAlignVertical="top"
              style={styles.commentInput}
              maxLength={2000}
            />
            {!!commentError && (
              <Text accessibilityRole="alert" style={styles.commentError}>
                {commentError}
              </Text>
            )}
            <Pressable
              onPress={() => void sendComment()}
              disabled={sending || !comment.trim()}
              style={({ pressed }) => [
                styles.sendButton,
                pressed && styles.pressed,
                (sending || !comment.trim()) && styles.disabled,
              ]}
            >
              {sending ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.sendText}>Send comment</Text>
              )}
            </Pressable>
          </View>
        ) : (
          <Text style={styles.closedNote}>
            This complaint is closed, so comments are turned off.
          </Text>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: "#f4f6fa" },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 32 },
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
    gap: 6,
  },
  errorTitle: { color: "#172033", fontWeight: "700", fontSize: 15 },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 18,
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
  backTextButton: { alignSelf: "flex-start", marginTop: 8 },
  headerCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 17,
  },
  metaTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  category: {
    color: "#737f93",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  badge: { borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5 },
  badgeText: { fontSize: 10, fontWeight: "700", textTransform: "capitalize" },
  title: {
    color: "#1e293b",
    fontSize: 21,
    lineHeight: 28,
    fontWeight: "700",
    marginTop: 14,
  },
  date: { color: "#96a0af", fontSize: 11, marginTop: 7 },
  divider: { height: 1, backgroundColor: "#edf0f4", marginVertical: 15 },
  description: { color: "#526176", fontSize: 14, lineHeight: 22 },
  photoCard: {
    marginTop: 13,
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 14,
  },
  photo: {
    height: 220,
    width: "100%",
    borderRadius: 10,
    marginTop: 11,
    backgroundColor: "#eef1f5",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 27,
    marginBottom: 11,
  },
  sectionTitle: { color: "#253247", fontSize: 16, fontWeight: "700" },
  sectionHint: { color: "#8995a6", fontSize: 11, marginTop: 4 },
  commentCount: {
    color: "#596579",
    fontSize: 11,
    fontWeight: "600",
    backgroundColor: "#e9edf3",
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 5,
    overflow: "hidden",
  },
  commentCard: {
    backgroundColor: "#fff",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 14,
    marginBottom: 9,
  },
  commentTop: { flexDirection: "row", alignItems: "center", gap: 7 },
  author: { color: "#344054", fontSize: 12, fontWeight: "700" },
  role: { color: "#7e899a", fontSize: 10, textTransform: "capitalize" },
  commentBody: { color: "#526176", fontSize: 13, lineHeight: 20, marginTop: 8 },
  commentDate: { color: "#9aa5b4", fontSize: 10, marginTop: 9 },
  emptyCard: {
    backgroundColor: "#fff",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 15,
  },
  replyCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#e5e9f0",
    padding: 15,
    marginTop: 13,
  },
  replyTitle: {
    color: "#344054",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 9,
  },
  commentInput: {
    minHeight: 96,
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderRadius: 10,
    padding: 11,
    color: "#1e293b",
    fontSize: 13,
    backgroundColor: "#fff",
  },
  commentError: { color: "#b42318", fontSize: 12, marginTop: 8 },
  sendButton: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4f46e5",
    borderRadius: 10,
    marginTop: 11,
  },
  sendText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.75 },
  closedNote: {
    color: "#7b8798",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 12,
    padding: 12,
    backgroundColor: "#eef1f5",
    borderRadius: 10,
  },
});
