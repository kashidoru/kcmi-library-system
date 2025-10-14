"use client";

import { useEffect, useRef } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
} from "chart.js";
import { Chart } from "chart.js/auto";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
  Filler
);

interface ChartProps {
  type: "bar" | "line" | "pie" | "doughnut";
  data: any;
  options?: any;
  className?: string;
}

export function ChartComponent({ type, data, options, className }: ChartProps) {
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<Chart | null>(null);

  const defaultOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "nearest" as const, intersect: false },
    layout: { padding: 8 },
    elements: {
      line: {
        tension: 0.35, // smooth curves
        borderWidth: 3,
        borderCapStyle: "round" as const,
        borderJoinStyle: "round" as const,
      },
      point: {
        radius: 3,
        hoverRadius: 6,
        hitRadius: 12,
        borderWidth: 0,
      },
      bar: {
        borderRadius: 10,
        borderSkipped: false,
      },
    },
    plugins: {
      legend: {
        labels: {
          boxWidth: 12,
          boxHeight: 12,
          usePointStyle: true,
          color: "#0f172a", // slate-900
          font: { size: 13 },
        },
      },
      tooltip: {
        backgroundColor: "rgba(15, 23, 42, 0.9)",
        titleColor: "#fff",
        bodyColor: "#e2e8f0",
        borderColor: "rgba(255,255,255,0.08)",
        borderWidth: 1,
        padding: 10,
        displayColors: true,
        usePointStyle: true,
      },
      title: { display: false },
    },
    scales: {
      x: {
        grid: {
          display: true,
          drawBorder: false,
          color: "rgba(148, 163, 184, 0.2)",
        },
        ticks: { color: "#334155", font: { size: 12 } },
      },
      y: {
        grid: {
          display: true,
          drawBorder: false,
          color: (ctx: any) =>
            ctx.index % 2 === 0
              ? "rgba(148, 163, 184, 0.18)"
              : "rgba(148, 163, 184, 0.08)",
        },
        ticks: { color: "#334155", font: { size: 12 } },
        beginAtZero: true,
      },
    },
  } as const;

  const toGradientFill = (
    ctx: CanvasRenderingContext2D,
    area: { top: number; bottom: number },
    color: string
  ) => {
    // Expect color like rgba(r, g, b, a) or rgb(r, g, b)
    const match = color.match(
      /rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\)/i
    );
    if (!match) return color;
    const r = match[1];
    const g = match[2];
    const b = match[3];
    const grad = ctx.createLinearGradient(0, area.top, 0, area.bottom);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.25)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.02)`);
    return grad;
  };

  useEffect(() => {
    if (chartRef.current) {
      // Destroy existing chart if it exists
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }

      // Create new chart
      const extraPlugins: any[] = [
        {
          id: "softFillGradient",
          beforeDatasetsDraw(chart) {
            if (type !== "line") return;
            const { ctx, chartArea } = chart as any;
            if (!chartArea) return;
            chart.data.datasets?.forEach((ds: any) => {
              if (ds.fill && typeof ds.backgroundColor === "string") {
                ds.backgroundColor = toGradientFill(
                  ctx,
                  chartArea,
                  ds.backgroundColor
                );
              }
            });
          },
        },
      ];

      if (options?.plugins?.neonGlow === true) {
        extraPlugins.push({
          id: "neonGlow",
          afterDatasetsDraw(chart) {
            if (type !== "line") return;
            const { ctx } = chart as any;
            chart.data.datasets?.forEach((ds: any, i: number) => {
              const meta = (chart as any).getDatasetMeta(i);
              if (!meta || meta.type !== "line") return;
              ctx.save();
              ctx.shadowColor = ds.borderColor || "rgba(15,23,42,0.35)";
              ctx.shadowBlur = 10;
              ctx.lineWidth = (ds.borderWidth || 3) + 1;
              ctx.strokeStyle = ds.borderColor || "#0f172a";
              meta.dataset && meta.dataset.draw && meta.dataset.draw(ctx);
              ctx.restore();
            });
          },
        });
      }

      chartInstance.current = new Chart(chartRef.current, {
        type,
        data,
        options: {
          ...defaultOptions,
          ...(options || {}),
        },
        plugins: extraPlugins,
      });
    }

    // Cleanup function
    return () => {
      if (chartInstance.current) {
        chartInstance.current.destroy();
      }
    };
  }, [type, data, options]);

  return (
    <div className={className}>
      <canvas ref={chartRef} />
    </div>
  );
}

// Export as Chart for backward compatibility
export { ChartComponent as Chart };
