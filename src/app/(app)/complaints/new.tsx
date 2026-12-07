import { api, ApiError } from "@/lib/api";
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Image,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

// TODO: replace these with the values from app/Enums/ComplaintCategory.php
const CATEGORIES = [
  "maintenance",
  "noise",
  "security",
  "cleanliness",
  "parking",
  "other",
];

const categoryLabel = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

export default function NewComplaint() {
  const router = useRouter();
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
    });
    if (!result.canceled) setPhoto(result.assets[0]);
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("category", category);
      form.append("title", title.trim());
      form.append("description", description.trim());
      if (photo) form.append("photo", new File(photo.uri) as any);

      const res = await api<{ data: { id: number } }>("/complaints", {
        method: "POST",
        form,
      });
      router.replace({
        pathname: "/complaints/[id]",
        params: { id: String(res.data.id) },
      });
    } catch (e) {
      if (e instanceof ApiError) {
        const first = Object.values(e.errors ?? {})[0]?.[0];
        setError(first ?? e.message);
      } else setError("Could not submit. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <Text style={styles.backArrow}>‹</Text>
        <Text style={styles.backText}>All complaints</Text>
      </Pressable>

      <Text style={styles.eyebrow}>LET US KNOW</Text>
      <Text style={styles.title}>File a complaint</Text>
      <Text style={styles.subtitle}>
        Tell the management team what’s happening. We’ll keep you updated.
      </Text>

      <View style={styles.formCard}>
        <Text style={styles.label}>What is this about?</Text>
        <View style={styles.categories}>
          {CATEGORIES.map((value) => {
            const selected = value === category;
            return (
              <Pressable
                key={value}
                onPress={() => setCategory(value)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.categoryChip, selected && styles.selectedChip]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    selected && styles.selectedCategoryText,
                  ]}
                >
                  {categoryLabel(value)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Title</Text>
        <TextInput
          placeholder="A short summary of the issue"
          placeholderTextColor="#9aa5b4"
          value={title}
          onChangeText={setTitle}
          maxLength={150}
          style={styles.input}
          returnKeyType="next"
        />
        <Text style={styles.counter}>{title.length}/150</Text>

        <Text style={styles.label}>Description</Text>
        <TextInput
          placeholder="Include where it happened and any useful details"
          placeholderTextColor="#9aa5b4"
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
          style={[styles.input, styles.descriptionInput]}
          maxLength={3000}
        />
        <Text style={styles.counter}>{description.length}/3000</Text>

        <Text style={styles.label}>
          Photo <Text style={styles.optional}>(optional)</Text>
        </Text>
        <Pressable
          onPress={() => void pickPhoto()}
          disabled={busy}
          style={({ pressed }) => [
            styles.photoPicker,
            pressed && styles.pressed,
          ]}
        >
          {photo ? (
            <Image source={{ uri: photo.uri }} style={styles.photoPreview} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <View style={styles.photoIcon}>
                <Text style={styles.photoIconText}>＋</Text>
              </View>
              <Text style={styles.photoTitle}>Add a photo</Text>
              <Text style={styles.photoHint}>
                Choose an image from your library
              </Text>
            </View>
          )}
        </Pressable>
        {photo && (
          <Pressable onPress={() => setPhoto(null)} style={styles.removePhoto}>
            <Text style={styles.removePhotoText}>Remove photo</Text>
          </Pressable>
        )}

        {error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}

        <Pressable
          onPress={() => void submit()}
          disabled={busy || !title.trim() || !description.trim()}
          style={({ pressed }) => [
            styles.submitButton,
            pressed && styles.pressed,
            (busy || !title.trim() || !description.trim()) && styles.disabled,
          ]}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>Submit complaint</Text>
          )}
        </Pressable>
        <Text style={styles.helper}>
          You can follow updates from your complaints list.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f4f6fa" },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 32 },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 20,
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
    marginTop: 8,
    marginBottom: 19,
  },
  formCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5e9f0",
    borderRadius: 16,
    padding: 17,
  },
  label: {
    color: "#465368",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 14,
    marginBottom: 7,
  },
  categories: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  categoryChip: {
    borderWidth: 1,
    borderColor: "#e1e6ee",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: "#fff",
  },
  selectedChip: { borderColor: "#cfd3fa", backgroundColor: "#f0f2ff" },
  categoryText: { color: "#647084", fontSize: 12, fontWeight: "500" },
  selectedCategoryText: { color: "#4f46e5", fontWeight: "700" },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: "#1e293b",
    fontSize: 13,
    backgroundColor: "#fff",
  },
  descriptionInput: { minHeight: 126, paddingTop: 12 },
  counter: { color: "#9aa5b4", fontSize: 10, textAlign: "right", marginTop: 4 },
  optional: { color: "#929dad", fontWeight: "400" },
  photoPicker: {
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderStyle: "dashed",
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#fafbfe",
  },
  photoPlaceholder: {
    minHeight: 130,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  photoIcon: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "#eef2ff",
    marginBottom: 8,
  },
  photoIconText: { color: "#4f46e5", fontSize: 20, lineHeight: 22 },
  photoTitle: { color: "#344054", fontSize: 13, fontWeight: "600" },
  photoHint: { color: "#929dad", fontSize: 11, marginTop: 4 },
  photoPreview: { width: "100%", height: 210, resizeMode: "cover" },
  removePhoto: { alignSelf: "flex-end", paddingTop: 8 },
  removePhotoText: { color: "#b42318", fontSize: 11, fontWeight: "600" },
  error: {
    color: "#b42318",
    backgroundColor: "#fff0ef",
    padding: 10,
    borderRadius: 9,
    fontSize: 12,
    marginTop: 13,
  },
  submitButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4f46e5",
    borderRadius: 10,
    marginTop: 18,
  },
  submitText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.75 },
  helper: {
    color: "#929dad",
    fontSize: 11,
    textAlign: "center",
    marginTop: 11,
  },
});
