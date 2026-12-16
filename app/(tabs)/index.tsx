import { Icon } from "@/components/ledger/Icon";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TransactionComposer } from "@/components/ledger/TransactionComposer";
import { SendHomeSheet } from "@/components/ledger/SendHomeSheet";
import {
  AppHeader,
  C,
  DonutChart,
  EmptyState,
  LoadingState,
  MonthPicker,
  page,
  shadow,
  TransactionRow,
} from "@/components/ledger/ui";
import { useLedger } from "@/hooks/ledger-context";
import {
  balanceThrough,
  formatMoney,
  CURRENCIES,
  DEFAULT_PREFERENCES,
  monthTransactions,
  monthTotals,
  type Transaction,
} from "@/shared/ledger";

export default function HomeScreen() {
  const router = useRouter();
  const ledger = useLedger();
  const [month, setMonth] = useState(() => new Date());
  const [composer, setComposer] = useState(false);
  const [sendHome, setSendHome] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  if (!ledger.ready)
    return (
      <View style={page.root}>
        <LoadingState />
      </View>
    );
  const { data } = ledger;
  const monthItems = monthTransactions(ledger.converted, month);
  const totals = monthTotals(monthItems);
  const remaining = balanceThrough(ledger.converted, month);
  const spent = monthItems.filter((item) => item.kind === "expense");
  const top = data.categories
    .filter((category) => category.kind === "expense")
    .map((category) => ({
      category,
      value: spent
        .filter((item) => item.categoryId === category.id)
        .reduce((sum, item) => sum + item.amountCents, 0),
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);
  const recent = [...monthItems]
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt),
    )
    .slice(0, 4);
  return (
    <SafeAreaView style={page.root} edges={["top"]}>
      <ScrollView
        contentContainerStyle={page.content}
        showsVerticalScrollIndicator={false}
      >
        <AppHeader />
        {!data.onboardingComplete ? (
          <Onboarding
            initialCurrency={data.preferences.currency || DEFAULT_PREFERENCES.currency}
            onFinish={(currency) => {
              ledger.updatePreferences({ currency });
              ledger.finishOnboarding();
            }}
          />
        ) : (
          <>
            <MonthPicker date={month} onChange={setMonth} />
            <View style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>Remaining balance</Text>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={styles.balanceAmount}
              >
                {formatMoney(remaining, data.preferences.currency)}
              </Text>
              <Text style={styles.balanceHint}>
                This month {totals.income >= totals.expense ? "+" : "−"}
                {formatMoney(
                  Math.abs(totals.income - totals.expense),
                  data.preferences.currency,
                )}
              </Text>
              <View style={styles.balanceMeta}>
                <Text style={styles.balanceMetaText}>
                  Income {formatMoney(totals.income, data.preferences.currency)}
                </Text>
                <Text style={styles.balanceMetaText}>
                  Spent {formatMoney(totals.expense, data.preferences.currency)}
                </Text>
              </View>
            </View>
            {spent.length > 0 && (
              <View style={page.card}>
                <View style={styles.sectionHeader}>
                  <Text style={page.sectionTitle}>Where it went</Text>
                  <Pressable
                    onPress={() => router.push("/insights")}
                    accessibilityRole="button"
                    accessibilityLabel="See spending details in Insights"
                  >
                    <Text style={{ color: C.green, fontWeight: "700", fontSize: 13 }}>
                      Details
                    </Text>
                  </Pressable>
                </View>
                <View style={styles.chartRow}>
                  <DonutChart
                    items={top.map((item) => ({
                      value: item.value,
                      color: item.category.color,
                    }))}
                  />
                  <View style={{ flex: 1, gap: 12 }}>
                    {top.map(({ category, value }) => (
                      <View key={category.id} style={styles.categoryStat}>
                        <View style={[styles.dot, { backgroundColor: category.color }]} />
                        <Text
                          numberOfLines={1}
                          style={{ flex: 1, color: C.ink, fontSize: 13, fontWeight: "600" }}
                        >
                          {category.name}
                        </Text>
                        <Text style={{ color: C.ink, fontSize: 13, fontWeight: "700" }}>
                          {totals.expense ? Math.round((value / totals.expense) * 100) : 0}%
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            )}
            <View style={page.card}>
              <View style={styles.sectionHeader}>
                <Text style={page.sectionTitle}>Recent activity</Text>
                <Pressable
                  onPress={() => router.push("/activity")}
                  accessibilityRole="button"
                >
                  <Text style={{ color: C.green, fontWeight: "700", fontSize: 13 }}>
                    See all
                  </Text>
                </Pressable>
              </View>
              {recent.length ? (
                recent.map((item) => (
                  <TransactionRow
                    key={item.id}
                    item={item}
                    category={data.categories.find(
                      (category) => category.id === item.categoryId,
                    )}
                    currency={data.preferences.currency}
                    onPress={() =>
                      setEditing(data.transactions.find((t) => t.id === item.id) ?? null)
                    }
                  />
                ))
              ) : (
                <EmptyState
                  title="No entries this month"
                  text="Add an income or expense to see your balance here."
                  action="Add entry"
                  onAction={() => setComposer(true)}
                />
              )}
            </View>
          </>
        )}
      </ScrollView>
      {data.onboardingComplete && (
        <Pressable
          onPress={() => setComposer(true)}
          accessibilityRole="button"
          accessibilityLabel="Add income or expense"
          style={styles.fab}
        >
          <Icon name="add" size={22} color="#fff" />
          <Text style={{ color: "#fff", fontWeight: "700" }}>Add entry</Text>
        </Pressable>
      )}
      {(composer || (!!editing && !editing.remit)) && (
        <TransactionComposer
          visible
          categories={data.categories}
          currency={data.preferences.currency}
          editing={editing}
          onClose={() => {
            setComposer(false);
            setEditing(null);
          }}
          onSave={(item) => ledger.saveTransaction(item)}
          onSaveRecurring={ledger.addRecurring}
          onSendHome={
            ledger.data.preferences.sendHome
              ? () => {
                  setComposer(false);
                  setSendHome(true);
                }
              : undefined
          }
        />
      )}
      {(sendHome || !!editing?.remit) && (
        <SendHomeSheet
          visible
          display={ledger.data.preferences.currency}
          homeCurrency={ledger.data.preferences.homeCurrency ?? "PHP"}
          rates={ledger.rates}
          ratesLive={ledger.ratesUpdatedAt !== null}
          editing={editing?.remit ? editing : null}
          onClose={() => {
            setSendHome(false);
            setEditing(null);
          }}
          onSave={ledger.saveRemit}
        />
      )}
    </SafeAreaView>
  );
}
function Onboarding({
  initialCurrency,
  onFinish,
}: {
  initialCurrency: string;
  onFinish: (currency: string) => void;
}) {
  const [step, setStep] = useState(0);
  const [currency, setCurrency] = useState(initialCurrency);
  const steps = [
    {
      icon: "book-outline" as const,
      title: "Track money in and out.",
      body: "Log what you earn and spend. Your remaining balance carries over from month to month.",
    },
    {
      icon: "flash-outline" as const,
      title: "Add an entry in seconds.",
      body: "Choose a category, enter the amount and save. Everything stays on this phone and works offline.",
    },
    {
      icon: "sparkles-outline" as const,
      title: "Choose your currency.",
      body: "Pick the currency you use most. You can change it later in Settings, and your totals convert automatically.",
    },
  ];
  const current = steps[step];
  return (
    <View style={styles.onboard}>
      <View style={styles.onboardTop}>
        <Pressable
          onPress={() => onFinish(currency)}
          accessibilityRole="button"
        >
          <Text style={{ color: C.muted, fontWeight: "600" }}>Skip</Text>
        </Pressable>
      </View>
      <View style={styles.onboardArt}>
        <View style={styles.artCircle}>
          <Icon name={current.icon} size={42} color={C.green} />
        </View>
        <View style={styles.leafDot}>
          <Icon name="leaf" size={17} color="#fff" />
        </View>
      </View>
      <Text
        style={{
          fontSize: 29,
          lineHeight: 35,
          fontWeight: "800",
          color: C.ink,
          letterSpacing: -0.7,
        }}
      >
        {current.title}
      </Text>
      <Text style={{ color: C.muted, fontSize: 15, lineHeight: 23 }}>
        {current.body}
      </Text>
      {step === 2 && (
        <View style={styles.currencyWrap}>
          {CURRENCIES.map((value) => (
            <Pressable
              key={value}
              onPress={() => setCurrency(value)}
              accessibilityRole="button"
              accessibilityState={{ selected: currency === value }}
              style={[
                styles.currencyChip,
                currency === value && {
                  backgroundColor: C.green,
                  borderColor: C.green,
                },
              ]}
            >
              <Text
                style={{
                  color: currency === value ? "#fff" : C.ink,
                  fontWeight: "700",
                }}
              >
                {value}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.onboardBottom}>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {steps.map((_, i) => (
            <View
              key={i}
              style={{
                width: i === step ? 23 : 7,
                height: 7,
                borderRadius: 6,
                backgroundColor: i === step ? C.green : "#DCE1D9",
              }}
            />
          ))}
        </View>
        <Pressable
          onPress={() => (step < 2 ? setStep(step + 1) : onFinish(currency))}
          accessibilityRole="button"
          style={styles.onboardButton}
        >
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }}>
            {step === 2 ? "Start tracking" : "Continue"}
          </Text>
          <Icon name="arrow-forward" size={17} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  balanceCard: {
    backgroundColor: C.green,
    borderRadius: 25,
    padding: 21,
    overflow: "hidden",
    ...shadow,
  },
  balanceLabel: { color: "#D4E4D3", fontSize: 13, fontWeight: "600" },
  balanceAmount: {
    color: "#fff",
    fontSize: 36,
    fontWeight: "800",
    letterSpacing: -1,
    marginTop: 14,
  },
  balanceHint: { color: "#DCEAD8", fontSize: 12, marginTop: 5 },
  balanceMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  balanceMetaText: { color: "#E2EDE1", fontSize: 11, fontWeight: "600" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 13,
  },
  chartRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 9,
  },
  categoryStat: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  fab: {
    position: "absolute",
    right: 22,
    bottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    backgroundColor: C.green,
    minHeight: 52,
    paddingHorizontal: 20,
    borderRadius: 18,
    ...shadow,
  },
  onboard: {
    backgroundColor: "#fff",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.line,
    padding: 21,
    gap: 16,
    minHeight: 500,
    justifyContent: "space-between",
    ...shadow,
  },
  onboardTop: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  onboardArt: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 150,
  },
  artCircle: {
    width: 122,
    height: 122,
    borderRadius: 44,
    backgroundColor: "#EAF3EC",
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "-5deg" }],
  },
  leafDot: {
    position: "absolute",
    bottom: 23,
    right: "30%",
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: C.green,
    alignItems: "center",
    justifyContent: "center",
  },
  currencyWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  currencyChip: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  onboardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  onboardButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: C.green,
    borderRadius: 15,
    paddingHorizontal: 17,
    minHeight: 48,
  },
});
