import AsyncStorage from "@react-native-async-storage/async-storage";
import { Civil } from "./dates";
import { PaletteKey, isPalette } from "../theme";

export type Settings = {
  dob: Civil | null;
  picks: string[];
  notifyHour: number;
  notifyMinute: number;
  askedNotify: boolean; // we've explained reminders and offered to turn them on
  askedSleep: boolean;  // we've explained that a Samsung stops apps it thinks are unused
  palette: PaletteKey;
};

const KEY = "outlasted.settings.v1";
export const DEFAULTS: Settings = { dob: null, picks: [], notifyHour: 9, notifyMinute: 0, askedNotify: false, askedSleep: false, palette: "maroon" };

export async function loadSettings(): Promise<Settings> {
  try {
    const s = await AsyncStorage.getItem(KEY);
    if (!s) return DEFAULTS;
    const stored = { ...DEFAULTS, ...JSON.parse(s) };
    return isPalette(stored.palette) ? stored : { ...stored, palette: DEFAULTS.palette };
  } catch {
    return DEFAULTS;
  }
}

export async function saveSettings(s: Settings): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}
