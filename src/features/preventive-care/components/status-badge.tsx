"use client";

import { cn } from "@/lib/utils";
import { STATUS_CONFIG, CATEGORY_CONFIG } from "../utils";
import type { CareStatus, CareCategory } from "@prisma/client";

export function StatusBadge({ status }: { status: CareStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        config.bgColor,
        config.color
      )}
    >
      {config.label}
    </span>
  );
}

export function CategoryBadge({ category }: { category: CareCategory }) {
  const config = CATEGORY_CONFIG[category];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        config.bgColor,
        config.color
      )}
    >
      {config.label}
    </span>
  );
}
