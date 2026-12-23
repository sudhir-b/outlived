import React from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { makeStyles, useColors } from "../theme";
import { Button, Label, Muted } from "../ui";
import { Outlive, ageInWords, bookDates, diedYoung, wikipediaUrl } from "../lib/people";
import { words } from "../lib/words";
import { formatCivil } from "../lib/dates";

/** Who someone was and when you pass them. A reminder can cover several people on one day, so this takes a list. */
export function PersonPage({ outlives, picks, onToggle }: { outlives: Outlive[]; picks: Set<string>; onToggle: (id: string) => void }) {
  const styles = useStyles();
  const C = useColors();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentContainerStyle={styles.content}>
      {outlives.map((o, i) => (
        <View key={o.person.id} style={i > 0 && styles.divider}>
          <Card o={o} picked={picks.has(o.person.id)} onToggle={() => onToggle(o.person.id)} />
        </View>
      ))}
    </ScrollView>
  );
}

function Card({ o, picked, onToggle }: { o: Outlive; picked: boolean; onToggle: () => void }) {
  const styles = useStyles();
  const C = useColors();
  const p = o.person;
  const ahead = o.daysAway >= 0;
  const { birth, death } = bookDates(p);
  const w = words(p);
  const passed = diedYoung(p) ? `YOU REACHED ${w.their.toUpperCase()} AGE` : `YOU OUTLASTED ${w.them.toUpperCase()}`;
  return (
    <View>
      <Text style={styles.name}>{p.name}</Text>
      {!!p.desc && <Muted style={styles.what}>{p.desc}</Muted>}
      <View style={styles.facts}>
        <Fact label="BORN" value={formatCivil(birth, p.precision)} />
        <Fact label="DIED" value={`${formatCivil(death, p.precision)}, aged ${ageInWords(p)}`} />
        <Fact label={ahead ? `YOU OUTLAST ${w.them.toUpperCase()}` : passed} value={when(o)} color={ahead ? C.accent : C.good} />
      </View>
      <Button title="Read on Wikipedia" onPress={() => Linking.openURL(wikipediaUrl(p))} />
      <View style={{ height: 12 }} />
      <Button title={picked ? "Remove from my list" : "Add to my list"} secondary onPress={onToggle} />
    </View>
  );
}

function Fact({ label, value, color }: { label: string; value: string; color?: string }) {
  const styles = useStyles();
  return (
    <View style={{ gap: 4 }}>
      <Label>{label}</Label>
      <Text style={[styles.value, !!color && { color }]}>{value}</Text>
    </View>
  );
}

function when(o: Outlive): string {
  // As precise as the person's own dates: a lifespan known only to the year can't put you past them on a given day.
  const date = formatCivil(o.date, o.person.precision);
  const d = o.daysAway;
  if (d === 0) return `Today, ${date}`;
  return d > 0 ? `${date}, in ${span(d)}` : `${date}, ${span(-d)} ago`;
}

function span(days: number): string {
  if (days < 60) return days === 1 ? "1 day" : `${days} days`;
  if (days <= 730) return `${Math.round(days / 30.44)} months`; // 730 is a day short of two years
  return `${Math.floor(days / 365.2425)} years`;
}

const useStyles = makeStyles((C) => ({
  content: { padding: 24, paddingBottom: 56 },
  divider: { marginTop: 36, paddingTop: 36, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.muted },
  name: { fontSize: 34, lineHeight: 38, fontWeight: "800", color: C.text, letterSpacing: -0.5 },
  what: { marginTop: 8, fontSize: 19, lineHeight: 26 },
  facts: { marginTop: 28, marginBottom: 32, gap: 18 },
  value: { fontSize: 20, lineHeight: 26, fontWeight: "600", color: C.text },
}));
