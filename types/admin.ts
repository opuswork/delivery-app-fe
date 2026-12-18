/** Mirrors be/src/admin/dto/usage.dto.ts. Usage = deliveries saved + app events. */
export interface PeriodUsage {
  deliveries: number;
  activeUsers: number;
}

export interface PeriodSummary extends PeriodUsage {
  newUsers: number;
  /** Times the app was opened, and by how many accounts. */
  opens: number;
  openUsers: number;
}

export const USAGE_STATUSES = [
  "struggling",
  "active",
  "opens_only",
  "dormant",
  "never_used",
] as const;
export type UsageStatus = (typeof USAGE_STATUSES)[number];

export interface UserUsage {
  id: number;
  /** Empty for device accounts. */
  fullName: string;
  /** Digits only; null until entered in the app. */
  phone: string | null;
  /** Korean time, "yyyy-mm-dd hh:mm". */
  createdAt: string;
  today: number;
  week: number;
  month: number;
  total: number;
  lastRecordedAt: string | null;
  opensToday: number;
  opensWeek: number;
  opensMonth: number;
  lastOpenedAt: string | null;
  recordStartsMonth: number;
  speechErrorsMonth: number;
  saveFailsMonth: number;
  appVersion: string | null;
  platform: string | null;
  status: UsageStatus;
}

export interface UsageSummary {
  periodStarts: { today: string; week: string; month: string };
  /** First app event received; opens before it are unknown. */
  trackingSince: string | null;
  users: number;
  withPhone: number;
  totalDeliveries: number;
  today: PeriodSummary;
  week: PeriodSummary;
  month: PeriodSummary;
  statusCounts: Record<UsageStatus, number>;
  accounts: UserUsage[];
}

export type UsageUnit = "day" | "week" | "month";

export interface UsageSeriesPoint extends PeriodUsage {
  /** Start of the period, yyyy-mm-dd. */
  period: string;
  opens: number;
  openUsers: number;
}

export interface DailyUsage {
  /** yyyy-mm-dd, Korean time. */
  date: string;
  deliveries: number;
  opens: number;
  speechErrors: number;
}

export interface ErrorCount {
  type: "speech_error" | "save_fail" | "record_complete";
  detail: string;
  count: number;
  users: number;
}

export interface RecentEvent {
  type: string;
  detail: string;
  appVersion: string;
  platform: string;
  /** Korean time, "yyyy-mm-dd hh:mm:ss". */
  at: string;
}
