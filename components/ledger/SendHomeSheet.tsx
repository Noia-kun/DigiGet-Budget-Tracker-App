import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { DateField } from "@/components/ledger/DateField";
import { Icon } from "@/components/ledger/Icon";
import { C, TextField } from "@/components/ledger/ui";
import {
  CURRENCIES,
  SEND_HOME_ID,
  currencySymbol,
  dateKey,
  formatMoney,
  type Transaction,
} from "@/shared/ledger";
import type { Rates } from "@/shared/rates";
import { costCents, marketRate } from "@/shared/remit";

type Props = {
  visible: boolean;
  display: string;
  homeCurrency: string;
  rates: Rates;
  ratesLive: boolean;
  editing?: Transaction | null;
  onClose: () => void;
  onSave: (item: Transaction) => void;
};

const toCents = (text: string) => {
  const n = Number(text.replace(/,/g, ""));
  const cents = Math.round(n * 100);
  return Number.isFinite(n) && n > 0 && Number.isSafeInteger(cents) ? cents : null;
};

const newId = () =>
  `tx-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function SendHomeSheet({
  visible,
  display,
  homeCurrency,
  rates,
  ratesLive,
  editing,
  onClose,
  onSave,
}: Props) {
  const r = editing?.remit;
  const receiveCurrency = r?.receiveCurrency ?? homeCurrency;
  const options = CURRENCIES.filter((c) => c !== receiveCurrency);
  const [sendCurrency, setSendCurrency] = useState(
    editing?.currency ?? (display !== receiveCurrency ? display : options[0]),
  );
  const [picking, setPicking] = useState(false);
  const [amount, setAmount] = useState(
    r && editing ? ((editing.amountCents - r.feeCents) / 100).toFixed(2) : "",
  );
  const [fee, setFee] = useState(r && r.feeCents ? (r.feeCents / 100).toFixed(2) : "");
  const [received, setReceived] = useState(r ? (r.receivedCents / 100).toFixed(2) : "");
  const [date, setDate] = useState(editing?.date ?? dateKey());
  const [note, setNote] = useState(editing?.note ?? "");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const sentCents = toCents(amount);
  const gotCents = toCents(received);
  const feeCents = fee.trim() ? toCents(fee) : 0;
  const market = marketRate(sendCurrency, receiveCurrency, rates);
  const yourRate = sentCents && gotCents ? gotCents / sentCents : null;
  const cost =
    sentCents && gotCents && feeCents !== null && market
      ? costCents(sentCents + feeCents, gotCents, market)
      : null;
  const pct = cost !== null && sentCents ? (cost / (sentCents + (feeCents ?? 0))) * 100 : null;
  const savedRate = r?.marketRate ?? (ratesLive && market ? market : undefined);

  const submit = () => {
    if (!sentCents) {
      setError("Enter the amount you sent.");
      return;
    }
    if (!gotCents) {
      setError(`Enter the amount received in ${receiveCurrency}.`);
      return;
    }
    if (feeCents === null) {
      setError("Enter a valid fee, or leave it empty.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(`${date}T12:00:00`).getTime())) {
      setError("Enter a real date.");
      return;
    }
    onSave({
      id: editing?.id ?? newId(),
      kind: "expense",
      amountCents: sentCents + feeCents,
      categoryId: SEND_HOME_ID,
      note: note.trim(),
      date,
      currency: sendCurrency,
      updatedAt: new Date().toISOString(),
      remit: { receivedCents: gotCents, receiveCurrency, feeCents, marketRate: savedRate },
    });
    setSaved(true);
    setTimeout(onClose, 650);
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.grabber} />
        <View style={styles.header}>
          <Text style={styles.title}>{editing ? "Edit transfer" : "Send home"}</Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            style={styles.close}
          >
            <Icon name="close" size={21} color={C.ink} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ gap: 17, paddingBottom: 30 }}>
          <View>
            <Text style={styles.label}>You send</Text>
            <View style={styles.amountWrap}>
              <Pressable
                onPress={() => setPicking(!picking)}
                accessibilityRole="button"
                accessibilityLabel={`Currency ${sendCurrency}. Change`}
                style={styles.pill}
              >
                <Text style={{ color: C.green, fontSize: 22, fontWeight: "700" }}>
                  {currencySymbol(sendCurrency)}
                </Text>
                <Icon name="chevron-down" size={14} color={C.green} />
              </Pressable>
              <TextField
                value={amount}
                onChangeText={(t: string) => {
                  setAmount(t);
                  setError("");
                }}
                placeholder="0.00"
                keyboardType="decimal-pad"
                accessibilityLabel="Amount you send"
                style={styles.amountInput}
              />
            </View>
            {picking && (
              <View style={styles.chips}>
                {options.map((value) => (
                  <Pressable
                    key={value}
                    onPress={() => {
                      setSendCurrency(value);
                      setPicking(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sendCurrency === value }}
                    style={[
                      styles.chip,
                      sendCurrency === value && { borderColor: C.green, backgroundColor: "#EAF3EC" },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: sendCurrency === value ? C.green : C.ink,
                      }}
                    >
                      {value}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
          <View>
            <Text style={styles.label}>Fee in {sendCurrency} (optional)</Text>
            <TextField
              value={fee}
              onChangeText={(t: string) => {
                setFee(t);
                setError("");
              }}
              placeholder="0.00"
              keyboardType="decimal-pad"
              accessibilityLabel="Transfer fee"
            />
          </View>
          <View>
            <Text style={styles.label}>Your family receives</Text>
            <View style={styles.amountWrap}>
              <Text style={{ color: C.green, fontSize: 22, fontWeight: "700" }}>
                {currencySymbol(receiveCurrency)}
              </Text>
              <TextField
                value={received}
                onChangeText={(t: string) => {
                  setReceived(t);
                  setError("");
                }}
                placeholder="0.00"
                keyboardType="decimal-pad"
                accessibilityLabel={`Amount received in ${receiveCurrency}`}
                style={styles.amountInput}
              />
            </View>
          </View>
          {yourRate !== null && (
            <View style={styles.preview}>
              <Text style={styles.previewLine}>
                You got 1 {sendCurrency} = {yourRate.toFixed(2)} {receiveCurrency}
              </Text>
              {market !== null && (
                <Text style={styles.previewLine}>
                  Market rate: 1 {sendCurrency} = {market.toFixed(2)} {receiveCurrency}
                  {ratesLive ? "" : " (offline, may be out of date)"}
                </Text>
              )}
              {cost !== null && pct !== null && (
                <Text
                  style={[
                    styles.previewLine,
                    { fontWeight: "700", color: cost > 0 ? C.coral : C.green },
                  ]}
                >
                  {cost > 0 ? "Estimated cost" : "Better than market"}:{" "}
                  {formatMoney(Math.abs(cost), sendCurrency)} ({Math.abs(pct).toFixed(1)}%)
                </Text>
              )}
              {savedRate === undefined && (
                <Text style={styles.previewLine}>
                  No up-to-date rate yet, so this transfer won’t count toward cost totals.
                </Text>
              )}
            </View>
          )}
          <View>
            <Text style={styles.label}>Date</Text>
            <View style={{ flexDirection: "row" }}>
              <DateField value={date} onChange={(v) => setDate(v || dateKey())} placeholder="Date" label="Transfer date" />
            </View>
          </View>
          <View>
            <Text style={styles.label}>Provider or note (optional)</Text>
            <TextField
              value={note}
              onChangeText={setNote}
              placeholder="e.g. Wise, GCash"
              accessibilityLabel="Provider or note"
              maxLength={100}
              returnKeyType="done"
            />
          </View>
          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}
          {saved ? <Text style={styles.success}>Saved on this phone.</Text> : null}
          <Pressable onPress={submit} accessibilityRole="button" style={styles.save}>
            <Icon name={saved ? "checkmark-circle" : "checkmark"} size={18} color="#fff" />
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>
              {saved ? "Saved" : editing ? "Save changes" : "Save transfer"}
            </Text>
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
    marginBottom: 18,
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
  label: { fontSize: 13, color: C.muted, fontWeight: "600", marginBottom: 8 },
  amountWrap: {
    minHeight: 64,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: "#F7F8F4",
    borderRadius: 16,
    paddingHorizontal: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pill: { flexDirection: "row", alignItems: "center", gap: 4, paddingRight: 6 },
  amountInput: {
    flex: 1,
    borderWidth: 0,
    backgroundColor: "transparent",
    fontSize: 26,
    fontWeight: "800",
    paddingHorizontal: 0,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
  chip: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  preview: { backgroundColor: "#F5F6F1", borderRadius: 14, padding: 14, gap: 6 },
  previewLine: { color: C.ink, fontSize: 13, lineHeight: 18 },
  error: { color: "#A94435", fontSize: 13 },
  success: { color: C.green, fontSize: 13, fontWeight: "600" },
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