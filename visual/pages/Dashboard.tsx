import React, { useEffect, useState } from 'react';
import { Users, Timer, Layers, Server } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { StatCard } from '../components/StatCard';

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<any>({
    users: { total: 0, connected: 0, disconnected: 0 },
    distribution: [],
    trends: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('auth_token') || '';
        const res = await fetch(`${import.meta.env.VITE_API_URL}/portal/dashboard/stats`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
            const data = await res.json();
            setStats(data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const chartData = stats.trends || [];

  const handleExport = () => {
    const rows: string[] = [];
    rows.push('Sección,Nombre,Valor');
    rows.push(`Resumen,Total Usuarios,${stats.users.total}`);
    rows.push(`Resumen,Conectados,${stats.users.connected}`);
    rows.push(`Resumen,Desconectados,${stats.users.disconnected}`);
    rows.push('');
    rows.push('Distribución Proyecto/Campaña,Proyecto,Usuarios');
    stats.distribution.forEach((d: any) => {
      rows.push(`Distribución,${d.name},${d.value}`);
    });
    rows.push('');
    rows.push('Tendencias,Fecha,Usuarios');
    chartData.forEach((t: any) => {
      rows.push(`Tendencias,${t.time},${t.users}`);
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'reporte-dashboard.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Resumen de Conexión</h2>
        <div className="flex gap-2">
            <select className="bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 text-sm rounded-lg p-2.5 shadow-sm border focus:ring-brand-teal focus:border-brand-teal">
                <option>Hoy</option>
                <option>Últimos 7 Días</option>
                <option>Últimos 30 Días</option>
            </select>
            <button onClick={handleExport} className="bg-brand-teal hover:bg-teal-700 text-white font-medium rounded-lg text-sm px-5 py-2.5 text-center shadow-md transition-all">
                Exportar Reporte
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
            title="Usuarios Conectados" 
            value={stats.users.connected.toString()} 
            trend={stats.users.total > 0 ? `${Math.round(stats.users.connected/stats.users.total*100)}%` : '0%'} 
            trendUp={true} 
            icon={<Users size={24} />} 
            iconColorClass="text-brand-teal"
        />
        <StatCard 
            title="Total Usuarios" 
            value={stats.users.total.toString()} 
            trend="-" 
            trendUp={true} 
            icon={<Users size={24} />} 
            iconColorClass="text-gray-600"
        />
        <StatCard 
            title="Desconectados" 
            value={stats.users.disconnected.toString()} 
            trend={stats.users.total > 0 ? `${Math.round(stats.users.disconnected/stats.users.total*100)}%` : '0%'} 
            trendUp={false} 
            icon={<Layers size={24} />} 
            iconColorClass="text-purple-600"
        />
        <StatCard 
            title="Estado del Sistema" 
            value="Online" 
            trendUp={true} 
            icon={<Server size={24} />} 
            iconColorClass="text-green-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-800">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-6">Tendencias de Conexión (Últimos 7 días)</h3>
            <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                        <defs>
                            <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#007c89" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#007c89" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#9ca3af'}} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#9ca3af'}} />
                        <Tooltip 
                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                            cursor={{ stroke: '#007c89', strokeWidth: 1, strokeDasharray: '4 4' }}
                        />
                        <Area 
                            type="monotone" 
                            dataKey="users" 
                            stroke="#007c89" 
                            strokeWidth={3}
                            fillOpacity={1} 
                            fill="url(#colorUsers)" 
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-gray-800">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-6">Distribución por Proyecto/Campaña</h3>
            <div className="space-y-6 overflow-y-auto max-h-80">
                {stats.distribution.map((dist: any) => (
                    <div key={dist.name}>
                        <div className="flex justify-between mb-2">
                            <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{dist.name}</span>
                            <span className="text-sm font-medium text-gray-900 dark:text-white">{dist.percentage}% ({dist.value})</span>
                        </div>
                        <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2.5">
                            <div className="bg-brand-teal h-2.5 rounded-full" style={{ width: `${dist.percentage}%` }}></div>
                        </div>
                    </div>
                ))}
                {stats.distribution.length === 0 && (
                    <p className="text-gray-500 dark:text-gray-300 text-sm text-center py-4">No hay datos de proyectos.</p>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};
