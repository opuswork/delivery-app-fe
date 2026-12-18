"use client";

import { ArrowDownIcon, DownloadIcon, SearchIcon } from "lucide-react";
import { useMemo, useState } from "react";

import {
  PLATFORM_LABEL,
  STATUS_LABEL,
  userLabel,
} from "@/components/features/admin/format";
import { StatusBadge } from "@/components/features/admin/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPhone } from "@/lib/phone";
import { cn } from "@/lib/utils";
import type { UsageStatus, UserUsage } from "@/types/admin";

/** Rows shown at first and added by "더 보기"; there can be hundreds of accounts. */
const PAGE_SIZE = 50;

const SUMMED = [
  "today",
  "week",
  "month",
  "total",
  "opensToday",
  "opensWeek",
  "opensMonth",
  "recordStartsMonth",
  "speechErrorsMonth",
  "saveFailsMonth",
] as const;

type SortKey =
  | (typeof SUMMED)[number]
  | "createdAt"
  | "lastRecordedAt"
  | "lastOpenedAt";

interface Column {
  key: SortKey;
  label: string;
  numeric: boolean;
}

const COLUMNS: Column[] = [
  { key: "opensToday", label: "오늘 열기", numeric: true },
  { key: "today", label: "오늘 저장", numeric: true },
  { key: "opensWeek", label: "주 열기", numeric: true },
  { key: "week", label: "주 저장", numeric: true },
  { key: "opensMonth", label: "월 열기", numeric: true },
  { key: "month", label: "월 저장", numeric: true },
  { key: "speechErrorsMonth", label: "월 오류", numeric: true },
  { key: "total", label: "전체 저장", numeric: true },
  { key: "lastOpenedAt", label: "마지막 열기", numeric: false },
  { key: "lastRecordedAt", label: "마지막 저장", numeric: false },
  { key: "createdAt", label: "처음 사용", numeric: false },
];

/** A table row: one account, or every account with the same phone number. */
interface Row extends UserUsage {
  key: string;
  devices: number;
}

const maxOf = (values: (string | null)[]): string | null =>
  values.reduce<string | null>((max, value) => (value && (!max || value > max) ? value : max), null);

const lastSeen = (account: UserUsage): string =>
  maxOf([account.lastOpenedAt, account.lastRecordedAt]) ?? account.createdAt;

/** One person with several devices (or a reinstall): add up, keep the latest device's state. */
function mergeByPhone(accounts: UserUsage[]): Row[] {
  const groups = new Map<string, UserUsage[]>();
  for (const account of accounts) {
    const key = account.phone ? `phone:${account.phone}` : `id:${account.id}`;
    groups.set(key, [...(groups.get(key) ?? []), account]);
  }
  return [...groups.entries()].map(([key, members]) => {
    const latest = members.reduce((a, b) => (lastSeen(b) > lastSeen(a) ? b : a));
    const row: Row = { ...latest, key, devices: members.length };
    for (const field of SUMMED) row[field] = members.reduce((sum, m) => sum + m[field], 0);
    row.lastOpenedAt = maxOf(members.map((m) => m.lastOpenedAt));
    row.lastRecordedAt = maxOf(members.map((m) => m.lastRecordedAt));
    row.createdAt = members.reduce((min, m) => (m.createdAt < min ? m.createdAt : min), latest.createdAt);
    return row;
  });
}

function csvCell(value: string | number | null): string {
  const text = value === null ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(rows: Row[]) {
  const header = ["기기ID", "전화번호", "이름", "상태", "기기 수", ...COLUMNS.map((c) => c.label), "앱", "버전"];
  const lines = rows.map((row) =>
    [
      row.id,
      row.phone ? formatPhone(row.phone) : "",
      row.fullName,
      STATUS_LABEL[row.status],
      row.devices,
      ...COLUMNS.map((column) => row[column.key]),
      row.platform ? (PLATFORM_LABEL[row.platform] ?? row.platform) : "",
      row.appVersion,
    ]
      .map(csvCell)
      .join(","),
  );
  // BOM so Excel reads the Korean text as UTF-8.
  const blob = new Blob([`﻿${[header.join(","), ...lines].join("\n")}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `말로일정-사용현황-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

interface UsageTableProps {
  accounts: UserUsage[];
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  statusFilter: UsageStatus | null;
}

/** Every account's opens and saves per period; clicking a row opens its details. */
export function UsageTable({ accounts, selectedId, onSelect, statusFilter }: UsageTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("opensMonth");
  const [shownCount, setShownCount] = useState(PAGE_SIZE);
  const [query, setQuery] = useState("");
  const [byPhone, setByPhone] = useState(true);
  const [showPhones, setShowPhones] = useState(false);

  const rows = useMemo(() => {
    const base: Row[] = byPhone
      ? mergeByPhone(accounts)
      : accounts.map((account) => ({ ...account, key: `id:${account.id}`, devices: 1 }));
    const digits = query.replace(/\D/g, "");
    const text = query.trim();
    return base
      .filter((row) => !statusFilter || row.status === statusFilter)
      .filter((row) => {
        if (!text) return true;
        if (digits && row.phone?.includes(digits)) return true;
        if (digits && String(row.id) === digits) return true;
        return row.fullName.includes(text);
      })
      .sort((a, b) => {
        const x = a[sortKey] ?? "";
        const y = b[sortKey] ?? "";
        // Highest / most recent first; ties keep the newest account on top.
        if (x !== y) return x < y ? 1 : -1;
        return b.id - a.id;
      });
  }, [accounts, byPhone, query, sortKey, statusFilter]);

  if (accounts.length === 0) {
    return <p className="py-10 text-center text-slate-500">아직 사용자가 없습니다.</p>;
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="relative min-w-48 flex-1 md:max-w-xs">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setShownCount(PAGE_SIZE);
            }}
            placeholder="전화번호 뒷자리, 이름, 기기 번호"
            aria-label="사용자 검색"
            className="h-9 pl-8"
          />
        </label>
        <label className="flex items-center gap-1.5 text-sm text-slate-600">
          <input type="checkbox" checked={byPhone} onChange={(e) => setByPhone(e.target.checked)} />
          전화번호로 묶기
        </label>
        <label className="flex items-center gap-1.5 text-sm text-slate-600">
          <input type="checkbox" checked={showPhones} onChange={(e) => setShowPhones(e.target.checked)} />
          전화번호 전체 보기
        </label>
        <Button variant="outline" size="sm" onClick={() => downloadCsv(rows)} className="ml-auto gap-1.5">
          <DownloadIcon className="size-4" /> CSV
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="py-10 text-center text-slate-500">조건에 맞는 사용자가 없습니다.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 text-left font-medium">사용자</th>
                <th className="px-3 py-2 text-left font-medium">상태</th>
                {COLUMNS.map((column) => (
                  <th
                    key={column.key}
                    aria-sort={sortKey === column.key ? "descending" : "none"}
                    className={cn("px-2 py-2 font-medium", column.numeric ? "text-right" : "text-left")}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSortKey(column.key);
                        setShownCount(PAGE_SIZE);
                      }}
                      className={cn(
                        "inline-flex items-center gap-1 whitespace-nowrap hover:text-slate-900",
                        sortKey === column.key && "text-slate-900",
                      )}
                    >
                      {column.label}
                      {sortKey === column.key ? <ArrowDownIcon className="size-3.5" /> : null}
                    </button>
                  </th>
                ))}
                <th className="px-2 py-2 text-left font-medium">앱</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, shownCount).map((row) => {
                const selected = row.id === selectedId;
                return (
                  <tr
                    key={row.key}
                    onClick={() => onSelect(selected ? null : row.id)}
                    className={cn(
                      "cursor-pointer border-b border-slate-100 hover:bg-brand-lavender-soft",
                      selected && "bg-brand-violet-mist hover:bg-brand-violet-mist",
                    )}
                  >
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        aria-pressed={selected}
                        className="text-left font-medium whitespace-nowrap text-slate-900 tabular-nums"
                      >
                        {userLabel(row, showPhones)}
                      </button>
                      {row.devices > 1 ? (
                        <span className="ml-1.5 text-xs text-slate-500">기기 {row.devices}대</span>
                      ) : null}
                      {row.phone && row.fullName ? (
                        <span className="ml-1.5 text-xs text-slate-500">{row.fullName}</span>
                      ) : null}
                    </td>
                    <td className="px-3">
                      <StatusBadge status={row.status} />
                    </td>
                    {COLUMNS.map((column) => (
                      <td
                        key={column.key}
                        className={cn(
                          "px-2 tabular-nums",
                          column.numeric ? "text-right" : "whitespace-nowrap text-slate-500",
                          column.key === "speechErrorsMonth" && row.speechErrorsMonth > 0 && "font-medium text-[#b02a2b]",
                          column.numeric && row[column.key] === 0 && "text-slate-300",
                        )}
                      >
                        {column.key === "createdAt" ? row.createdAt.slice(0, 10) : (row[column.key] ?? "—")}
                      </td>
                    ))}
                    <td className="px-2 whitespace-nowrap text-slate-500">
                      {row.platform
                        ? `${PLATFORM_LABEL[row.platform] ?? row.platform} ${row.appVersion ?? ""}`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > shownCount ? (
        <div className="flex justify-center pt-3">
          <Button
            variant="outline"
            onClick={() => setShownCount((count) => count + PAGE_SIZE)}
            className="text-slate-600"
          >
            더 보기 ({(rows.length - shownCount).toLocaleString("ko-KR")}명 남음)
          </Button>
        </div>
      ) : null}
    </div>
  );
}
