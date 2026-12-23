import React, { createContext, useContext, useEffect } from "react";
import { Appearance, StyleSheet } from "react-native";
import * as SystemUI from "expo-system-ui";
import { setLightNavigationBar } from "../modules/outlasted-native";

export type Palette = {
  name: string;
  dark: boolean;    // dark ground: the phone's own bars, dialogs and pickers follow this
  bg: string;
  card: string;
  text: string;
  muted: string;
  accent: string;   // the next milestone and the main actions
  onAccent: string; // text on an accent button
  line: string;
  track: string;
  outline: string;
  future: string;   // bars for milestones after the next one
  good: string;     // the ones already passed
};

// Text and buttons in every palette meet the 4.5:1 contrast guideline, on the ground and on cards.
export const PALETTES = {
  // Hearts maroon and white, with the crest's gold: the app was made for a Hearts fan.
  maroon: {
    name: "Maroon", dark: true, bg: "#59191F", card: "#6B2129", text: "#FFFFFF", muted: "#E3BFC4", accent: "#FFFFFF", onAccent: "#59191F",
    line: "#74303A", track: "#74303A", outline: "#8E434D", future: "#B98A91", good: "#F6BE5F",
  },
  navy: {
    name: "Navy", dark: true, bg: "#14274A", card: "#1D3560", text: "#FFFFFF", muted: "#B9C8E3", accent: "#FFFFFF", onAccent: "#14274A",
    line: "#2C4674", track: "#2C4674", outline: "#4C6BA3", future: "#8799BF", good: "#F6C15F",
  },
  green: {
    name: "Green", dark: true, bg: "#143C2C", card: "#1C4C39", text: "#FFFFFF", muted: "#B5D3C4", accent: "#FFFFFF", onAccent: "#143C2C",
    line: "#2A5E48", track: "#2A5E48", outline: "#4A8169", future: "#84A898", good: "#F4C55C",
  },
  purple: {
    name: "Purple", dark: true, bg: "#3B1D4F", card: "#4A2862", text: "#FFFFFF", muted: "#D6C0E3", accent: "#FFFFFF", onAccent: "#3B1D4F",
    line: "#5A3672", track: "#5A3672", outline: "#7C5598", future: "#A68ABA", good: "#F6C15F",
  },
  // Blue for the passed ones, because gold or orange on black looked like a certain website to the first testers.
  charcoal: {
    name: "Charcoal", dark: true, bg: "#1B1C1F", card: "#282A2E", text: "#FFFFFF", muted: "#B7BAC1", accent: "#FFFFFF", onAccent: "#1B1C1F",
    line: "#393C42", track: "#393C42", outline: "#5C616B", future: "#868A93", good: "#8CC5F2",
  },
  light: {
    name: "Light", dark: false, bg: "#FBF7F0", card: "#F0E8DC", text: "#2B1B1D", muted: "#6B585A", accent: "#7A1F2B", onAccent: "#FFFFFF",
    line: "#DDD0C0", track: "#E2D6C7", outline: "#A8937F", future: "#A8937F", good: "#875600",
  },
} satisfies Record<string, Palette>;

export type PaletteKey = keyof typeof PALETTES;
export const PALETTE_KEYS = Object.keys(PALETTES) as PaletteKey[];
export const isPalette = (key: unknown): key is PaletteKey => typeof key === "string" && key in PALETTES;

const Colors = createContext<Palette>(PALETTES.maroon);
export const useColors = () => useContext(Colors);

/** A StyleSheet that follows the chosen colours. Each is built once per palette, however many components use it. */
export function makeStyles<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(
  build: (C: Palette) => T & StyleSheet.NamedStyles<any>,
): () => T {
  const built = new Map<Palette, T>();
  return function useStyles() {
    const C = useColors();
    let styles = built.get(C);
    if (!styles) built.set(C, (styles = StyleSheet.create(build(C)) as T));
    return styles;
  };
}

export function PaletteProvider({ palette, children }: { palette: PaletteKey; children: React.ReactNode }) {
  const C = PALETTES[palette];
  useEffect(() => {
    // Alerts, pickers and the keyboard are the phone's own, and take light or dark from here.
    Appearance.setColorScheme(C.dark ? "dark" : "light");
    setLightNavigationBar(!C.dark);
    // What shows behind the app while a screen slides or the keyboard opens. Maroon otherwise, from app.json.
    SystemUI.setBackgroundColorAsync(C.bg).catch(() => {});
  }, [C]);
  return <Colors.Provider value={C}>{children}</Colors.Provider>;
}
