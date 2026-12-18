"use client";

import { useState } from "react";

import { shortDate } from "@/components/features/admin/format";
import { cn } from "@/lib/utils";
import type { DailyUsage } from "@/types/admin";

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"];

/** Saves per day: one hue, light → dark (sequential). */
function saveShade(count: number): string {
  if (count === 0) return "bg-slate-100";
  if (count === 1) return "bg-violet-200";
  if (count <= 3) return "bg-violet-400";
  if (count <= 6) return "bg-violet-600";
  return "bg-violet-800";
}

/**
 * 8 weeks × 7 days for one account. Fill = deliveries saved that day; a dot
 * marks days the app was opened, so "opened but saved nothing" stands out.
 */
export function DailyGrid({ days, today }: { days: DailyUsage[]; today: string }) {
  const [active, setActive] = useState<DailyUsage | null>(null);
  const weeks: DailyUsage[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));

  return (
    <div>
      <div className="flex gap-1">
        <div className="flex flex-col gap-1 pr-1 text-[11px] text-slate-500" aria-hidden>
          {WEEKDAYS.map((day) => (
            <span key={day} className="flex size-6 items-center">
              {day}
            </span>
          ))}
        </div>
        {weeks.map((week) => (
          <ol key={week[0].date} className="flex flex-col gap-1" aria-label={`${shortDate(week[0].date)} 주`}>
            {week.map((day) => {
              const future = day.date > today;
              return (
                <li
                  key={day.date}
                  tabIndex={future ? -1 : 0}
                  aria-label={`${day.date}: 저장 ${day.deliveries}건, 앱 열기 ${day.opens}회, 음성 오류 ${day.speechErrors}회`}
                  onMouseEnter={() => setActive(day)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(day)}
                  onBlur={() => setActive(null)}
                  className={cn(
                    "relative flex size-6 items-center justify-center rounded outline-none focus-visible:ring-2 focus-visible:ring-slate-900",
                    future ? "bg-transparent ring-1 ring-slate-100" : saveShade(day.deliveries),
                    day.date === today && "ring-2 ring-slate-900",
                  )}
                >
                  {day.opens > 0 ? (
                    <span className="size-2 rounded-full bg-brand-blue ring-2 ring-white" aria-hidden />
                  ) : null}
                </li>
              );
            })}
          </ol>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
        <span className="flex items-center gap-1">
          저장 0
          {[0, 1, 2, 5, 7].map((n) => (
            <span key={n} className={cn("size-3 rounded-sm", saveShade(n))} aria-hidden />
          ))}
          7건+
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-brand-blue" aria-hidden /> 앱을 연 날
        </span>
      </div>
      <p className="mt-2 h-4 text-xs text-slate-700 tabular-nums" role="status">
        {active
          ? `${active.date} · 저장 ${active.deliveries}건 · 앱 열기 ${active.opens}회 · 음성 오류 ${active.speechErrors}회`
          : ""}
      </p>
    </div>
  );
}
