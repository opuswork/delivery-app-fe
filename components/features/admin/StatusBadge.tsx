import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  EyeIcon,
  MoonIcon,
  type LucideIcon,
} from "lucide-react";

import { STATUS_HELP, STATUS_LABEL } from "@/components/features/admin/format";
import { cn } from "@/lib/utils";
import type { UsageStatus } from "@/types/admin";

/** Status colours are reserved for state and always come with an icon and a label. */
export const STATUS_STYLE: Record<UsageStatus, { icon: LucideIcon; className: string }> = {
  struggling: { icon: CircleAlertIcon, className: "bg-[#dc3c3d]/10 text-[#b02a2b] ring-[#dc3c3d]/30" },
  active: { icon: CircleCheckIcon, className: "bg-[#0aac23]/10 text-[#006c10] ring-[#0aac23]/30" },
  opens_only: { icon: EyeIcon, className: "bg-[#fbb315]/15 text-[#7a5200] ring-[#fbb315]/50" },
  dormant: { icon: MoonIcon, className: "bg-slate-100 text-slate-600 ring-slate-200" },
  never_used: { icon: CircleDashedIcon, className: "bg-slate-50 text-slate-500 ring-slate-200" },
};

export function StatusBadge({ status, className }: { status: UsageStatus; className?: string }) {
  const { icon: Icon, className: style } = STATUS_STYLE[status];
  return (
    <span
      title={STATUS_HELP[status]}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1",
        style,
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}
