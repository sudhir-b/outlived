import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Linking, Platform } from "react-native";
import { Outlive, milestoneDays } from "./people";
import { reminder } from "./words";
import { openNeverSleepingApps } from "../../modules/outlasted-native";
import { toDate } from "./dates";

// Days with a reminder, scheduled ahead; the app tops them up on every open. iOS keeps at most 64 pending
// notifications. Android allows 500 alarms per app, so it can look further ahead for someone tracking everyone.
const LIMIT = Platform.OS === "ios" ? 64 : 150;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/** Where things stand, without prompting. `canAsk` means iOS will still show its one-time prompt. */
export async function getPermission(): Promise<{ granted: boolean; canAsk: boolean }> {
  const p = await Notifications.getPermissionsAsync();
  return { granted: p.granted, canAsk: !p.granted && p.canAskAgain };
}

/** Shows the system prompt if it hasn't been answered yet; otherwise returns the existing answer straight away. */
export async function askPermission(): Promise<boolean> {
  // Android 13+ only shows its prompt once the app has a notification channel.
  await ensureChannel();
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** Opens the system screen with Outlasted's notification switch, falling back to the app's settings page. */
export function openNotificationSettings(): void {
  const fallback = () => { Linking.openSettings(); };
  if (Platform.OS === "ios") {
    // UIApplication.openNotificationSettingsURLString
    Linking.openURL("app-settings:notifications").catch(fallback);
    return;
  }
  const pkg = Constants.expoConfig?.android?.package;
  if (!pkg) return fallback();
  Linking.sendIntent("android.settings.APP_NOTIFICATION_SETTINGS", [{ key: "android.provider.extra.APP_PACKAGE", value: pkg }]).catch(fallback);
}

export const isSamsung = Platform.OS === "android" && Platform.constants.Manufacturer.toLowerCase() === "samsung";

/**
 * Opens the list that decides whether the phone may stop this app. A Samsung puts an app that hasn't been opened for
 * 16 days into "deep sleep", where it can't send notifications, unless it's on the Never sleeping apps list. Other
 * phones do much the same after a few months, with a switch on the app's own settings page.
 */
export function openSleepSettings(): void {
  if (!(isSamsung && openNeverSleepingApps())) Linking.openSettings();
}

const CHANNEL = "milestones";

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  // HIGH shows a banner as well as the shade entry. Android fixes a channel's importance when it's first created.
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: "Milestones", importance: Notifications.AndroidImportance.HIGH });
}

let latest = 0;
let queue: Promise<void> = Promise.resolve();

/**
 * Cancel everything and schedule a reminder for each of the next days with a milestone, one per day.
 * Runs one at a time, as two together would leave duplicate reminders, but a newer run cuts short the one before it:
 * ticking people or rolling the time wheel asks for a run at every step, and only the last one matters.
 */
export function reschedule(outlives: Outlive[], hour: number, minute: number): Promise<void> {
  const run = ++latest;
  queue = queue
    .then(() => replan(outlives, hour, minute, () => run !== latest))
    .catch((e) => console.warn(`Could not plan the reminders: ${String(e)}`));
  return queue;
}

async function replan(outlives: Outlive[], hour: number, minute: number, overtaken: () => boolean): Promise<void> {
  if (overtaken()) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  await ensureChannel();
  const now = Date.now();
  // Someone tracking whole categories gets several people on some days; they share that day's reminder.
  const days = milestoneDays(outlives, LIMIT, (o) => o.daysAway >= 0 && toDate(o.date, hour, minute).getTime() > now);
  const add = (day: Outlive[]) => schedule(day, hour, minute).catch((e) => {
    console.warn(`Could not schedule ${day[0].person.name} for ${toDate(day[0].date, hour, minute).toISOString()}: ${String(e)}`);
  });
  if (Platform.OS === "ios") {
    // All in one go: an iPhone freezes the app moments after you leave it, and whatever hadn't been handed over would
    // wait until it was next opened.
    await Promise.all(days.map(add));
    return;
  }
  for (const day of days) {
    if (overtaken()) return;
    await add(day);
  }
}

async function schedule(day: Outlive[], hour: number, minute: number): Promise<void> {
  const { date } = day[0];
  await Notifications.scheduleNotificationAsync({
      // The ids let a tap open these people's page (see App.tsx).
      content: { ...reminder(day), data: { ids: day.map((o) => o.person.id) }, sound: true },
      // Calendar triggers are iOS-only. Android gets the same moment as a plain date; the app re-plans on every open,
      // so a clock or time zone change is picked up either way.
      trigger: Platform.OS === "ios"
        ? { type: Notifications.SchedulableTriggerInputTypes.CALENDAR, year: date.y, month: date.m, day: date.d, hour, minute, repeats: false }
        : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: toDate(date, hour, minute), channelId: CHANNEL },
  });
}
