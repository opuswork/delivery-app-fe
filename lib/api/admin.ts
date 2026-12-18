import { apiRequest } from "@/lib/api-client";
import type {
  DailyUsage,
  ErrorCount,
  RecentEvent,
  UsageSeriesPoint,
  UsageSummary,
  UsageUnit,
} from "@/types/admin";

export function getUsageSummary(signal?: AbortSignal): Promise<UsageSummary> {
  return apiRequest<UsageSummary>("/admin/usage", { auth: "admin", signal });
}

function unitQuery(unit: UsageUnit, userId: number | null): URLSearchParams {
  const params = new URLSearchParams({ unit });
  if (userId !== null) params.set("userId", String(userId));
  return params;
}

export function getUsageSeries(
  unit: UsageUnit,
  userId: number | null,
  signal?: AbortSignal,
): Promise<UsageSeriesPoint[]> {
  return apiRequest<UsageSeriesPoint[]>(`/admin/usage/series?${unitQuery(unit, userId)}`, {
    auth: "admin",
    signal,
  });
}

export function getErrorCounts(
  unit: UsageUnit,
  userId: number | null,
  signal?: AbortSignal,
): Promise<ErrorCount[]> {
  return apiRequest<ErrorCount[]>(`/admin/usage/errors?${unitQuery(unit, userId)}`, {
    auth: "admin",
    signal,
  });
}

export function getDailyUsage(userId: number, signal?: AbortSignal): Promise<DailyUsage[]> {
  return apiRequest<DailyUsage[]>(`/admin/usage/daily?userId=${userId}`, {
    auth: "admin",
    signal,
  });
}

export function getRecentEvents(userId: number, signal?: AbortSignal): Promise<RecentEvent[]> {
  return apiRequest<RecentEvent[]>(`/admin/usage/events?userId=${userId}`, {
    auth: "admin",
    signal,
  });
}
