import React, { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string;
  trend?: string;
  trendUp?: boolean;
  icon: ReactNode;
  iconColorClass?: string;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, trend, trendUp, icon, iconColorClass = 'text-brand-teal' }) => {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-gray-800">{value}</p>
        </div>
        <div className={`rounded-full p-3 bg-opacity-10 ${iconColorClass.replace('text-', 'bg-')} ${iconColorClass}`}>
          {icon}
        </div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center text-sm">
          <span className={`flex items-center font-medium ${trendUp ? 'text-green-500' : 'text-red-500'}`}>
            {trendUp ? '↑' : '↓'} {trend}
          </span>
          <span className="ml-2 text-gray-400">vs mes anterior</span>
        </div>
      )}
    </div>
  );
};