import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";

import { apiRequest } from "@/lib/api-client";
import { isNativeApp } from "@/lib/native/platform";
import { getToken } from "@/lib/token";

/**
 * Usage events for the dashboard (/dash): when the app is opened, recording
 * is tried, speech recognition fails, and deliveries are saved. They are sent
 * in small batches; a failed send is dropped so it never gets in the way.
 */
export type AppEventType =
  | "app_open"
  | "record_start"
  | "record_complete"
  | "speech_error"
  | "save_success"
  | "save_fail"
  | "handsfree_on";

interface QueuedEvent {
  type: AppEventType;
  detail?: string;
  at: string;
}

/** Wait this long after an event so several go in one request. */
const FLUSH_DELAY_MS = 5000;
/** The server accepts at most 50 per request; keep memory bounded too. */
const MAX_BATCH = 50;
const MAX_QUEUE = 200;

let queue: QueuedEvent[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let appVersion: Promise<string> | null = null;
let listening = false;

function platform(): "android" | "ios" | "web" {
  const name = Capacitor.getPlatform();
  return name === "android" || name === "ios" ? name : "web";
}

function getAppVersion(): Promise<string> {
  appVersion ??= isNativeApp()
    ? App.getInfo()
        .then((info) => info.version.slice(0, 20))
        .catch(() => "unknown")
    : Promise.resolve("web");
  return appVersion;
}

async function flush(keepalive = false): Promise<void> {
  if (timer !== null) clearTimeout(timer);
  timer = null;
  // Without a token (still signing in) keep the events for the next try.
  if (queue.length === 0 || !getToken()) return;
  const version = await getAppVersion();
  while (queue.length > 0) {
    const events = queue.splice(0, MAX_BATCH);
    try {
      await apiRequest<void>("/events", {
        method: "POST",
        body: { events, appVersion: version, platform: platform() },
        keepalive,
      });
    } catch {
      // Dropped: usage numbers are not worth retrying or bothering anyone.
    }
  }
}

function listenForHide(): void {
  if (listening || typeof document === "undefined") return;
  listening = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flush(true);
  });
}

/** Records an event; it is sent a few seconds later or when the app is hidden. */
export function track(type: AppEventType, detail?: string): void {
  if (typeof window === "undefined") return;
  listenForHide();
  queue.push({ type, detail: detail?.slice(0, 200), at: new Date().toISOString() });
  if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
  timer ??= setTimeout(() => void flush(), FLUSH_DELAY_MS);
}

/** Opening the app again within this time counts as the same visit. */
const OPEN_GAP_MS = 30 * 60 * 1000;
const LAST_OPEN_KEY = "voice-delivery.lastOpenTrackedAt";

/** Records "app_open", at most once per 30 minutes. */
export function trackAppOpen(): void {
  if (typeof window === "undefined") return;
  const now = Date.now();
  try {
    const last = Number(window.localStorage.getItem(LAST_OPEN_KEY));
    if (last && now - last < OPEN_GAP_MS) return;
    window.localStorage.setItem(LAST_OPEN_KEY, String(now));
  } catch {
    // Storage blocked: count it anyway.
  }
  track("app_open");
}
