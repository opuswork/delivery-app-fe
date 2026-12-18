"use client";

import { XIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { DailyGrid } from "@/components/features/admin/DailyGrid";
import {
  EVENT_LABEL,
  errorLabel,
  PLATFORM_LABEL,
  userLabel,
} from "@/components/features/admin/format";
import { StatusBadge } from "@/components/features/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getDailyUsage, getRecentEvents } from "@/lib/api/admin";
import { cn } from "@/lib/utils";
import type { DailyUsage, RecentEvent, UserUsage } from "@/types/admin";

function eventDetail(event: RecentEvent): string {
  if (event.type === "speech_error" || event.type === "save_fail") {
    return errorLabel({ type: event.type, detail: event.detail });
  }
  if (event.type === "record_complete" && event.detail === "empty") return "아무 말도 인식되지 않음";
  return "";
}

const PROBLEM_EVENTS = new Set(["speech_error", "save_fail"]);

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900 tabular-nums">{value}</dd>
    </div>
  );
}

interface AccountDetailProps {
  account: UserUsage;
  today: string;
  refreshKey: number;
  onClose: () => void;
}

/** One account: facts, the last 8 weeks day by day, and its latest events. */
export function AccountDetail({ account, today, refreshKey, onClose }: AccountDetailProps) {
  const [loaded, setLoaded] = useState<{
    id: number;
    days: DailyUsage[];
    events: RecentEvent[];
  } | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getDailyUsage(account.id, controller.signal),
      getRecentEvents(account.id, controller.signal),
    ])
      .then(([days, events]) => {
        setError(false);
        setLoaded({ id: account.id, days, events });
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [account.id, refreshKey]);

  const data = loaded?.id === account.id ? loaded : null;

  return (
    <section className="rounded-2xl bg-white p-4 ring-2 ring-brand-violet-soft md:p-5" aria-label="선택한 사용자">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-slate-900">{userLabel(account, true)}</h2>
          <StatusBadge status={account.status} />
          {account.phone && account.fullName ? (
            <span className="text-sm text-slate-500">{account.fullName}</span>
          ) : null}
          <span className="text-xs text-slate-400">기기 #{account.id}</span>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} className="gap-1 text-slate-600">
          <XIcon className="size-4" /> 닫기
        </Button>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Fact label="처음 사용" value={account.createdAt} />
        <Fact label="마지막 앱 열기" value={account.lastOpenedAt ?? "기록 없음"} />
        <Fact label="마지막 저장" value={account.lastRecordedAt ?? "없음"} />
        <Fact
          label="앱"
          value={
            account.platform
              ? `${PLATFORM_LABEL[account.platform] ?? account.platform} ${account.appVersion ?? ""}`
              : "알 수 없음"
          }
        />
        <Fact label="이번 달 앱 열기" value={`${account.opensMonth}회`} />
        <Fact label="이번 달 녹음 시도" value={`${account.recordStartsMonth}회`} />
        <Fact label="이번 달 저장" value={`${account.month}건`} />
        <Fact
          label="이번 달 오류"
          value={`음성 ${account.speechErrorsMonth}회 · 저장 실패 ${account.saveFailsMonth}회`}
        />
      </dl>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-700">
          자세한 기록을 불러오지 못했습니다.
        </p>
      ) : !data ? (
        <div className="flex justify-center py-8">
          <Spinner className="size-6 text-brand-violet" />
        </div>
      ) : (
        <div className="mt-5 grid gap-6 lg:grid-cols-[auto_1fr]">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">최근 8주 일별</h3>
            <DailyGrid days={data.days} today={today} />
          </div>
          <div className="min-w-0">
            <h3 className="mb-2 text-sm font-semibold text-slate-900">최근 활동</h3>
            {data.events.length === 0 ? (
              <p className="text-sm text-slate-500">
                받은 활동 기록이 없습니다. (활동 기록은 앱 업데이트 이후부터 쌓입니다)
              </p>
            ) : (
              <ol className="max-h-72 overflow-y-auto text-sm">
                {data.events.map((event, index) => (
                  <li
                    key={`${event.at}-${index}`}
                    className="flex gap-3 border-b border-slate-100 py-1.5 last:border-0"
                  >
                    <span className="shrink-0 text-xs leading-5 text-slate-500 tabular-nums">
                      {event.at.slice(5, 16)}
                    </span>
                    <span
                      className={cn(
                        "shrink-0",
                        PROBLEM_EVENTS.has(event.type) ? "font-medium text-[#b02a2b]" : "text-slate-800",
                      )}
                    >
                      {EVENT_LABEL[event.type] ?? event.type}
                    </span>
                    <span className="min-w-0 truncate text-slate-500">{eventDetail(event)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
