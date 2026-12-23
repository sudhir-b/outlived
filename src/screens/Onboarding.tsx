import React, { useMemo, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { makeStyles, useColors } from "../theme";
import { Button, H1, Icon, Muted, P } from "../ui";
import { countOutlasted } from "../lib/people";
import { Civil, formatCivilLong, fromUTCDate, toUTCDate, today } from "../lib/dates";

const OLDEST = toUTCDate({ y: 1900, m: 1, d: 1 });

export function Onboarding({ initial, withHeader, onDone }: { initial: Civil | null; withHeader?: boolean; onDone: (dob: Civil) => void }) {
  const [dob, setDob] = useState<Civil>(initial ?? { y: 1960, m: 1, d: 1 });
  const styles = useStyles();
  const C = useColors();
  const outlasted = useMemo(() => countOutlasted(dob), [dob]);
  const label = formatCivilLong(dob);
  const latest = toUTCDate(today());
  // Android can't show the wheel inside the page, so a tap opens its own dialog. Spinner style, because paging a calendar back sixty years is a chore.
  // The spinner dialog paints its own button text, ignoring the theme's accent, so the accent is passed in here.
  const openAndroidPicker = () =>
    DateTimePickerAndroid.open({
      value: toUTCDate(dob),
      mode: "date",
      display: "spinner",
      timeZoneName: "UTC",
      maximumDate: latest,
      minimumDate: OLDEST,
      positiveButton: { textColor: C.accent },
      negativeButton: { textColor: C.accent },
      onValueChange: (_, d) => setDob(fromUTCDate(d)),
    });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, withHeader && { paddingTop: 24 }]} alwaysBounceVertical={false}>
      {!withHeader && <H1>When were you born?</H1>}
      {Platform.OS === "ios" ? (
        <View style={[styles.card, { marginTop: withHeader ? 0 : 32 }]}>
          <DateTimePicker
            value={toUTCDate(dob)}
            mode="date"
            display="spinner"
            themeVariant={C.dark ? "dark" : "light"}
            timeZoneName="UTC"
            maximumDate={latest}
            minimumDate={OLDEST}
            onValueChange={(_, d) => setDob(fromUTCDate(d))}
            style={{ height: 216 }}
          />
        </View>
      ) : (
        <Pressable onPress={openAndroidPicker} style={({ pressed }) => [styles.field, { marginTop: withHeader ? 0 : 32 }, pressed && { opacity: 0.7 }]}>
          <Text style={styles.fieldText}>{label}</Text>
          <Icon name="calendar-outline" size={26} color={C.accent} />
        </Pressable>
      )}
      {Platform.OS === "ios" && <P style={{ marginBottom: 24, textAlign: "center" }}>{label}</P>}
      {/* Something back straight away, before being asked to choose anybody. The youngest haven't outlasted anyone yet. */}
      <View style={[styles.count, outlasted === 0 && { opacity: 0 }]} accessible accessibilityLiveRegion="polite">
        <Text style={styles.number}>{outlasted.toLocaleString()}</Text>
        <Muted>{outlasted === 1 ? "famous person outlasted" : "famous people outlasted"}</Muted>
      </View>
      <Button title={withHeader ? "Save" : "Continue"} onPress={() => onDone(dob)} />
    </ScrollView>
  );
}

const useStyles = makeStyles((C) => ({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 24, paddingTop: 64, paddingBottom: 36 },
  card: { marginBottom: 32, backgroundColor: C.card, borderRadius: 16, height: 216, overflow: "hidden", justifyContent: "center" },
  field: { marginBottom: 32, backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 20, paddingVertical: 22, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  fieldText: { fontSize: 24, fontWeight: "700", color: C.text },
  count: { alignItems: "center", marginBottom: 32 },
  number: { fontSize: 64, lineHeight: 70, fontWeight: "800", letterSpacing: -2, color: C.good, fontVariant: ["tabular-nums"] },
}));
