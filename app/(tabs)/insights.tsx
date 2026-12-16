import { Icon } from "@/components/ledger/Icon";
import { BudgetEditor } from "@/components/ledger/BudgetEditor";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AppHeader,
  C,
  DonutChart,
  EmptyState,
  LoadingState,
  MonthPicker,
  page,
} from "@/components/ledger/ui";
import { useLedger } from "@/hooks/ledger-context";
import { budgetRows } from "@/shared/budgets";
import { remitSummary } from "@/shared/remit";
import {
  balanceThrough,
  formatMoney,
  monthLabel,
  monthTransactions,
  monthTotals,
} from "@/shared/ledger";
export default function InsightsScreen() {
  const ledger = useLedger();
  const [month, setMonth] = useState(() => new Date());
  const [editingBudgets, setEditingBudgets] = useState(false);
  const current = monthTransactions(ledger.converted, month);
  const totals = monthTotals(current);
  const display = ledger.data.preferences.currency;
  const rows = budgetRows(ledger.data.categories, current, display, ledger.rates);
  const limits = Object.fromEntries(rows.map((r) => [r.category.id, r.limit]));
  const expenseCategories = ledger.data.categories.filter(
    (cat) => cat.kind === "expense" && !cat.archived,
  );
  const year = String(month.getFullYear());
  const allRemits = ledger.data.transactions.filter((t) => t.remit);
  const remit = remitSummary(
    allRemits.filter((t) => t.date.startsWith(year)),
    display,
    ledger.rates,
  );
  const remitPct = remit.costBase ? ((remit.cost / remit.costBase) * 100).toFixed(1) : null;
  const showRemit = !!ledger.data.preferences.sendHome || allRemits.length > 0;
  const remaining = balanceThrough(ledger.converted, month);
  const priorDate = useMemo(
    () => new Date(month.getFullYear(), month.getMonth() - 1, 1),
    [month],
  );
  const prior = monthTotals(
    monthTransactions(ledger.converted, priorDate),
  );
  const categoryTotals = ledger.data.categories
    .filter((cat) => cat.kind === "expense")
    .map((category) => ({
      category,
      value: current
        .filter(
          (item) => item.kind === "expense" && item.categoryId === category.id,
        )
        .reduce((sum, item) => sum + item.amountCents, 0),
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
  const expenseDiff = totals.expense - prior.expense;
  const changePercent = prior.expense
    ? Math.round((Math.abs(expenseDiff) / prior.expense) * 100)
    : null;
  if (!ledger.ready)
    return (
      <SafeAreaView style={page.root}>
        <LoadingState />
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={page.root} edges={["top"]}>
      <ScrollView
        contentContainerStyle={page.content}
        showsVerticalScrollIndicator={false}
      >
        <AppHeader />
        <View style={{ gap: 5 }}>
          <Text style={page.title}>Monthly insights</Text>
          <Text style={page.subtitle}>
            Where your money went this month.
          </Text>
        </View>
        <MonthPicker date={month} onChange={setMonth} />
        <View style={styles.overview}>
          <Text style={{ color: "#D8E7D8", fontSize: 13, fontWeight: "600" }}>
            Monthly net
          </Text>
          <Text adjustsFontSizeToFit numberOfLines={1} style={styles.balance}>
            {formatMoney(
              totals.income - totals.expense,
              ledger.data.preferences.currency,
            )}
          </Text>
          <Text style={{ color: "#DCE8DC", fontSize: 13 }}>
            {monthLabel(month)}
          </Text>
          <Text style={{ color: "#DCE8DC", fontSize: 13, marginTop: 4 }}>
            Remaining balance{" "}
            {formatMoney(remaining, ledger.data.preferences.currency)}
          </Text>
          <View style={styles.pair}>
            <View style={styles.pairItem}>
              <Icon
                name="arrow-down-circle-outline"
                size={17}
                color="#B9D58B"
              />
              <Text style={styles.pairLabel}>Income</Text>
              <Text style={styles.pairValue}>
                {formatMoney(totals.income, ledger.data.preferences.currency)}
              </Text>
            </View>
            <View style={styles.pairItem}>
              <Icon name="arrow-up-circle-outline" size={17} color="#F1AE90" />
              <Text style={styles.pairLabel}>Expenses</Text>
              <Text style={styles.pairValue}>
                {formatMoney(totals.expense, ledger.data.preferences.currency)}
              </Text>
            </View>
          </View>
        </View>
        <View style={page.card}>
          <Text style={page.sectionTitle}>Spending breakdown</Text>
          <Text style={[page.subtitle, { marginTop: 3 }]}>
            By category · {monthLabel(month)}
          </Text>
          {categoryTotals.length ? (
            <View style={{ marginTop: 16, gap: 14 }}>
              <View style={{ alignItems: "center", paddingBottom: 4 }}>
                <DonutChart
                  items={categoryTotals.map(({ category, value }) => ({
                    value,
                    color: category.color,
                  }))}
                  size={164}
                />
              </View>
              {categoryTotals.map(({ category, value }) => (
                <View key={category.id} style={styles.categoryRow}>
                  <View
                    style={[styles.dot, { backgroundColor: category.color }]}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{ color: C.ink, fontSize: 13, fontWeight: "700" }}
                    >
                      {category.name}
                    </Text>
                    <View style={styles.barBg}>
                      <View
                        style={{
                          width: `${Math.max(5, totals.expense ? (value / totals.expense) * 100 : 0)}%`,
                          height: 5,
                          backgroundColor: category.color,
                          borderRadius: 3,
                        }}
                      />
                    </View>
                  </View>
                  <View style={{ alignItems: "flex-end", width: 90 }}>
                    <Text
                      style={{ color: C.ink, fontSize: 13, fontWeight: "700" }}
                    >
                      {formatMoney(value, ledger.data.preferences.currency)}
                    </Text>
                    <Text
                      style={{ color: C.muted, fontSize: 11, marginTop: 2 }}
                    >
                      {totals.expense
                        ? Math.round((value / totals.expense) * 100)
                        : 0}
                      %
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <EmptyState
              title="No spending yet"
              text="Add an expense and your category breakdown will appear here."
            />
          )}
        </View>
        <View style={page.card}>
          <View style={styles.cardHeader}>
            <Text style={page.sectionTitle}>Budgets</Text>
            <Pressable onPress={() => setEditingBudgets(true)} accessibilityRole="button">
              <Text style={{ color: C.green, fontWeight: "700", fontSize: 13 }}>
                {rows.length ? "Edit" : "Set budgets"}
              </Text>
            </Pressable>
          </View>
          {rows.length ? (
            rows.map(({ category, spent, limit, ratio }) => {
              const over = spent > limit;
              const color = over ? C.coral : ratio >= 0.8 ? C.gold : C.green;
              return (
                <View key={category.id} style={{ marginTop: 14 }}>
                  <View style={styles.cardHeader}>
                    <Text style={{ color: C.ink, fontSize: 13, fontWeight: "700" }}>
                      {category.name}
                    </Text>
                    <Text
                      style={{
                        color: over ? C.coral : C.muted,
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      {over
                        ? `${formatMoney(spent - limit, display)} over`
                        : `${formatMoney(limit - spent, display)} left`}
                    </Text>
                  </View>
                  <View style={styles.barBg}>
                    <View
                      style={{
                        width: `${Math.min(100, ratio * 100)}%`,
                        height: 5,
                        backgroundColor: color,
                        borderRadius: 3,
                      }}
                    />
                  </View>
                  <Text style={{ color: C.muted, fontSize: 11, marginTop: 4 }}>
                    {formatMoney(spent, display)} of {formatMoney(limit, display)}
                  </Text>
                </View>
              );
            })
          ) : (
            <Text style={[page.subtitle, { marginTop: 8 }]}>
              Set a monthly limit for a category to see how much is left.
            </Text>
          )}
        </View>
        {showRemit && (
          <View style={page.card}>
            <Text style={page.sectionTitle}>Sent home in {year}</Text>
            {remit.count === 0 ? (
              <Text style={[page.subtitle, { marginTop: 8 }]}>
                Record a transfer from Add entry to see what sending money costs you.
              </Text>
            ) : (
              <View style={{ marginTop: 12, gap: 10 }}>
                <View style={styles.cardHeader}>
                  <Text style={page.label}>
                    Sent · {remit.count} {remit.count === 1 ? "transfer" : "transfers"}
                  </Text>
                  <Text style={styles.remitValue}>{formatMoney(remit.sent, display)}</Text>
                </View>
                <View style={styles.cardHeader}>
                  <Text style={page.label}>Fees</Text>
                  <Text style={styles.remitValue}>{formatMoney(remit.fees, display)}</Text>
                </View>
                <View style={styles.cardHeader}>
                  <Text style={page.label}>Estimated total cost</Text>
                  <Text style={[styles.remitValue, { color: remit.cost > 0 ? C.coral : C.green }]}>
                    {remit.costBase
                      ? `${formatMoney(remit.cost, display)} · ${remitPct}%`
                      : "Not available"}
                  </Text>
                </View>
                <Text style={{ color: C.muted, fontSize: 11, lineHeight: 16 }}>
                  Cost is the fees plus the gap to the market rate when each transfer was saved. Market rates are approximate.
                  {remit.unknown > 0
                    ? ` ${remit.unknown} ${remit.unknown === 1 ? "transfer" : "transfers"} had no rate saved and ${remit.unknown === 1 ? "isn’t" : "aren’t"} counted in the cost.`
                    : ""}
                </Text>
              </View>
            )}
          </View>
        )}
        <View style={page.card}>
          <Text style={page.sectionTitle}>Compared with last month</Text>
          <View style={styles.compare}>
            <View style={{ flex: 1 }}>
              <Text style={page.label}>{monthLabel(priorDate)}</Text>
              <Text style={styles.compareValue}>
                {formatMoney(prior.expense, ledger.data.preferences.currency)}
              </Text>
            </View>
            <Icon name="arrow-forward" size={19} color={C.muted} />
            <View style={{ flex: 1, alignItems: "flex-end" }}>
              <Text style={page.label}>{monthLabel(month)}</Text>
              <Text style={[styles.compareValue, { color: C.ink }]}>
                {formatMoney(totals.expense, ledger.data.preferences.currency)}
              </Text>
            </View>
          </View>
          {changePercent === null ? (
            <Text style={styles.compareNote}>
              Keep logging to see a month-over-month trend.
            </Text>
          ) : (
            <Text
              style={[
                styles.compareNote,
                { color: expenseDiff <= 0 ? C.green : C.coral },
              ]}
            >
              {expenseDiff <= 0 ? "↓" : "↑"} {changePercent}%{" "}
              {expenseDiff <= 0 ? "less" : "more"} spending than last month
            </Text>
          )}
        </View>
      </ScrollView>
      {editingBudgets && (
        <BudgetEditor
          visible
          categories={expenseCategories}
          currency={display}
          limits={limits}
          onClose={() => setEditingBudgets(false)}
          onSave={ledger.setBudgets}
        />
      )}
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  remitValue: { color: C.ink, fontSize: 14, fontWeight: "700" },
  overview: { backgroundColor: C.green, borderRadius: 24, padding: 21 },
  balance: {
    color: "#fff",
    fontSize: 34,
    letterSpacing: -0.7,
    fontWeight: "800",
    marginTop: 11,
  },
  pair: { flexDirection: "row", gap: 11, marginTop: 20 },
  pairItem: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.11)",
    borderRadius: 16,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  pairLabel: { color: "#DDE9DA", fontSize: 12, fontWeight: "600" },
  pairValue: {
    width: "100%",
    color: "#fff",
    fontSize: 15,
    fontWeight: "800",
    marginTop: 3,
  },
  categoryRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 11, height: 11, borderRadius: 6 },
  barBg: {
    marginTop: 6,
    width: "100%",
    height: 5,
    backgroundColor: "#F0F2EC",
    borderRadius: 3,
  },
  compare: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 20,
  },
  compareValue: {
    color: C.muted,
    fontSize: 18,
    fontWeight: "800",
    marginTop: 6,
  },
  compareNote: {
    marginTop: 16,
    color: C.muted,
    fontSize: 13,
    fontWeight: "700",
  },
});
