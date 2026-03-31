import React, { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import { Wifi, WifiOff, Users, Zap } from 'lucide-react';
import { MOCK_USERS } from '../constants';

export const CampaignAnalytics: React.FC = () => {
  // 1. Calculate Global Connection Stats
  const globalStats = useMemo(() => {
    const connected = MOCK_USERS.filter(u => u.status !== 'offline').length;
    const disconnected = MOCK_USERS.filter(u => u.status === 'offline').length;
    const total = MOCK_USERS.length;
    
    return { 
      connected, 
      disconnected, 
      total,
      data: [
        { name: 'Conectado', value: connected },
        { name: 'Desconectado', value: disconnected }
      ]
    };
  }, []);

  // 2. Calculate Stats per Campaign (Department)
  const campaignStats = useMemo(() => {
    const stats: Record<string, { connected: number; disconnected: number; total: number }> = {};
    
    MOCK_USERS.forEach(user => {
      const dept = user.department;
      if (!stats[dept]) stats[dept] = { connected: 0, disconnected: 0, total: 0 };
      
      stats[dept].total += 1;
      if (user.status !== 'offline') {
        stats[dept].connected += 1;
      } else {
        stats[dept].disconnected += 1;
      }
    });

    return Object.entries(stats).map(([name, data]) => ({ name, ...data }));
  }, []);

  // 3. Calculate "Skills" (Apps) Usage for Connected Users
  const skillStats = useMemo(() => {
    const appCounts: Record<string, number> = {};
    
    // Only count apps for users who are currently connected
    const connectedUsers = MOCK_USERS.filter(u => u.status !== 'offline');
    
    connectedUsers.forEach(user => {
      user.apps.forEach(app => {
        // Capitalize first letter
        const appName = app.charAt(0).toUpperCase() + app.slice(1);
        appCounts[appName] = (appCounts[appName] || 0) + 1;
      });
    });

    return Object.entries(appCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value); // Sort descending
  }, []);

  const COLORS = ['#007c89', '#e5e7eb']; // Brand Teal vs Gray

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Analíticas en Tiempo Real</h2>
            <p className="text-gray-500 dark:text-gray-300 text-sm mt-1">Visión general en vivo de conectividad y uso de habilidades.</p>
        </div>
      </div>

      {/* Global Stats Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Connection Ratio Chart */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex flex-col items-center justify-center">
            <h3 className="text-lg font-semibold text-gray-800 w-full mb-2">Disponibilidad del Personal</h3>
            <div className="h-64 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={globalStats.data}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                            stroke="none"
                        >
                            <Cell key="connected" fill="#007c89" />
                            <Cell key="disconnected" fill="#e5e7eb" />
                        </Pie>
                        <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        <Legend verticalAlign="bottom" height={36} iconType="circle"/>
                    </PieChart>
                </ResponsiveContainer>
                {/* Center Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-8">
                    <span className="text-3xl font-bold text-gray-800">{globalStats.total}</span>
                    <span className="text-xs text-gray-500 uppercase">Total Usuarios</span>
                </div>
            </div>
        </div>

        {/* Detailed Metrics Cards */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex items-center justify-between">
                <div>
                    <p className="text-gray-500 text-sm font-medium">Actualmente en Línea</p>
                    <p className="text-4xl font-bold text-brand-teal mt-2">{globalStats.connected}</p>
                    <p className="text-sm text-gray-400 mt-1">{(globalStats.connected / globalStats.total * 100).toFixed(0)}% del personal</p>
                </div>
                <div className="bg-brand-light p-4 rounded-full text-brand-teal">
                    <Wifi size={32} />
                </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 flex items-center justify-between">
                <div>
                    <p className="text-gray-500 text-sm font-medium">Actualmente Desconectados</p>
                    <p className="text-4xl font-bold text-gray-400 mt-2">{globalStats.disconnected}</p>
                    <p className="text-sm text-gray-400 mt-1">{(globalStats.disconnected / globalStats.total * 100).toFixed(0)}% del personal</p>
                </div>
                <div className="bg-gray-100 p-4 rounded-full text-gray-500">
                    <WifiOff size={32} />
                </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 md:col-span-2">
                <div className="flex items-start justify-between">
                    <div>
                        <h3 className="text-lg font-bold text-gray-800">Habilidad Principal Activa</h3>
                        <p className="text-gray-500 text-sm mt-1">Herramienta más utilizada por agentes en línea</p>
                    </div>
                    <div className="bg-orange-100 p-3 rounded-full text-brand-orange">
                        <Zap size={24} />
                    </div>
                </div>
                <div className="mt-4 flex items-end gap-2">
                    <span className="text-3xl font-bold text-gray-800">{skillStats[0]?.name || 'N/A'}</span>
                    <span className="text-lg text-gray-500 mb-1">({skillStats[0]?.value || 0} usuarios activos)</span>
                </div>
            </div>
        </div>
      </div>

      {/* Campaign Breakdown Section */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center gap-2">
            <Users size={20} className="text-brand-teal" />
            Conectividad por Campaña (Departamento)
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {campaignStats.map((camp) => (
                <div key={camp.name} className="border border-gray-200 rounded-lg p-4 hover:border-brand-teal transition-colors">
                    <div className="flex justify-between items-center mb-3">
                        <h4 className="font-bold text-gray-700">{camp.name}</h4>
                        <span className="text-xs font-mono bg-gray-100 px-2 py-1 rounded text-gray-600">
                            {camp.connected}/{camp.total}
                        </span>
                    </div>
                    
                    <div className="w-full bg-gray-100 rounded-full h-2 mb-2">
                        <div 
                            className="bg-brand-teal h-2 rounded-full transition-all duration-500" 
                            style={{ width: `${(camp.connected / camp.total) * 100}%` }}
                        ></div>
                    </div>
                    
                    <div className="flex justify-between text-xs text-gray-500">
                        <span>{((camp.connected / camp.total) * 100).toFixed(0)}% En línea</span>
                        <span>{camp.disconnected} Offline</span>
                    </div>
                </div>
            ))}
        </div>
      </div>

      {/* Skills / Apps Utilization Chart */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-800 mb-6">Utilización de Herramientas y Habilidades</h3>
        <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart
                    data={skillStats}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                    <XAxis type="number" hide />
                    <YAxis 
                        dataKey="name" 
                        type="category" 
                        width={100} 
                        tick={{fill: '#4b5563', fontSize: 14}} 
                        axisLine={false} 
                        tickLine={false}
                    />
                    <RechartsTooltip 
                        cursor={{fill: '#f9fafb'}}
                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar 
                        dataKey="value" 
                        name="Usuarios Activos" 
                        fill="#f2a93b" 
                        radius={[0, 4, 4, 0]} 
                        barSize={30}
                        label={{ position: 'right', fill: '#6b7280', fontSize: 12 }}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
