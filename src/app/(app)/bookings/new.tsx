import { usePolling } from "@/hooks/usePolling";
import { ApiError, api } from "@/lib/api";
import type { Facility, FacilityAvailability } from "@/lib/types";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

const today = () => new Date().toLocaleDateString("en-CA");
const toMin = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};
const toHHMM = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export default function NewBooking() {
  const router = useRouter();
  const [facilityId, setFacilityId] = useState<number | null>(null);
  const [date, setDate] = useState(today());
  const [startTime, setStartTime] = useState<string | null>(null);
  const [endTime, setEndTime] = useState<string | null>(null);
  const [purpose, setPurpose] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    data: facilityData,
    error: facilitiesError,
    loading: facilitiesLoading,
  } = usePolling(() => api<{ data: Facility[] }>("/facilities"), {
    key: "/facilities",
  });
  const facilityList = facilityData?.data ?? [];
  const facility = facilityList.find((item) => item.id === facilityId) ?? null;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date);

  const {
    data: availability,
    error: availabilityError,
    refresh: refreshAvailability,
  } = usePolling<FacilityAvailability | null>(
    () =>
      facilityId && validDate
        ? api<FacilityAvailability>(
            `/facilities/${facilityId}/availability?date=${date}`,
          )
        : Promise.resolve(null),
    { key: `availability:${facilityId}:${date}` },
  );
  const av =
    availability &&
    availability.facility_id === facilityId &&
    availability.date === date
      ? availability
      : null;
  const isToday = date === today();
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const isBooked = (slotStart: number) =>
    (av?.booked ?? []).some(
      (booking) =>
        toMin(booking.start_at) < slotStart + 30 &&
        toMin(booking.end_at) > slotStart,
    );
  const isTaken = (slotStart: number) =>
    isBooked(slotStart) || (isToday && slotStart <= nowMin);

  const startSlots: number[] = [];
  if (facility) {
    for (
      let minute = toMin(facility.open_time);
      minute + 30 <= toMin(facility.close_time);
      minute += 30
    ) {
      startSlots.push(minute);
    }
  }

  const endOptions: number[] = [];
  if (facility && startTime) {
    const start = toMin(startTime);
    const limit = Math.min(
      start + facility.max_duration_minutes,
      toMin(facility.close_time),
    );
    for (let end = start + 30; end <= limit; end += 30) {
      if (isBooked(end - 30)) break;
      endOptions.push(end);
    }
  }

  function pickFacility(id: number) {
    setFacilityId(id);
    setStartTime(null);
    setEndTime(null);
    setError(null);
  }

  function changeDate(value: string) {
    setDate(value);
    setStartTime(null);
    setEndTime(null);
    setError(null);
  }

  function pickStart(minutes: number) {
    setStartTime(toHHMM(minutes));
    setEndTime(null);
  }

  async function submit() {
    if (!facilityId || !startTime || !endTime) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/facilities/${facilityId}/bookings`, {
        method: "POST",
        body: {
          date,
          start_time: startTime,
          end_time: endTime,
          purpose: purpose.trim() || null,
        },
      });
      router.back();
    } catch (err) {
      if (err instanceof ApiError) {
        const first = Object.values(err.errors ?? {})[0]?.[0];
        setError(first ?? err.message);
        if (err.status === 409) {
          setStartTime(null);
          setEndTime(null);
          void refreshAvailability();
        }
      } else setError("Could not submit. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  const canSubmit = !!facilityId && !!startTime && !!endTime && !busy;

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
        <Text style={styles.backText}>Bookings</Text>
      </Pressable>

      <Text style={styles.eyebrow}>FACILITIES</Text>
      <Text style={styles.pageTitle}>New booking</Text>
      <Text style={styles.subtitle}>
        Choose a space, date and time that work for you.
      </Text>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Choose a facility</Text>
        <Text style={styles.step}>1 OF 3</Text>
      </View>
      {facilitiesLoading && !facilityData && (
        <ActivityIndicator style={styles.loader} color="#4f46e5" />
      )}
      {!!facilitiesError && !facilityData && (
        <Text accessibilityRole="alert" style={styles.error}>
          {facilitiesError.message}
        </Text>
      )}
      <View style={styles.facilityList}>
        {facilityList.map((item) => {
          const selected = item.id === facilityId;
          return (
            <Pressable
              key={item.id}
              onPress={() => pickFacility(item.id)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.facilityCard,
                selected && styles.facilitySelected,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.facilityTop}>
                <Text style={styles.facilityName}>{item.name}</Text>
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected && <View style={styles.radioDot} />}
                </View>
              </View>
              <Text style={styles.facilityHours}>
                {item.open_time.slice(0, 5)}–{item.close_time.slice(0, 5)}{" "}
                <Text style={styles.dot}>·</Text> Up to{" "}
                {item.max_duration_minutes} min
              </Text>
              <Text style={styles.approval}>
                {item.needs_approval
                  ? "Requires committee approval"
                  : "Instant confirmation"}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Pick a date</Text>
        <Text style={styles.step}>2 OF 3</Text>
      </View>
      <View style={styles.dateCard}>
        <Text style={styles.label}>Date</Text>
        <TextInput
          value={date}
          onChangeText={changeDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#9aa5b4"
          style={styles.input}
          keyboardType="numbers-and-punctuation"
        />
        <Text style={styles.helper}>
          Use YYYY-MM-DD format. Availability updates automatically.
        </Text>
      </View>

      {facility && (
        <View style={styles.timeCard}>
          <View style={styles.sectionHeaderInner}>
            <Text style={styles.sectionTitle}>Choose a time</Text>
            <Text style={styles.step}>3 OF 3</Text>
          </View>
          {!validDate ? (
            <Text style={styles.inlineMessage}>
              Enter a date in YYYY-MM-DD format to view available times.
            </Text>
          ) : !av ? (
            availabilityError ? (
              <Text accessibilityRole="alert" style={styles.error}>
                {availabilityError.message}
              </Text>
            ) : (
              <View style={styles.availabilityLoading}>
                <ActivityIndicator color="#4f46e5" />
                <Text style={styles.helper}>Checking available times…</Text>
              </View>
            )
          ) : (
            <>
              <Text style={styles.label}>Start time</Text>
              <View style={styles.slotGrid}>
                {startSlots.map((minutes) => {
                  const taken = isTaken(minutes);
                  const label = toHHMM(minutes);
                  const selected = label === startTime;
                  return (
                    <Pressable
                      key={minutes}
                      disabled={taken}
                      onPress={() => pickStart(minutes)}
                      accessibilityRole="button"
                      accessibilityState={{ selected, disabled: taken }}
                      style={[
                        styles.slot,
                        selected && styles.slotSelected,
                        taken && styles.slotUnavailable,
                      ]}
                    >
                      <Text
                        style={[
                          styles.slotText,
                          selected && styles.slotTextSelected,
                          taken && styles.slotTextUnavailable,
                        ]}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              {!!startTime && (
                <>
                  <Text style={styles.label}>End time</Text>
                  <View style={styles.slotGrid}>
                    {endOptions.map((minutes) => {
                      const label = toHHMM(minutes);
                      const selected = label === endTime;
                      return (
                        <Pressable
                          key={minutes}
                          onPress={() => setEndTime(label)}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          style={[styles.slot, selected && styles.slotSelected]}
                        >
                          <Text
                            style={[
                              styles.slotText,
                              selected && styles.slotTextSelected,
                            ]}
                          >
                            {label}
                          </Text>
                        </Pressable>
                      );
                    })}
                    {endOptions.length === 0 && (
                      <Text style={styles.inlineMessage}>
                        No end times available after this start time.
                      </Text>
                    )}
                  </View>
                </>
              )}
              <Text style={styles.slotHint}>
                Unavailable times are shown in grey.
              </Text>
            </>
          )}
        </View>
      )}

      {!!facility && !!startTime && !!endTime && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryEyebrow}>BOOKING SUMMARY</Text>
          <Text style={styles.summaryTitle}>{facility.name}</Text>
          <Text style={styles.summaryLine}>
            {date} · {startTime} to {endTime}
          </Text>
          <Text style={styles.summaryNote}>
            {facility.needs_approval
              ? "Your request will be sent to the committee for approval."
              : "Your booking will be confirmed immediately."}
          </Text>
        </View>
      )}

      <View style={styles.purposeSection}>
        <Text style={styles.label}>
          Purpose <Text style={styles.optional}>(optional)</Text>
        </Text>
        <TextInput
          value={purpose}
          onChangeText={setPurpose}
          maxLength={200}
          placeholder="e.g. Birthday party"
          placeholderTextColor="#9aa5b4"
          style={styles.input}
        />
      </View>

      {!!error && (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      )}

      <Pressable
        onPress={() => void submit()}
        disabled={!canSubmit}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.submit,
          pressed && styles.pressed,
          !canSubmit && styles.disabled,
        ]}
      >
        {busy ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.submitText}>Request booking</Text>
        )}
      </Pressable>
      <Text style={styles.bottomHint}>
        You can review your request from the Bookings tab.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f4f6fa" },
  content: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 38 },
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
  pageTitle: {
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
    marginBottom: 22,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 7,
    marginBottom: 10,
  },
  sectionHeaderInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  sectionTitle: { color: "#253247", fontSize: 15, fontWeight: "700" },
  step: {
    color: "#99a3b2",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  facilityList: { gap: 9 },
  facilityCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e3e8ef",
    borderRadius: 13,
    padding: 14,
  },
  facilitySelected: { borderColor: "#7771e8", backgroundColor: "#fbfbff" },
  facilityTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  facilityName: { color: "#263247", fontSize: 14, fontWeight: "700" },
  facilityHours: { color: "#647084", fontSize: 12, marginTop: 8 },
  dot: { color: "#aab3c0" },
  approval: { color: "#929dad", fontSize: 10, marginTop: 5 },
  radio: {
    width: 19,
    height: 19,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#c7cfdb",
    alignItems: "center",
    justifyContent: "center",
  },
  radioSelected: { borderColor: "#4f46e5" },
  radioDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#4f46e5",
  },
  dateCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e3e8ef",
    borderRadius: 13,
    padding: 14,
  },
  label: { color: "#465368", fontSize: 12, fontWeight: "600", marginBottom: 7 },
  input: {
    minHeight: 46,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    color: "#1e293b",
    fontSize: 13,
  },
  helper: { color: "#929dad", fontSize: 11, lineHeight: 16, marginTop: 7 },
  timeCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e3e8ef",
    borderRadius: 13,
    padding: 14,
    marginTop: 22,
  },
  availabilityLoading: { alignItems: "center", paddingVertical: 20, gap: 3 },
  inlineMessage: {
    color: "#7a8798",
    fontSize: 12,
    lineHeight: 18,
    paddingVertical: 7,
  },
  slotGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  slot: {
    minWidth: 67,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#dce2eb",
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 9,
    backgroundColor: "#fff",
  },
  slotSelected: { borderColor: "#4f46e5", backgroundColor: "#eef2ff" },
  slotUnavailable: { borderColor: "#edf0f4", backgroundColor: "#f2f4f7" },
  slotText: { color: "#526176", fontSize: 12, fontWeight: "600" },
  slotTextSelected: { color: "#4338ca" },
  slotTextUnavailable: { color: "#b7bfca" },
  slotHint: { color: "#9aa5b4", fontSize: 10, marginTop: 10 },
  summaryCard: {
    backgroundColor: "#eef2ff",
    borderColor: "#dfe3ff",
    borderWidth: 1,
    borderRadius: 13,
    padding: 15,
    marginTop: 19,
  },
  summaryEyebrow: {
    color: "#6366b0",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
  },
  summaryTitle: {
    color: "#262b54",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 7,
  },
  summaryLine: { color: "#4f568b", fontSize: 12, marginTop: 4 },
  summaryNote: { color: "#686f9e", fontSize: 11, lineHeight: 16, marginTop: 8 },
  purposeSection: { marginTop: 18 },
  optional: { color: "#98a2b1", fontWeight: "400" },
  error: {
    color: "#b42318",
    backgroundColor: "#fff0ef",
    borderRadius: 9,
    padding: 11,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 12,
  },
  submit: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4f46e5",
    borderRadius: 11,
    marginTop: 20,
  },
  submitText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.76 },
  loader: { marginVertical: 20 },
  bottomHint: {
    color: "#929dad",
    fontSize: 11,
    textAlign: "center",
    marginTop: 10,
  },
});
