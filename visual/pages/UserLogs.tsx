import React, { useEffect, useState } from 'react';
import { Search, Calendar, Filter, Download, User as UserIcon, Eye, Clock, X, ChevronRight, Loader2 } from 'lucide-react';

interface DailySummary {
  userId: number;
  username: string;
  displayName: string;
  date: string;
  firstActivity: string;
  lastActivity: string;
  totalDurationSeconds: number;
  eventsCount: number;
}

interface LogDetail {
  id: number;
  status: string;
  startTime: string;
  endTime: string | null;
  durationSeconds: number;
}

export const UserLogs: React.FC = () => {
  const [searchFilter, setSearchFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [summaries, setSummaries] = useState<DailySummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modal State
  const [selectedSummary, setSelectedSummary] = useState<DailySummary | null>(null);
  const [details, setDetails] = useState<LogDetail[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const loadSummaries = async (pageNum = 1) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('auth_token') || '';
      const params = new URLSearchParams({
        page: pageNum.toString(),
        limit: '20'
      });
      if (searchFilter) params.append('search', searchFilter);
      if (dateFilter) params.append('date', dateFilter);

      const res = await fetch(`${import.meta.env.VITE_API_URL}/kiosk/daily-summary?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        setSummaries(data.data);
        setTotalPages(data.pagination.totalPages);
        setPage(data.pagination.page);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadDetails = async (summary: DailySummary) => {
    setSelectedSummary(summary);
    setLoadingDetails(true);
    setDetails([]); // clear previous
    try {
      const token = localStorage.getItem('auth_token') || '';
      // Fix: Use summary.date directly if it's already YYYY-MM-DD, or format it
      const dateStr = typeof summary.date === 'string' && summary.date.includes('T')
        ? summary.date.split('T')[0]
        : summary.date;

      const params = new URLSearchParams({
        userId: summary.userId.toString(),
        date: dateStr
      });

      const url = `${import.meta.env.VITE_API_URL}/kiosk/daily-details?${params.toString()}`;
      console.log("Fetching details:", url);

      const res = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (res.ok) {
        const data = await res.json();
        console.log("Details data:", data);
        // Ensure data is an array
        if (Array.isArray(data)) {
          setDetails(data);
        } else if (data && Array.isArray(data.data)) {
          setDetails(data.data);
        } else {
          setDetails([]);
        }
      } else {
        console.error("Error loading details:", res.status, res.statusText);
      }
    } catch (e) {
      console.error("Exception loading details:", e);
    } finally {
      setLoadingDetails(false);
    }
  };

  useEffect(() => {
    loadSummaries(1);
  }, []);

  // Format Helpers
  const formatDuration = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  };

  const getStatusColor = (status: string) => {
    const s = status.toLowerCase();
    switch (s) {
      case 'online': case 'ready': return 'bg-green-100 text-green-700';
      case 'break': case 'bathroom': case 'bath': return 'bg-yellow-100 text-yellow-700';
      case 'meeting': case 'training': return 'bg-red-100 text-red-700';
      case 'lunch': return 'bg-orange-100 text-orange-700';
      case 'offline': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusLabel = (status: string) => {
    const s = status.toLowerCase();
    const labels: Record<string, string> = {
      online: 'En Línea',
      ready: 'Listo/Disponible',
      break: 'Descanso',
      bath: 'Baño',
      bathroom: 'Baño',
      meeting: 'Reunión',
      training: 'Capacitación',
      lunch: 'Almuerzo',
      offline: 'Fuera de Línea'
    };
    return labels[s] || s.toUpperCase();
  };


  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Registros de Actividad</h2>
          <p className="text-gray-500 dark:text-gray-300 text-sm mt-1">Resumen diario de actividad por usuario.</p>
        </div>
        <button className="bg-brand-teal hover:bg-teal-700 text-white font-medium rounded-lg text-sm px-4 py-2 flex items-center shadow-md transition-all">
          <Download size={16} className="mr-2" />
          Exportar Reporte
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Buscar Usuario..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-brand-teal focus:outline-none"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
          />
        </div>

        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="date"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-200 text-sm focus:ring-2 focus:ring-brand-teal focus:outline-none"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => loadSummaries(1)}
            className="bg-brand-teal text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-700 transition-colors"
          >
            Buscar
          </button>
          <button
            onClick={() => { setSearchFilter(''); setDateFilter(''); loadSummaries(1); }}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Limpiar
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold">
              <tr>
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Usuario</th>
                <th className="px-6 py-4">Primera Actividad</th>
                <th className="px-6 py-4">Última Actividad</th>
                <th className="px-6 py-4">Tiempo Total</th>
                <th className="px-6 py-4">Eventos</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {summaries.length > 0 ? (
                summaries.map((summary) => (
                  <tr key={`${summary.userId}-${summary.date}`} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-gray-800">
                      {new Date(summary.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="bg-brand-light p-1 rounded-full">
                          <UserIcon size={14} className="text-brand-teal" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{summary.displayName || summary.username}</p>
                          <p className="text-xs text-gray-500">{summary.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 font-mono">
                      {new Date(summary.firstActivity).toLocaleTimeString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 font-mono">
                      {summary.lastActivity ? new Date(summary.lastActivity).toLocaleTimeString() : 'En curso'}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        <Clock size={12} className="mr-1" />
                        {formatDuration(summary.totalDurationSeconds)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {summary.eventsCount} cambios
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => loadDetails(summary)}
                        className="text-brand-teal hover:text-teal-700 font-medium text-sm flex items-center justify-end gap-1 transition-colors"
                      >
                        Ver Detalle <ChevronRight size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-gray-500">
                    {loading ? 'Cargando...' : 'No se encontraron registros.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-between items-center">
          <button
            disabled={page === 1}
            onClick={() => loadSummaries(page - 1)}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
          >
            Anterior
          </button>
          <span className="text-sm text-gray-600">
            Página {page} de {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => loadSummaries(page + 1)}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedSummary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[80vh] flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-xl">
              <div>
                <h3 className="text-xl font-bold text-gray-800">Detalle de Actividad</h3>
                <p className="text-sm text-gray-500 mt-1">
                  {selectedSummary.displayName} - {new Date(selectedSummary.date).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => setSelectedSummary(null)}
                className="text-gray-400 hover:text-gray-600 p-2 hover:bg-gray-200 rounded-full transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loadingDetails ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="animate-spin text-brand-teal" size={32} />
                </div>
              ) : (
                <div className="relative border-l-2 border-gray-200 ml-4 space-y-6">
                  {details && details.length > 0 ? (
                    details.map((log) => (
                      <div key={log.id} className="relative pl-6">
                        {/* Status Dot */}
                        <div className={`absolute -left-[9px] top-3 w-4 h-4 rounded-full border-2 border-white ${getStatusColor(log.status).replace('bg-', 'bg-')}`}></div>

                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">Estado:</span>
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${getStatusColor(log.status).replace('bg-', 'bg-opacity-20 text-')}`}>
                                {getStatusLabel(log.status)}
                              </span>

                            </div>
                            <p className="text-sm text-gray-600 mt-1">
                              Duración: <span className="font-mono font-medium text-gray-900">{formatDuration(log.durationSeconds)}</span>
                            </p>
                          </div>
                          <div className="text-right w-full sm:w-auto">
                            <div className="flex items-center justify-end gap-2 text-gray-900 font-mono text-sm">
                              <Clock size={14} className="text-gray-400" />
                              <span>{new Date(log.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {log.endTime ? `hasta ${new Date(log.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}` : 'en curso'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-center py-10">No hay detalles disponibles para esta fecha.</p>
                  )}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setSelectedSummary(null)}
                className="px-6 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
