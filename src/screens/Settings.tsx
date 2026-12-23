import React from "react";
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { makeStyles, useColors } from "../theme";
import { Button, Icon, Muted } from "../ui";
import { isSamsung } from "../lib/notifications";
import { Civil, formatCivil } from "../lib/dates";

const PRIVACY_URL = "https://github.com/sudhir-b/outlived/blob/main/PRIVACY.md";

export function Settings({
  dob, hour, minute, remindersOff, onChangeDob, onChangeTime, onRequestPermission, onKeepAwake, onColours,
}: {
  dob: Civil; hour: number; minute: number; remindersOff: boolean;
  onChangeDob: () => void; onChangeTime: (h: number, m: number) => void; onRequestPermission: () => void; onKeepAwake: () => void; onColours: () => void;
}) {
  const styles = useStyles();
  const C = useColors();
  const time = new Date(2000, 0, 1, hour, minute);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ padding: 24, paddingBottom: 56 }}>
      <View style={styles.group}>
        <Pressable onPress={onChangeDob} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
          <Text style={styles.label}>Date of birth</Text>
          <View style={styles.value}>
            <Text style={styles.valueText}>{formatCivil(dob)}</Text>
            <Icon name="chevron-forward" size={20} color={C.muted} />
          </View>
        </Pressable>
        <View style={styles.divider} />
        {Platform.OS === "ios" ? (
          <View style={styles.row}>
            <Text style={styles.label}>Reminder time</Text>
            <DateTimePicker
              value={time}
              mode="time"
              themeVariant={C.dark ? "dark" : "light"}
              accentColor={C.accent}
              display="compact"
              onValueChange={(_, d) => onChangeTime(d.getHours(), d.getMinutes())}
            />
          </View>
        ) : (
          // Android has no inline time control; mounting the picker would pop its dialog straight away, so the row opens it on tap.
          <Pressable
            onPress={() => DateTimePickerAndroid.open({ value: time, mode: "time", is24Hour: uses24Hour(), onValueChange: (_, d) => onChangeTime(d.getHours(), d.getMinutes()) })}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
          >
            <Text style={styles.label}>Reminder time</Text>
            <Text style={styles.timeText}>{time.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</Text>
          </Pressable>
        )}
      </View>
      <Muted style={styles.footnote}>
        {remindersOff ? "Notifications are off, so reminders can't reach you." : "On the day you outlast someone, you'll get a notification at this time."}
      </Muted>
      {remindersOff && <View style={{ marginTop: 14 }}><Button title="Turn on notifications" secondary onPress={onRequestPermission} /></View>}

      {/* iPhones deliver reminders however long the app goes unopened. Android phones stop apps they think are unused. */}
      {Platform.OS === "android" && (
        <>
          <View style={[styles.group, { marginTop: 28 }]}>
            <Pressable onPress={onKeepAwake} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
              <Text style={styles.label}>Keep my reminders coming</Text>
              <Icon name="open-outline" size={20} color={C.muted} />
            </Pressable>
          </View>
          <Muted style={styles.footnote}>
            {isSamsung
              ? "Samsung phones stop an app you haven't opened for 16 days. Add Outlasted to Never sleeping apps so your reminders still arrive."
              : "This phone can stop an app you haven't opened for a few months. Turn off the setting for unused apps so your reminders still arrive."}
          </Muted>
        </>
      )}

      <View style={[styles.group, { marginTop: 28 }]}>
        <Pressable onPress={onColours} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
          <Text style={styles.label}>Colours</Text>
          <View style={styles.value}>
            <Text style={styles.valueText}>{C.name}</Text>
            <Icon name="chevron-forward" size={20} color={C.muted} />
          </View>
        </Pressable>
      </View>

      {/* Google Play requires the privacy policy to be reachable from inside the app, not just the store listing. */}
      <View style={[styles.group, { marginTop: 28 }]}>
        <Pressable onPress={() => Linking.openURL(PRIVACY_URL)} style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}>
          <Text style={styles.label}>Privacy policy</Text>
          <Icon name="open-outline" size={20} color={C.muted} />
        </Pressable>
      </View>
    </ScrollView>
  );
}

function uses24Hour(): boolean {
  try {
    return !new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
  } catch {
    return true;
  }
}

const useStyles = makeStyles((C) => ({
  screen: { flex: 1, backgroundColor: C.bg },
  timeText: { fontSize: 19, fontWeight: "600", color: C.accent },
  group: { backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 18 },
  row: { minHeight: 60, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: C.muted, opacity: 0.35 },
  label: { fontSize: 19, color: C.text },
  value: { flexDirection: "row", alignItems: "center", gap: 6 },
  valueText: { fontSize: 19, color: C.muted },
  footnote: { marginTop: 10, marginHorizontal: 4, fontSize: 15, lineHeight: 21 },
}));
