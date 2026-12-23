import { updateWidget as send } from "../../modules/outlasted-native";
import { PALETTES, PaletteKey } from "../theme";
import { Outlive, milestoneDays } from "./people";
import { namesOnDay } from "./words";

// The home screen widget moves on by itself, so it gets every milestone for a good while ahead.
const DAYS = 60;

export function updateWidget(outlives: Outlive[], palette: PaletteKey): void {
  const { bg, text, muted } = PALETTES[palette];
  send({ colours: { bg, text, muted }, days: milestoneDays(outlives, DAYS).map((day) => ({ ...day[0].date, names: namesOnDay(day) })) });
}
