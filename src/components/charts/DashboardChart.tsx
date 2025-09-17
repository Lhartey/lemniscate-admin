'use client';

import React, { useState } from 'react';

interface ChartDataPoint {
  date: string;
  value: number;
}

interface DashboardChartProps {
  data: ChartDataPoint[];
  title: string;
  color?: string;
  height?: number;
  gradient?: boolean;
}

export default function DashboardChart({ 
  data, 
  title, 
  color = '#3B82F6',
  height = 280,
  gradient = true
}: DashboardChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 h-full">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }}></div>
        </div>
        <div className="flex items-center justify-center h-48 bg-gray-50 dark:bg-gray-700/50 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
          <div className="text-center">
            <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <p className="text-gray-500 dark:text-gray-400 font-medium">No data available</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Data will appear here once available</p>
          </div>
        </div>
      </div>
    );
  }

  // Calculate max value for scaling with some padding
  const maxValue = Math.max(...data.map(d => d.value));
  const minValue = Math.min(...data.map(d => d.value));
  const range = maxValue - minValue || 1;
  const paddedMax = maxValue + range * 0.1;
  const paddedMin = Math.max(0, minValue - range * 0.1);
  const paddedRange = paddedMax - paddedMin;

  // Chart dimensions
  const chartWidth = 560;
  const chartHeight = 180;
  const padding = { top: 20, right: 20, bottom: 40, left: 50 };

  // Create SVG path for the line
  const createPath = (points: ChartDataPoint[]) => {
    return points
      .map((point, index) => {
        const x = padding.left + (index / (points.length - 1)) * (chartWidth - padding.left - padding.right);
        const y = padding.top + (1 - (point.value - paddedMin) / paddedRange) * (chartHeight - padding.top - padding.bottom);
        return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');
  };

  // Create area path (for fill)
  const createAreaPath = (points: ChartDataPoint[]) => {
    const linePath = points
      .map((point, index) => {
        const x = padding.left + (index / (points.length - 1)) * (chartWidth - padding.left - padding.right);
        const y = padding.top + (1 - (point.value - paddedMin) / paddedRange) * (chartHeight - padding.top - padding.bottom);
        return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
      })
      .join(' ');

    const firstX = padding.left;
    const lastX = padding.left + (chartWidth - padding.left - padding.right);
    const bottomY = chartHeight - padding.bottom;

    return `${linePath} L ${lastX} ${bottomY} L ${firstX} ${bottomY} Z`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: data.length > 30 ? '2-digit' : undefined
    });
  };

  const formatValue = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    }
    return Math.round(value).toString();
  };

  const formatFullValue = (value: number) => {
    return new Intl.NumberFormat().format(Math.round(value));
  };

  // Generate Y-axis labels
  const yAxisLabels = [];
  const labelCount = 5;
  for (let i = 0; i < labelCount; i++) {
    const value = paddedMin + (paddedRange * (labelCount - 1 - i)) / (labelCount - 1);
    yAxisLabels.push(value);
  }

  // Generate X-axis labels (show fewer labels for better readability)
  const xAxisLabels = [];
  const maxLabels = Math.min(data.length, 6);
  const step = Math.max(1, Math.floor(data.length / maxLabels));
  for (let i = 0; i < data.length; i += step) {
    xAxisLabels.push({ index: i, date: data[i].date });
  }
  if (xAxisLabels[xAxisLabels.length - 1]?.index !== data.length - 1) {
    xAxisLabels.push({ index: data.length - 1, date: data[data.length - 1].date });
  }

  const gradientId = `gradient-${title.replace(/\s+/g, '-').toLowerCase()}`;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
          <div className="flex items-center mt-2 space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }}></div>
              <span className="text-sm text-gray-500 dark:text-gray-400">Current Period</span>
            </div>
            {hoveredPoint !== null && (
              <div className="flex items-center space-x-2 text-sm">
                <span className="text-gray-500 dark:text-gray-400">
                  {formatDate(data[hoveredPoint].date)}:
                </span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {formatFullValue(data[hoveredPoint].value)}
                </span>
              </div>
            )}
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-gray-900 dark:text-white">
            {formatFullValue(data[data.length - 1]?.value || 0)}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">Latest</div>
        </div>
      </div>
      
      {/* Chart */}
      <div className="relative" style={{ height: height - 120 }}>
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${chartWidth + 40} ${chartHeight + 20}`}
          className="overflow-visible"
        >
          <defs>
            {/* Gradient definition */}
            {gradient && (
              <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={color} stopOpacity="0.3" />
                <stop offset="50%" stopColor={color} stopOpacity="0.1" />
                <stop offset="100%" stopColor={color} stopOpacity="0.05" />
              </linearGradient>
            )}
            
            {/* Drop shadow filter */}
            <filter id="dropshadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor={color} floodOpacity="0.3"/>
            </filter>
          </defs>

          {/* Grid lines */}
          {yAxisLabels.map((value, index) => {
            const y = padding.top + (index / (yAxisLabels.length - 1)) * (chartHeight - padding.top - padding.bottom);
            return (
              <g key={index}>
                <line
                  x1={padding.left}
                  y1={y}
                  x2={chartWidth - padding.right}
                  y2={y}
                  stroke="currentColor"
                  strokeWidth="1"
                  className="text-gray-200 dark:text-gray-600"
                  opacity="0.5"
                  strokeDasharray="2,2"
                />
              </g>
            );
          })}

          {/* Y-axis labels */}
          {yAxisLabels.map((value, index) => {
            const y = padding.top + (index / (yAxisLabels.length - 1)) * (chartHeight - padding.top - padding.bottom);
            return (
              <text
                key={index}
                x={padding.left - 10}
                y={y + 4}
                textAnchor="end"
                className="text-xs fill-gray-500 dark:fill-gray-400"
              >
                {formatValue(value)}
              </text>
            );
          })}

          {/* X-axis labels */}
          {xAxisLabels.map(({ index, date }) => {
            const x = padding.left + (index / (data.length - 1)) * (chartWidth - padding.left - padding.right);
            return (
              <text
                key={index}
                x={x}
                y={chartHeight - padding.bottom + 15}
                textAnchor="middle"
                className="text-xs fill-gray-500 dark:fill-gray-400"
              >
                {formatDate(date)}
              </text>
            );
          })}

          {/* Area fill */}
          <path
            d={createAreaPath(data)}
            fill={gradient ? `url(#${gradientId})` : color}
            fillOpacity={gradient ? 1 : 0.1}
          />

          {/* Main line */}
          <path
            d={createPath(data)}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#dropshadow)"
            className="transition-all duration-300"
          />

          {/* Data points */}
          {data.map((point, index) => {
            const x = padding.left + (index / (data.length - 1)) * (chartWidth - padding.left - padding.right);
            const y = padding.top + (1 - (point.value - paddedMin) / paddedRange) * (chartHeight - padding.top - padding.bottom);
            const isHovered = hoveredPoint === index;
            
            return (
              <g key={index}>
                {/* Hover area */}
                <rect
                  x={x - 15}
                  y={padding.top}
                  width="30"
                  height={chartHeight - padding.top - padding.bottom}
                  fill="transparent"
                  onMouseEnter={() => setHoveredPoint(index)}
                  onMouseLeave={() => setHoveredPoint(null)}
                  className="cursor-pointer"
                />
                
                {/* Data point */}
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 6 : 4}
                  fill="white"
                  stroke={color}
                  strokeWidth={isHovered ? 3 : 2}
                  className="transition-all duration-200 drop-shadow-sm"
                  style={{
                    filter: isHovered ? `drop-shadow(0 0 8px ${color}40)` : 'none'
                  }}
                />
                
                {/* Hover tooltip */}
                {isHovered && (
                  <g>
                    <rect
                      x={x - 40}
                      y={y - 35}
                      width="80"
                      height="25"
                      fill="rgba(0, 0, 0, 0.8)"
                      rx="4"
                      className="dark:fill-gray-700"
                    />
                    <text
                      x={x}
                      y={y - 18}
                      textAnchor="middle"
                      className="text-xs fill-white font-medium"
                    >
                      {formatFullValue(point.value)}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Footer Stats */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div className="text-center">
            <div className="text-gray-500 dark:text-gray-400">Average</div>
            <div className="font-semibold text-gray-900 dark:text-white">
              {formatValue(data.reduce((sum, d) => sum + d.value, 0) / data.length)}
            </div>
          </div>
          <div className="text-center">
            <div className="text-gray-500 dark:text-gray-400">Peak</div>
            <div className="font-semibold text-gray-900 dark:text-white">
              {formatValue(maxValue)}
            </div>
          </div>
          <div className="text-center">
            <div className="text-gray-500 dark:text-gray-400">Growth</div>
            <div className={`font-semibold ${
              data[data.length - 1]?.value >= data[0]?.value 
                ? 'text-green-600 dark:text-green-400' 
                : 'text-red-600 dark:text-red-400'
            }`}>
              {data.length > 1 && data[0]?.value > 0 ? (
                `${((data[data.length - 1].value - data[0].value) / data[0].value * 100).toFixed(1)}%`
              ) : (
                'N/A'
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
