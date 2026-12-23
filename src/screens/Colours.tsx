import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { PALETTES, PALETTE_KEYS, PaletteKey, makeStyles, useColors } from "../theme";
import { Icon, Screen } from "../ui";

/** The whole app changes as you tap, so there's nothing to save. */
export function Colours({ current, onChange }: { current: PaletteKey; onChange: (key: PaletteKey) => void }) {
  const styles = useStyles();
  const C = useColors();
  return (
    <Screen style={{ paddingTop: 24 }}>
      <View style={styles.group} accessibilityRole="radiogroup">
        {PALETTE_KEYS.map((key, i) => {
          const p = PALETTES[key];
          return (
            <View key={key}>
              {i > 0 && <View style={styles.divider} />}
              <Pressable
                onPress={() => onChange(key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: key === current }}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
              >
                <View style={[styles.swatch, { backgroundColor: p.bg }]}>
                  <View style={[styles.dot, { backgroundColor: p.accent }]} />
                  <View style={[styles.dot, { backgroundColor: p.good }]} />
                </View>
                <Text style={styles.label}>{p.name}</Text>
                {key === current && <Icon name="checkmark" size={26} color={C.accent} />}
              </Pressable>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const useStyles = makeStyles((C) => ({
  group: { backgroundColor: C.card, borderRadius: 16, paddingHorizontal: 18 },
  row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 16 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: C.muted, opacity: 0.35 },
  // The outline keeps the current ground colour visible on its own card.
  swatch: { width: 52, height: 34, borderRadius: 10, borderWidth: 1.5, borderColor: C.muted, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  label: { flex: 1, fontSize: 19, color: C.text },
}));
