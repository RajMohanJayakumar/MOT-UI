/**
 * Chart Component
 * Accessible wrapper for Recharts with captions and responsive design
 */

import React from 'react';
import { clsx } from 'clsx';
import {
  ResponsiveContainer,
  LineChart,
  BarChart,
  AreaChart,
  PieChart,
  Line,
  Bar,
  Area,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

export type ChartType = 'line' | 'bar' | 'area' | 'pie';

export interface ChartProps {
  type: ChartType;
  data: any[];
  dataKey?: string;
  xAxisKey?: string;
  yAxisKey?: string;
  title?: string;
  caption?: string;
  height?: number;
  colors?: string[];
  className?: string;
  showGrid?: boolean;
  showLegend?: boolean;
  showTooltip?: boolean;
  loading?: boolean;
}

const DEFAULT_COLORS = [
  '#3b82f6', // primary
  '#8b5cf6', // secondary
  '#10b981', // success
  '#f59e0b', // warning
  '#ef4444', // error
  '#6b7280', // neutral
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number | string; color: string }>;
  label?: string;
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-lg">
        <p className="text-sm font-medium text-text">{label}</p>
        {payload.map((entry, index: number) => (
          <p key={index} className="text-sm text-text-muted">
            <span style={{ color: entry.color }}>{entry.name}: </span>
            <span className="font-medium">{entry.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export const Chart = React.forwardRef<HTMLDivElement, ChartProps>(
  (
    {
      type,
      data,
      dataKey = 'value',
      xAxisKey = 'name',
      yAxisKey: _yAxisKey,
      title,
      caption,
      height = 300,
      colors = DEFAULT_COLORS,
      className,
      showGrid = true,
      showLegend = true,
      showTooltip = true,
      loading = false,
    },
    ref
  ) => {
    if (loading) {
      return (
        <div
          ref={ref}
          className={clsx('rounded-lg border border-gray-200 bg-white p-4', className)}
          style={{ height }}
        >
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-primary"></div>
              <p className="mt-2 text-sm text-text-muted">Loading chart...</p>
            </div>
          </div>
        </div>
      );
    }

    if (!data || data.length === 0) {
      return (
        <div
          ref={ref}
          className={clsx('rounded-lg border border-gray-200 bg-white p-4', className)}
          style={{ height }}
        >
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-text-muted">No data available</p>
          </div>
        </div>
      );
    }

    const renderChart = () => {
      const commonProps = {
        data,
        margin: { top: 5, right: 30, left: 20, bottom: 5 },
      };

      switch (type) {
        case 'line':
          return (
            <LineChart {...commonProps}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />}
              <XAxis dataKey={xAxisKey} stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              {showTooltip && <Tooltip content={<CustomTooltip />} />}
              {showLegend && <Legend />}
              <Line
                type="monotone"
                dataKey={dataKey}
                stroke={colors[0]}
                strokeWidth={2}
                dot={{ fill: colors[0], r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          );

        case 'bar':
          return (
            <BarChart {...commonProps}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />}
              <XAxis dataKey={xAxisKey} stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              {showTooltip && <Tooltip content={<CustomTooltip />} />}
              {showLegend && <Legend />}
              <Bar dataKey={dataKey} fill={colors[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          );

        case 'area':
          return (
            <AreaChart {...commonProps}>
              {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />}
              <XAxis dataKey={xAxisKey} stroke="#6b7280" />
              <YAxis stroke="#6b7280" />
              {showTooltip && <Tooltip content={<CustomTooltip />} />}
              {showLegend && <Legend />}
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke={colors[0]}
                fill={colors[0]}
                fillOpacity={0.3}
              />
            </AreaChart>
          );

        case 'pie':
          return (
            <PieChart>
              <Pie
                data={data}
                dataKey={dataKey}
                nameKey={xAxisKey}
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {data.map((_entry, index) => (
                  <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                ))}
              </Pie>
              {showTooltip && <Tooltip content={<CustomTooltip />} />}
              {showLegend && <Legend />}
            </PieChart>
          );

        default:
          return null;
      }
    };

    return (
      <figure
        ref={ref}
        className={clsx('rounded-lg border border-gray-200 bg-white p-4', className)}
        role="img"
        aria-label={title || 'Chart'}
      >
        {title && (
          <h3 className="mb-4 text-lg font-semibold text-text">{title}</h3>
        )}
        <ResponsiveContainer width="100%" height={height}>
          {renderChart()}
        </ResponsiveContainer>
        {caption && (
          <figcaption className="mt-2 text-sm text-text-muted">{caption}</figcaption>
        )}
      </figure>
    );
  }
);

Chart.displayName = 'Chart';

