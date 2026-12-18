"use client";

import { RefreshCwIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { AccountDetail } from "@/components/features/admin/AccountDetail";
import { ErrorList } from "@/components/features/admin/ErrorList";
import {
  shortDate,
  STATUS_HELP,
  STATUS_LABEL,
  UNIT_LABEL,
  UNIT_RANGE,
  userLabel,
} from "@/components/features/admin/format";
import { STATUS_STYLE } from "@/components/features/admin/StatusBadge";
import { ChartLegend, UsageChart } from "@/components/features/admin/UsageChart";
import { UsageTable } from "@/components/features/admin/UsageTable";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { getErrorCounts, getUsageSeries, getUsageSummary } from "@/lib/api/admin";
import { ApiError } from "@/lib/api-client";
import { adminToken } from "@/lib/token";
import { cn } from "@/lib/utils";
import {
  USAGE_STATUSES,
  type ErrorCount,
  type PeriodSummary,
  type UsageSeriesPoint,
  type UsageStatus,
  type UsageSummary,
  type UsageUnit,
} from "@/types/admin";

const UNITS: UsageUnit[] = ["day", "week", "month"];

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "불러오지 못했습니다.";
}

const num = (value: number) => value.toLocaleString("ko-KR");

function StatTile({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums md:text-3xl">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </div>
  );
}

function PeriodTile({ label, period, since }: { label: string; period: PeriodSummary; since?: string }) {
  return (
    <StatTile
      label={label}
      value={`${num(period.openUsers)}명 사용`}
      detail={`${since ? `${since}부터 · ` : ""}열기 ${num(period.opens)}회 · 저장 ${num(period.deliveries)}건(${period.activeUsers}명)`}
    />
  );
}

/**
 * Usage per device / phone number, for the "admin" login: app opens (from the
 * events the app sends) next to deliveries saved, in Korean time.
 */
export function AdminDashboard() {
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [series, setSeries] = useState<UsageSeriesPoint[] | null>(null);
  const [errors, setErrors] = useState<ErrorCount[] | null>(null);
  const [unit, setUnit] = useState<UsageUnit>("day");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] = useState<UsageStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getUsageSummary(controller.signal)
      .then(setSummary)
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(reason));
      });
    return () => controller.abort();
  }, [refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getUsageSeries(unit, selectedId, controller.signal),
      getErrorCounts(unit, selectedId, controller.signal),
    ])
      .then(([points, counts]) => {
        setSeries(points);
        setErrors(counts);
      })
      .catch((reason: unknown) => {
        if (!controller.signal.aborted) setError(errorMessage(reason));
      });
    return () => controller.abort();
  }, [unit, selectedId, refreshKey]);

  const refresh = useCallback(() => {
    setError(null);
    setRefreshKey((key) => key + 1);
  }, []);

  const selected = summary?.accounts.find((account) => account.id === selectedId) ?? null;
  const scope = selected ? userLabel(selected) : "전체";

  return (
    <main className="min-h-dvh bg-brand-page">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-6">
        <header className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-slate-900">말로일정 사용 현황</h1>
            {summary ? (
              <p className="text-xs text-slate-500">
                {summary.trackingSince
                  ? `앱 열기·녹음·오류 기록은 ${summary.trackingSince}부터 집계됩니다. 그 전은 저장 건수만 있습니다.`
                  : "앱 열기·녹음·오류 기록은 앱 업데이트 이후부터 쌓입니다. 지금은 저장 건수만 있습니다."}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={refresh} className="gap-1.5 text-slate-600">
              <RefreshCwIcon className="size-4" /> 새로고침
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => adminToken.clear()}
              className="text-slate-600"
            >
              로그아웃
            </Button>
          </div>
        </header>

        {error ? (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        {summary ? (
          <>
            <section className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="요약">
              <StatTile
                label="전체 기기"
                value={`${num(summary.users)}대`}
                detail={`전화번호 등록 ${num(summary.withPhone)}대 · 이번 달 새 기기 ${summary.month.newUsers}대`}
              />
              <PeriodTile label="오늘" period={summary.today} />
              <PeriodTile
                label="이번 주"
                period={summary.week}
                since={`${shortDate(summary.periodStarts.week)}(월)`}
              />
              <PeriodTile label="이번 달" period={summary.month} />
            </section>

            <section aria-label="상태별 사용자" className="flex flex-wrap gap-2">
              {USAGE_STATUSES.map((status) => {
                const { icon: Icon, className } = STATUS_STYLE[status];
                const on = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    aria-pressed={on}
                    title={STATUS_HELP[status]}
                    onClick={() => setStatusFilter(on ? null : status)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl px-3 py-2 text-sm ring-1 transition",
                      className,
                      on ? "ring-2 ring-slate-900" : "hover:brightness-95",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    {STATUS_LABEL[status]}
                    <span className="font-bold tabular-nums">{num(summary.statusCounts[status])}</span>
                  </button>
                );
              })}
            </section>
          </>
        ) : !error ? (
          <div className="flex justify-center py-10">
            <Spinner className="size-6 text-brand-violet" />
          </div>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
          <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 md:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">{scope} · 앱 열기와 저장</h2>
                <p className="text-xs text-slate-500">
                  {UNIT_RANGE[unit]}
                  {selected ? (
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      className="ml-2 text-brand-violet underline-offset-2 hover:underline"
                    >
                      전체 보기
                    </button>
                  ) : null}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <ChartLegend />
                <div className="flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="기간 단위">
                  {UNITS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={unit === option}
                      onClick={() => setUnit(option)}
                      className={cn(
                        "rounded-md px-3 py-1.5 text-sm text-slate-600",
                        unit === option && "bg-white font-medium text-slate-900 shadow-sm",
                      )}
                    >
                      {UNIT_LABEL[option]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {series ? (
              <UsageChart points={series} unit={unit} />
            ) : (
              <div className="flex h-[200px] items-center justify-center">
                <Spinner className="size-6 text-brand-violet" />
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 md:p-5">
            <h2 className="font-semibold text-slate-900">{scope} · 막히는 곳</h2>
            <p className="mb-4 text-xs text-slate-500">{UNIT_RANGE[unit]} · 원인별 횟수 · 겪은 사람 수</p>
            {errors ? (
              <ErrorList errors={errors} />
            ) : (
              <div className="flex justify-center py-6">
                <Spinner className="size-6 text-brand-violet" />
              </div>
            )}
          </section>
        </div>

        {selected && summary ? (
          <AccountDetail
            account={selected}
            today={summary.periodStarts.today}
            refreshKey={refreshKey}
            onClose={() => setSelectedId(null)}
          />
        ) : null}

        {summary ? (
          <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 md:p-5">
            <h2 className="font-semibold text-slate-900">
              기기별 사용 현황
              {statusFilter ? (
                <button
                  type="button"
                  onClick={() => setStatusFilter(null)}
                  className="ml-2 text-sm font-normal text-brand-violet underline-offset-2 hover:underline"
                >
                  {STATUS_LABEL[statusFilter]}만 보는 중 · 해제
                </button>
              ) : null}
            </h2>
            <p className="mb-3 text-xs text-slate-500">
              전화번호는 앱에서 한 번 입력받습니다. 입력 전인 기기는 &quot;기기 #번호&quot;로 보입니다. 줄을
              누르면 그 사용자의 그래프와 일별 기록이 보입니다.
            </p>
            <UsageTable
              accounts={summary.accounts}
              selectedId={selectedId}
              onSelect={setSelectedId}
              statusFilter={statusFilter}
            />
          </section>
        ) : null}
      </div>
    </main>
  );
}
