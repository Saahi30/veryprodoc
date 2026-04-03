"use client";

import { type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { exportSVG, exportPNG, exportCSV } from "@/lib/export-utils";

type Props = {
  chartRef: RefObject<SVGSVGElement | null>;
  filename: string;
  csvData?: Record<string, unknown>[];
  csvColumns?: { key: string; label: string }[];
};

export function ChartExportMenu({ chartRef, filename, csvData, csvColumns }: Props) {
  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="sm"
        className="h-7 text-xs"
        onClick={() => exportSVG(chartRef.current, filename)}
      >
        SVG
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 text-xs"
        onClick={() => exportPNG(chartRef.current, filename)}
      >
        PNG
      </Button>
      {csvData && (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-xs"
          onClick={() => exportCSV(csvData, filename, csvColumns)}
        >
          CSV
        </Button>
      )}
    </div>
  );
}
