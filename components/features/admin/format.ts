import { formatPhone, maskPhone } from "@/lib/phone";
import type { ErrorCount, UsageStatus, UsageUnit, UserUsage } from "@/types/admin";

/** Phone number when entered (masked unless `full`), else the name, else the device id. */
export function userLabel(
  user: Pick<UserUsage, "id" | "fullName" | "phone">,
  full = false,
): string {
  if (user.phone) return full ? formatPhone(user.phone) : maskPhone(user.phone);
  return user.fullName || `기기 #${user.id}`;
}

/** "2026-10-09" → "10/9". */
export function shortDate(date: string): string {
  const [, month, day] = date.split("-").map(Number);
  return `${month}/${day}`;
}

/** Axis / tooltip label for a period start (yyyy-mm-dd). */
export function periodLabel(period: string, unit: UsageUnit, long = false): string {
  const [year, month] = period.split("-").map(Number);
  if (unit === "month") return long ? `${year}년 ${month}월` : `${month}월`;
  if (unit === "week") return long ? `${shortDate(period)} 주` : shortDate(period);
  return shortDate(period);
}

export const UNIT_LABEL: Record<UsageUnit, string> = {
  day: "일간",
  week: "주간",
  month: "월간",
};

export const UNIT_RANGE: Record<UsageUnit, string> = {
  day: "최근 30일",
  week: "최근 12주",
  month: "최근 12개월",
};

export const STATUS_LABEL: Record<UsageStatus, string> = {
  struggling: "어려움",
  active: "사용 중",
  opens_only: "열기만 함",
  dormant: "휴면",
  never_used: "사용 안 함",
};

export const STATUS_HELP: Record<UsageStatus, string> = {
  struggling: "이번 달 녹음을 3번 이상 시도했는데 저장이 없거나, 음성 인식 오류가 절반 이상",
  active: "최근 7일 안에 저장함",
  opens_only: "최근 7일 안에 앱을 열었지만 저장하지 않음",
  dormant: "예전에 썼지만 최근 7일 동안 쓰지 않음",
  never_used: "저장한 적도, 앱을 연 기록도 없음",
};

const SPEECH_ERROR_LABEL: Record<string, string> = {
  "not-allowed": "마이크 권한 거부",
  "service-not-allowed": "음성 인식 서비스 권한 없음",
  "audio-capture": "마이크를 찾을 수 없음",
  network: "음성 인식 서버 연결 실패",
  "start-failed": "녹음 시작 실패",
  "language-not-supported": "한국어 인식 미지원",
  unsupported: "음성 인식을 지원하지 않는 기기",
};

/** What an error row means, in words the logistics team can act on. */
export function errorLabel({ type, detail }: Pick<ErrorCount, "type" | "detail">): string {
  if (type === "record_complete") return "빈 녹음 (아무 말도 인식되지 않음)";
  if (type === "save_fail") return `저장 실패${detail ? ` (${detail})` : ""}`;
  const handsFree = detail.startsWith("handsfree:");
  const code = handsFree ? detail.slice("handsfree:".length) : detail;
  const label = SPEECH_ERROR_LABEL[code] ?? `음성 인식 오류 (${code || "알 수 없음"})`;
  return handsFree ? `${label} · 핸즈프리` : label;
}

export const EVENT_LABEL: Record<string, string> = {
  app_open: "앱 열기",
  record_start: "녹음 시작",
  record_complete: "녹음 끝",
  speech_error: "음성 인식 오류",
  save_success: "저장",
  save_fail: "저장 실패",
  handsfree_on: "핸즈프리 켬",
};

export const PLATFORM_LABEL: Record<string, string> = {
  android: "Android",
  ios: "iPhone",
  web: "웹",
};
