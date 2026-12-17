import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Icon } from "@/components/ledger/Icon";
import { C, TextField } from "@/components/ledger/ui";
import { currencySymbol, type Category } from "@/shared/ledger";

type Changes = Record<string, { cents: number; currency: string } | null>;

type Props = {
  visible: boolean;
  categories: Category[];
  currency: string;
  limits: Record<string, number>;
  onClose: () => void;
  onSave: (changes: Changes) => void;
};

export function BudgetEditor({ visible, categories, currency, limits, onClose, onSave }: Props) {
  const initial = (id: string) => (limits[id] ? (limits[id] / 100).toFixed(2) : "");
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(categories.map((c) => [c.id, initial(c.id)])),
  );
  const [error, setError] = useState("");
  const save = () => {
    const changes: Changes = {};
    for (const c of categories) {
      const text = (values[c.id] ?? "").trim().replace(/,/g, "");
      if (text === initial(c.id)) continue;
      if (!text) {
        changes[c.id] = null;
        continue;
      }
      const cents = Math.round(Number(text) * 100);
      if (!Number.isSafeInteger(cents) || cents <= 0) {
        setError(`Enter a valid amount for ${c.name}, or leave it empty.`);
        return;
      }
      changes[c.id] = { cents, currency };
    }
    onSave(changes);
    onClose();
  };
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.grabber} />
        <View style={styles.header}>
          <Text style={styles.title}>Monthly budgets</Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close budgets"
            style={styles.close}
          >
            <Icon name="close" size={21} color={C.ink} />
          </Pressable>
        </View>
        <Text style={styles.hint}>
          Set a monthly limit for each category in {currency}. Leave it empty for no limit.
        </Text>
        <ScrollView keyboardShouldPersistTaps="handled" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingBottom: 30 }}>
          {categories.map((c) => (
            <View key={c.id} style={styles.row}>
              <View style={[styles.dot, { backgroundColor: c.color }]} />
              <Text numberOfLines={1} style={{ flex: 1, color: C.ink, fontWeight: "600" }}>
                {c.name}
              </Text>
              <Text style={{ color: C.muted }}>{currencySymbol(currency)}</Text>
              <TextField
                value={values[c.id] ?? ""}
                onChangeText={(text: string) => {
                  setValues({ ...values, [c.id]: text });
                  setError("");
                }}
                placeholder="No limit"
                keyboardType="decimal-pad"
                accessibilityLabel={`${c.name} monthly limit`}
                style={{ width: 120, textAlign: "right" }}
              />
            </View>
          ))}
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
          <Pressable onPress={save} accessibilityRole="button" style={styles.save}>
            <Icon name="checkmark" size={18} color="#fff" />
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>Save budgets</Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.card, paddingHorizontal: 22, paddingTop: 9 },
  grabber: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 3,
    backgroundColor: "#D8DDD5",
    marginBottom: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  title: { fontSize: 22, color: C.ink, fontWeight: "800" },
  close: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: "#F2F3EF",
    alignItems: "center",
    justifyContent: "center",
  },
  hint: { color: C.muted, fontSize: 13, lineHeight: 19, marginBottom: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  error: { color: "#A94435", fontSize: 13 },
  save: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: C.green,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
});