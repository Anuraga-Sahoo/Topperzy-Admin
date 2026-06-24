"use client";

import { useState } from "react";

export default function Chart({ type = "line", data = [], labels = [], title = "" }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  if (!data || data.length === 0) {
    return (
      <div style={{ display: "flex", height: "200px", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
        No data available
      </div>
    );
  }

  // Chart dimensions
  const width = 500;
  const height = 220;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Find min/max values for scaling
  const maxValue = Math.max(...data, 10);
  const minValue = 0; // baseline at zero

  // Scaling helpers
  const getX = (index) => {
    if (data.length <= 1) return paddingLeft + chartWidth / 2;
    return paddingLeft + (index / (data.length - 1)) * chartWidth;
  };

  const getY = (value) => {
    const scale = (value - minValue) / (maxValue - minValue);
    return paddingTop + chartHeight - scale * chartHeight;
  };

  // Generate SVG Path for Line Chart
  const getLinePath = () => {
    let path = "";
    data.forEach((val, idx) => {
      const x = getX(idx);
      const y = getY(val);
      if (idx === 0) {
        path += `M ${x} ${y}`;
      } else {
        // Curve lines
        const prevX = getX(idx - 1);
        const prevY = getY(data[idx - 1]);
        const cpX1 = prevX + (x - prevX) / 2;
        const cpY1 = prevY;
        const cpX2 = prevX + (x - prevX) / 2;
        const cpY2 = y;
        path += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${x} ${y}`;
      }
    });
    return path;
  };

  // Generate SVG Area Path for Line Chart (gradient fill underneath)
  const getAreaPath = () => {
    if (data.length === 0) return "";
    const firstX = getX(0);
    const lastX = getX(data.length - 1);
    const yBottom = paddingTop + chartHeight;
    const linePath = getLinePath();
    return `${linePath} L ${lastX} ${yBottom} L ${firstX} ${yBottom} Z`;
  };

  const handleMouseMove = (e, index, value) => {
    const rect = e.currentTarget.getBoundingClientRect();
    // Position tooltip relative to container
    setTooltipPos({
      x: e.clientX - rect.left + 10,
      y: e.clientY - rect.top - 40,
    });
    setHoveredIndex(index);
  };

  const handleMouseLeave = () => {
    setHoveredIndex(null);
  };

  // Grid Lines
  const gridLinesCount = 4;
  const gridLines = Array.from({ length: gridLinesCount }, (_, i) => {
    const val = minValue + (i / (gridLinesCount - 1)) * (maxValue - minValue);
    return {
      value: Math.round(val),
      y: getY(val),
    };
  });

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {title && <h3 className="card-title" style={{ marginBottom: "16px" }}>{title}</h3>}

      <div style={{ width: "100%", overflowX: "auto" }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height="100%"
          style={{ overflow: "visible" }}
        >
          <defs>
            {/* Gradient for Line Area */}
            <linearGradient id="chartAreaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.3" />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0" />
            </linearGradient>
            {/* Gradient for Bar Charts */}
            <linearGradient id="chartBarGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" />
              <stop offset="100%" stopColor="var(--danger)" />
            </linearGradient>
            {/* Drop Shadow for Line */}
            <filter id="shadow" x="-5%" y="-5%" width="110%" height="110%">
              <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="var(--primary)" floodOpacity="0.25" />
            </filter>
          </defs>

          {/* Grid lines & Y Axis Labels */}
          {gridLines.map((line, idx) => (
            <g key={idx}>
              <line
                x1={paddingLeft}
                y1={line.y}
                x2={width - paddingRight}
                y2={line.y}
                stroke="var(--border-color)"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <text
                x={paddingLeft - 8}
                y={line.y + 4}
                textAnchor="end"
                fill="var(--text-muted)"
                fontSize="10"
                fontFamily="var(--font-sans)"
              >
                {line.value}
              </text>
            </g>
          ))}

          {/* X Axis Labels */}
          {labels.map((label, idx) => (
            <text
              key={idx}
              x={getX(idx)}
              y={height - paddingBottom + 16}
              textAnchor="middle"
              fill="var(--text-muted)"
              fontSize="10"
              fontFamily="var(--font-sans)"
            >
              {label}
            </text>
          ))}

          {/* Draw charts */}
          {type === "line" ? (
            <>
              {/* Area path */}
              <path
                d={getAreaPath()}
                fill="url(#chartAreaGradient)"
              />
              {/* Line path */}
              <path
                d={getLinePath()}
                fill="none"
                stroke="var(--primary)"
                strokeWidth="3"
                filter="url(#shadow)"
                style={{
                  strokeDasharray: "1000",
                  strokeDashoffset: "0",
                  animation: "drawPath 2s ease-in-out"
                }}
              />
              {/* Interactive Hover Nodes */}
              {data.map((val, idx) => {
                const x = getX(idx);
                const y = getY(val);
                const isHovered = hoveredIndex === idx;

                return (
                  <g key={idx}>
                    {/* Invisible large hover area */}
                    <circle
                      cx={x}
                      cy={y}
                      r="16"
                      fill="transparent"
                      cursor="pointer"
                      onMouseMove={(e) => handleMouseMove(e, idx, val)}
                      onMouseLeave={handleMouseLeave}
                    />
                    {/* Actual Node circle */}
                    <circle
                      cx={x}
                      cy={y}
                      r={isHovered ? 6 : 4}
                      fill="var(--bg-secondary)"
                      stroke={isHovered ? "var(--danger)" : "var(--primary)"}
                      strokeWidth={isHovered ? 3 : 2}
                      pointerEvents="none"
                      style={{ transition: "all 0.15s ease" }}
                    />
                  </g>
                );
              })}
            </>
          ) : (
            // Bar Chart
            data.map((val, idx) => {
              const x = getX(idx);
              const barWidth = Math.min(24, chartWidth / data.length - 12);
              const barHeight = chartHeight - (getY(val) - paddingTop);
              const y = getY(val);
              const isHovered = hoveredIndex === idx;

              return (
                <g key={idx}>
                  <rect
                    x={x - barWidth / 2}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx="4"
                    fill={isHovered ? "var(--primary)" : "url(#chartBarGradient)"}
                    cursor="pointer"
                    onMouseMove={(e) => handleMouseMove(e, idx, val)}
                    onMouseLeave={handleMouseLeave}
                    style={{ transition: "fill 0.2s ease" }}
                  />
                </g>
              );
            })
          )}
        </svg>
      </div>

      {/* Tooltip Overlay */}
      {hoveredIndex !== null && (
        <div
          style={{
            position: "absolute",
            left: `${tooltipPos.x}px`,
            top: `${tooltipPos.y}px`,
            backgroundColor: "var(--text-primary)",
            color: "var(--bg-secondary)",
            padding: "6px 12px",
            borderRadius: "var(--border-radius-sm)",
            fontSize: "0.75rem",
            fontWeight: "600",
            pointerEvents: "none",
            boxShadow: "var(--shadow-md)",
            zIndex: 100,
            animation: "fadeIn 0.1s ease",
            whiteSpace: "nowrap",
          }}
        >
          {labels[hoveredIndex]}: {data[hoveredIndex]}
        </div>
      )}
    </div>
  );
}
