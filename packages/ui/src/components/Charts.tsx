'use client';

import React, { useState } from 'react';

export interface TrendPoint {
  label: string;
  value: number;
  formattedValue?: string;
}

export function AreaTrendChart({
  data,
  height = 200,
  strokeColor = '#8C6B32',
  fillColor = 'rgba(197, 160, 89, 0.18)',
}: {
  data: TrendPoint[];
  height?: number;
  strokeColor?: string;
  fillColor?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!data.length) return null;

  const width = 560;
  const padX = 20;
  const padY = 18;
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  const pts = data.map((d, i) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (i / (data.length - 1)) * (width - padX * 2);
    const y = padY + (1 - d.value / maxVal) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1]!.x} ${height - padY} L ${pts[0]!.x} ${height - padY} Z`;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full overflow-visible">
        {[0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padY + (1 - ratio) * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#E2E8F0"
              strokeDasharray="3 3"
            />
          );
        })}
        <path d={areaPath} fill={fillColor} />
        <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2.5" />
        {pts.map((p, i) => (
          <g
            key={p.label}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === i ? 5.5 : 3.5}
              fill={hoverIdx === i ? '#0F0E0C' : strokeColor}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <text
              x={p.x}
              y={height - 2}
              textAnchor="middle"
              className="fill-slate-400 text-[10px]"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
      {hoverIdx !== null && pts[hoverIdx] && (
        <div className="mt-1 flex items-center justify-between rounded bg-slate-900 px-3 py-1.5 text-xs text-white">
          <span>{pts[hoverIdx]!.label}</span>
          <span className="font-mono font-semibold">
            {pts[hoverIdx]!.formattedValue ?? pts[hoverIdx]!.value}
          </span>
        </div>
      )}
    </div>
  );
}

export function DonutChart({
  segments,
  size = 148,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0) || 1;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg width={size} height={size} viewBox="0 0 140 140" className="shrink-0">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#F1F5F9" strokeWidth="18" />
        {segments.map((seg) => {
          const dash = (seg.value / total) * circumference;
          const el = (
            <circle
              key={seg.label}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth="18"
              strokeDasharray={`${dash} ${circumference - dash}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
            />
          );
          offset += dash;
          return el;
        })}
        <text
          x="70"
          y="74"
          textAnchor="middle"
          className="fill-slate-900 text-sm font-bold"
        >
          {total}
        </text>
      </svg>
      <div className="space-y-2 text-xs">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: seg.color }}
            />
            <span className="text-slate-600">{seg.label}</span>
            <span className="font-semibold text-slate-900">
              {seg.value} ({Math.round((seg.value / total) * 100)}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
