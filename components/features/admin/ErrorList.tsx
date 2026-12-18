import { errorLabel } from "@/components/features/admin/format";
import type { ErrorCount } from "@/types/admin";

/** Errors by cause, most frequent first: one measure, so plain bars in one colour. */
export function ErrorList({ errors }: { errors: ErrorCount[] }) {
  if (errors.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-500">기록된 오류가 없습니다.</p>;
  }
  const max = Math.max(...errors.map((error) => error.count));
  return (
    <ul className="flex flex-col gap-3">
      {errors.map((error) => (
        <li key={`${error.type}:${error.detail}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="text-slate-800">{errorLabel(error)}</span>
            <span className="shrink-0 text-slate-600 tabular-nums">
              {error.count.toLocaleString("ko-KR")}회 · {error.users}명
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-100" aria-hidden>
            <div
              className="h-2 rounded-full bg-slate-500"
              style={{ width: `${Math.max((error.count / max) * 100, 2)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
