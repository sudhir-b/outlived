import { requireOptionalNativeModule } from "expo";

// The few things the app needs from the phone that no library covers. Each does nothing where it isn't supported.
type Native = {
  updateWidget(json: string): void;
  openNeverSleepingApps?(): boolean;
  setLightNavigationBar?(light: boolean): void;
};
const native = requireOptionalNativeModule<Native>("OutlastedNative");

export type WidgetData = {
  colours: { bg: string; text: string; muted: string };
  days: { y: number; m: number; d: number; names: string }[];
};

/** Hands the home screen widget the coming milestones. It keeps them and counts down without the app. */
export const updateWidget = (data: WidgetData): void => native?.updateWidget(JSON.stringify(data));

/** Samsung only: opens the Never sleeping apps list. False if this phone hasn't got one. */
export const openNeverSleepingApps = (): boolean => native?.openNeverSleepingApps?.() ?? false;

/** Android only: dark buttons on the phone's navigation bar, for a light ground. */
export const setLightNavigationBar = (light: boolean): void => native?.setLightNavigationBar?.(light);
