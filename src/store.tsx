import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { Settings, saveSettings } from "./lib/storage";
import { computeOutlive, Outlive, personById } from "./lib/people";
import { askPermission, getPermission, reschedule } from "./lib/notifications";
import { updateWidget } from "./lib/widget";
import { Civil, today } from "./lib/dates";
import { PaletteKey } from "./theme";

type Store = {
  settings: Settings;
  outlives: Outlive[];
  remindersOn: boolean;
  remindersOff: boolean; // not the opposite of remindersOn: both are false until the phone has said
  canAskPermission: boolean;
  setDob: (dob: Civil) => void;
  setPicks: (picks: Set<string>) => void;
  setTime: (hour: number, minute: number) => void;
  setPalette: (palette: PaletteKey) => void;
  setAskedNotify: () => void;
  setAskedSleep: () => void;
  requestPermission: () => Promise<boolean>;
};

const Ctx = createContext<Store | null>(null);

export function useApp(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useApp must be used inside AppProvider");
  return s;
}

export function AppProvider({ initial, children }: { initial: Settings; children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(initial);
  const [permission, setPermission] = useState<{ granted: boolean; canAsk: boolean } | null>(null);
  const [ref, setRef] = useState<Civil>(today());

  // Recompute "today" when the app comes back to the foreground, so a milestone that passed overnight shows as passed.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => st === "active" && setRef(today()));
    return () => sub.remove();
  }, []);

  const outlives = useMemo<Outlive[]>(() => {
    if (!settings.dob) return [];
    return settings.picks
      .map(personById)
      .filter((p): p is NonNullable<typeof p> => !!p)
      .map((p) => computeOutlive(p, settings.dob!, ref));
  }, [settings.dob, settings.picks, ref]);

  // Each change is applied to the newest settings, not the ones on screen, so two in the same tap both stick.
  const latest = useRef(initial);
  const change = useCallback((patch: Partial<Settings>) => {
    latest.current = { ...latest.current, ...patch };
    setSettings(latest.current);
    saveSettings(latest.current).catch(() => {});
  }, []);

  // Re-plan notifications whenever the inputs change. This only checks permission; asking happens from Home or Settings.
  useEffect(() => {
    if (!settings.dob) return;
    let cancelled = false;
    (async () => {
      const p = await getPermission();
      if (cancelled) return;
      setPermission(p);
      if (p.granted) await reschedule(outlives, settings.notifyHour, settings.notifyMinute);
    })();
    return () => { cancelled = true; };
  }, [outlives, settings.notifyHour, settings.notifyMinute, permission?.granted]);

  useEffect(() => { updateWidget(outlives, settings.palette); }, [outlives, settings.palette]);

  const store = useMemo<Store>(() => ({
    settings,
    outlives,
    remindersOn: permission?.granted === true,
    remindersOff: permission?.granted === false,
    canAskPermission: permission?.canAsk === true,
    setDob: (dob) => change({ dob }),
    setPicks: (picks) => change({ picks: [...picks] }),
    setTime: (notifyHour, notifyMinute) => change({ notifyHour, notifyMinute }),
    setPalette: (palette) => change({ palette }),
    setAskedNotify: () => change({ askedNotify: true }),
    setAskedSleep: () => change({ askedSleep: true }),
    requestPermission: async () => {
      const granted = await askPermission();
      setPermission({ granted, canAsk: false });
      // A new phone restored from a backup remembers being asked, but its own settings are fresh.
      if (granted) change({ askedSleep: false });
      return granted;
    },
  }), [settings, outlives, permission, change]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
