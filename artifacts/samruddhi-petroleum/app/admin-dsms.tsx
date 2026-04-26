import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AdminTopBar from "@/components/AdminTopBar";
import { useColors } from "@/hooks/useColors";
import { useAdmin, type Dsm } from "@/contexts/AdminContext";
import { useShift } from "@/contexts/ShiftContext";
import { formatINR } from "@/utils/format";

export default function AdminDsmsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { dsms, addDsm, removeDsm, toggleDsmActive } = useAdmin();
  const { history } = useShift();

  const [showForm, setShowForm] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  const dsmStats = useMemo(() => {
    const map = new Map<string, { sales: number; shifts: number }>();
    for (const s of history) {
      const cur = map.get(s.meta.dsmId) ?? { sales: 0, shifts: 0 };
      cur.sales += s.totalSales;
      cur.shifts += 1;
      map.set(s.meta.dsmId, cur);
    }
    return map;
  }, [history]);

  const canSubmit = code.trim().length > 0 && name.trim().length > 0;

  const handleAdd = () => {
    if (!canSubmit) return;
    addDsm({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      phone: phone.trim(),
    });
    setCode("");
    setName("");
    setPhone("");
    setShowForm(false);
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleRemove = (dsm: Dsm) => {
    Alert.alert("Remove DSM?", `${dsm.code} · ${dsm.name}`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => removeDsm(dsm.id),
      },
    ]);
  };

  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AdminTopBar
        label="Admin"
        title="DSM Staff"
        rightSlot={
          <Pressable
            onPress={() => setShowForm((v) => !v)}
            hitSlop={12}
            style={styles.headerAddBtn}
          >
            <Feather
              name={showForm ? "x" : "plus"}
              size={18}
              color="#ffffff"
            />
          </Pressable>
        }
      />

      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 28 + webBottomInset },
        ]}
      >
        {showForm ? (
          <View
            style={[
              styles.formCard,
              { borderColor: colors.primary, backgroundColor: colors.accent },
            ]}
          >
            <Text style={[styles.formTitle, { color: colors.foreground }]}>
              Add new DSM
            </Text>

            <Field
              label="DSM Code"
              value={code}
              onChange={setCode}
              placeholder="e.g. DSM-004"
              autoCap
            />
            <Field
              label="Full Name"
              value={name}
              onChange={setName}
              placeholder="e.g. Vijay Sharma"
            />
            <Field
              label="Phone"
              value={phone}
              onChange={setPhone}
              placeholder="+91 ..."
              keyboardType="phone-pad"
            />

            <View style={styles.formActions}>
              <Pressable
                onPress={() => setShowForm(false)}
                style={[
                  styles.formCancel,
                  { borderColor: colors.border, backgroundColor: "#ffffff" },
                ]}
              >
                <Text style={[styles.formCancelText, { color: colors.foreground }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={handleAdd}
                disabled={!canSubmit}
                style={({ pressed }) => [
                  styles.formAdd,
                  {
                    backgroundColor: canSubmit ? colors.primary : "#cfd4d1",
                    opacity: pressed && canSubmit ? 0.9 : 1,
                  },
                ]}
              >
                <Feather name="check" size={16} color="#ffffff" />
                <Text style={styles.formAddText}>Add DSM</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {dsms.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { borderColor: colors.border, backgroundColor: "#fafafa" },
            ]}
          >
            <Feather name="users" size={26} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No DSMs added
            </Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Tap the + button to add your first DSM.
            </Text>
          </View>
        ) : (
          dsms.map((dsm) => {
            const s = dsmStats.get(dsm.code) ?? { sales: 0, shifts: 0 };
            return (
              <View
                key={dsm.id}
                style={[
                  styles.dsmCard,
                  { borderColor: colors.border, backgroundColor: "#ffffff" },
                ]}
              >
                <View style={styles.dsmHeader}>
                  <View
                    style={[
                      styles.avatar,
                      {
                        backgroundColor: dsm.active
                          ? colors.accent
                          : "#f3f4f6",
                        borderColor: dsm.active ? colors.primary : "#e5e7eb",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarText,
                        {
                          color: dsm.active ? colors.primary : colors.mutedForeground,
                        },
                      ]}
                    >
                      {(dsm.name || dsm.code)
                        .split(" ")
                        .map((p) => p[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.dsmName, { color: colors.foreground }]}>
                      {dsm.name}
                    </Text>
                    <Text
                      style={[styles.dsmMeta, { color: colors.mutedForeground }]}
                    >
                      {dsm.code}
                      {dsm.phone ? ` · ${dsm.phone}` : ""}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusChip,
                      {
                        backgroundColor: dsm.active ? "#ecfdf5" : "#f3f4f6",
                        borderColor: dsm.active ? colors.primary : "#cbd5e1",
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color: dsm.active ? colors.primary : "#475569",
                        },
                      ]}
                    >
                      {dsm.active ? "ACTIVE" : "INACTIVE"}
                    </Text>
                  </View>
                </View>

                <View style={styles.metricsRow}>
                  <View style={styles.metric}>
                    <Text
                      style={[styles.metricLabel, { color: colors.mutedForeground }]}
                    >
                      Shifts
                    </Text>
                    <Text style={[styles.metricValue, { color: colors.foreground }]}>
                      {s.shifts}
                    </Text>
                  </View>
                  <View style={styles.metric}>
                    <Text
                      style={[styles.metricLabel, { color: colors.mutedForeground }]}
                    >
                      Lifetime sales
                    </Text>
                    <Text style={[styles.metricValue, { color: colors.foreground }]}>
                      {formatINR(s.sales)}
                    </Text>
                  </View>
                </View>

                <View style={styles.actionsRow}>
                  <Pressable
                    onPress={() => toggleDsmActive(dsm.id)}
                    style={[
                      styles.toggleBtn,
                      { borderColor: colors.border, backgroundColor: "#fafafa" },
                    ]}
                  >
                    <Feather
                      name={dsm.active ? "pause" : "play"}
                      size={14}
                      color={colors.foreground}
                    />
                    <Text style={[styles.toggleText, { color: colors.foreground }]}>
                      {dsm.active ? "Deactivate" : "Activate"}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleRemove(dsm)}
                    style={styles.removeBtn}
                  >
                    <Feather name="trash-2" size={14} color="#dc2626" />
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  autoCap,
  keyboardType,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  autoCap?: boolean;
  keyboardType?: "default" | "phone-pad" | "decimal-pad";
}) {
  const colors = useColors();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          { borderColor: colors.border, backgroundColor: "#ffffff" },
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          autoCapitalize={autoCap ? "characters" : "none"}
          keyboardType={keyboardType ?? "default"}
          style={[styles.input, { color: colors.foreground }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  headerAddBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },

  scrollContent: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },

  formCard: {
    borderWidth: 1.5,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  formTitle: { fontFamily: "Inter_700Bold", fontSize: 15 },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12.5,
    letterSpacing: 0.2,
  },
  inputWrap: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 14.5,
    paddingVertical: 0,
  },
  formActions: { flexDirection: "row", gap: 10, marginTop: 4 },
  formCancel: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  formCancelText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  formAdd: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  formAddText: { color: "#ffffff", fontFamily: "Inter_700Bold", fontSize: 14 },

  emptyCard: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderRadius: 18,
  },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 16, marginTop: 6 },
  emptySub: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    textAlign: "center",
  },

  dsmCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  dsmHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: "Inter_700Bold", fontSize: 14 },
  dsmName: { fontFamily: "Inter_700Bold", fontSize: 15 },
  dsmMeta: { fontFamily: "Inter_500Medium", fontSize: 12, marginTop: 2 },

  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: {
    fontFamily: "Inter_700Bold",
    fontSize: 10.5,
    letterSpacing: 0.5,
  },

  metricsRow: { flexDirection: "row", gap: 10 },
  metric: { flex: 1 },
  metricLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  metricValue: { fontFamily: "Inter_700Bold", fontSize: 14, marginTop: 4 },

  actionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
  },
  toggleText: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  removeBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#fef2f2",
    alignItems: "center",
    justifyContent: "center",
  },
});
