/**
 * User Growth Chart Component
 * 
 * Displays user and business growth trends using recharts
 */

'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format } from '@mot/utils';

interface UserGrowthChartProps {
  userData: Array<{ date: string; count: number }>;
  businessData: Array<{ date: string; count: number }>;
}

export function UserGrowthChart({ userData, businessData }: UserGrowthChartProps) {
  // Merge data by date
  const chartData = userData.map((userItem, index) => ({
    date: format(new Date(userItem.date), 'MMM dd'),
    users: userItem.count,
    businesses: businessData[index]?.count || 0,
  }));

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-200">
          <p className="text-sm font-medium text-gray-900 mb-2">{payload[0].payload.date}</p>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <p className="text-sm text-gray-700">
                Users: <span className="font-semibold">{payload[0].value}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <p className="text-sm text-gray-700">
                Businesses: <span className="font-semibold">{payload[1].value}</span>
              </p>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  if (!userData || userData.length === 0) {
    return (
      <div className="flex items-center justify-center h-96 text-gray-500">
        No growth data available for the selected period
      </div>
    );
  }

  return (
    <div className="w-full h-96">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="date"
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <YAxis
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="circle"
          />
          <Line
            type="monotone"
            dataKey="users"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ fill: '#3b82f6', r: 4 }}
            activeDot={{ r: 6 }}
            name="Users"
          />
          <Line
            type="monotone"
            dataKey="businesses"
            stroke="#10b981"
            strokeWidth={2}
            dot={{ fill: '#10b981', r: 4 }}
            activeDot={{ r: 6 }}
            name="Businesses"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

