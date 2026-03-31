import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Folder, ToggleRight, ToggleLeft, Save, X, Monitor, CheckSquare, Square, Settings, Edit, Search } from 'lucide-react';
import { RegisteredApp } from '../types';

export const AppRegistry: React.FC = () => {
  const [apps, setApps] = useState<RegisteredApp[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const [assignAppId, setAssignAppId] = useState<string | null>(null);
  const [assignSelected, setAssignSelected] = useState<number[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [assignAreaId, setAssignAreaId] = useState<string>('');
  const [newApp, setNewApp] = useState<Partial<RegisteredApp>>({
    name: '',
    path: '',
    iconUrl: '',
    status: 'active'
  });

  useEffect(() => {
    const load = async () => {
      try {
        const token = localStorage.getItem('auth_token') || '';
        const res = await fetch(`${import.meta.env.VITE_API_URL}/kiosk/apps`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        setApps(
          data.map((a: any) => ({
            id: String(a.id),
            name: a.name,
            path: a.exePath,
            iconUrl: a.iconPath || '',
            status: a.isActive ? 'active' : 'inactive',
            projectIds: (a.projectIds || []) as number[]
          })) as any
        );
        // preload org data
        const [aRes, pRes] = await Promise.all([
          fetch(`${import.meta.env.VITE_API_URL}/portal/areas`, { headers: { Authorization: `Bearer ${token}` } }),
          fetch(`${import.meta.env.VITE_API_URL}/portal/projects`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setAreas(await aRes.json());
        setProjects(await pRes.json());
      } catch {
        setApps([]);
      }
    };
    load();
  }, []);

  const projectsByArea = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const p of projects) {
      const key = String(p.areaId);
      if (!map[key]) map[key] = [];
      map[key].push(p);
    }
    return map;
  }, [projects]);

  const handleToggleStatus = (id: string) => {
    const next = apps.map(app => 
      app.id === id ? { ...app, status: app.status === 'active' ? 'inactive' : 'active' } : app
    );
    setApps(next);
    const app = next.find(a => a.id === id)!;
    const token = localStorage.getItem('auth_token') || '';
    fetch(`${import.meta.env.VITE_API_URL}/kiosk/apps/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isActive: app.status === 'active' })
    });
  };

  const handleSaveApp = () => {
    if (!newApp.name || !newApp.path) return;
    const token = localStorage.getItem('auth_token') || '';
    
    if (editingAppId) {
      // Update existing
      fetch(`${import.meta.env.VITE_API_URL}/kiosk/apps/${editingAppId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newApp.name, exePath: newApp.path, iconPath: newApp.iconUrl, isActive: newApp.status === 'active' })
      }).then(finishSave);
    } else {
      // Create new
      fetch(`${import.meta.env.VITE_API_URL}/kiosk/apps`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newApp.name, exePath: newApp.path, iconPath: newApp.iconUrl, isActive: newApp.status === 'active' })
      }).then(finishSave);
    }
  };

  const finishSave = async () => {
    const token = localStorage.getItem('auth_token') || '';
    // reload
    const res = await fetch(`${import.meta.env.VITE_API_URL}/kiosk/apps`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setApps(
      data.map((a: any) => ({
        id: String(a.id),
        name: a.name,
        path: a.exePath,
        iconUrl: a.iconPath || '',
        status: a.isActive ? 'active' : 'inactive',
        projectIds: (a.projectIds || []) as number[]
      })) as any
    );
    setIsAdding(false);
    setEditingAppId(null);
    setNewApp({ name: '', path: '', iconUrl: '', status: 'active' });
  };

  const startEdit = (app: RegisteredApp) => {
    setNewApp({
      name: app.name,
      path: app.path,
      iconUrl: app.iconUrl,
      status: app.status
    });
    setEditingAppId(app.id);
    setIsAdding(true); // Reuse the adding form UI
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openAssign = async (appId: string) => {
    setAssignAppId(appId);
    const token = localStorage.getItem('auth_token') || '';
    const res = await fetch(`${import.meta.env.VITE_API_URL}/kiosk/apps/${appId}/projects`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await res.json();
    setAssignSelected(data.map((d: any) => Number(d.id)));
    setAssignAreaId(areas[0] ? String(areas[0].id) : '');
  };

  const toggleProject = (projectId: number) => {
    setAssignSelected(prev => prev.includes(projectId) ? prev.filter(id => id !== projectId) : [...prev, projectId]);
  };

  const saveAssignments = async () => {
    if (!assignAppId) return;
    const token = localStorage.getItem('auth_token') || '';
    await fetch(`${import.meta.env.VITE_API_URL}/kiosk/apps/${assignAppId}/projects`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ projectIds: assignSelected })
    });
    // refresh local app list
    const res = await fetch(`${import.meta.env.VITE_API_URL}/kiosk/apps`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await res.json();
    setApps(
      data.map((a: any) => ({
        id: String(a.id),
        name: a.name,
        path: a.exePath,
        iconUrl: a.iconPath || '',
        status: a.isActive ? 'active' : 'inactive',
        projectIds: (a.projectIds || []) as number[]
      })) as any
    );
    setAssignAppId(null);
    setAssignSelected([]);
  };

  const filteredApps = apps.filter(app => 
    app.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    app.path.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Registro de Aplicaciones</h2>
          <p className="text-gray-500 dark:text-gray-300 text-sm mt-1">Gestione rutas de ejecutables y configuraciones de aplicaciones.</p>
        </div>
        {!isAdding && (
          <button 
            onClick={() => { setIsAdding(true); setEditingAppId(null); setNewApp({ name: '', path: '', iconUrl: '', status: 'active' }); }}
            className="bg-brand-orange hover:bg-orange-500 text-white font-medium rounded-lg text-sm px-4 py-2 flex items-center shadow-md transition-all"
          >
            <Plus size={16} className="mr-2" />
            Registrar Nueva App
          </button>
        )}
      </div>

      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-brand-teal focus:border-brand-teal sm:text-sm"
          placeholder="Buscar aplicaciones por nombre o ruta..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {isAdding && (
        <div className="bg-white rounded-xl border-2 border-brand-teal border-opacity-20 shadow-md p-6 mb-6 animate-in slide-in-from-top duration-300">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-800">{editingAppId ? 'Editar Aplicación' : 'Detalles de Nueva Aplicación'}</h3>
            <button onClick={() => { setIsAdding(false); setEditingAppId(null); }} className="text-gray-400 hover:text-gray-600">
              <X size={20} />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Nombre de la Aplicación</label>
              <input 
                type="text" 
                placeholder="ej. Google Chrome"
                className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-brand-teal focus:outline-none"
                value={newApp.name}
                onChange={e => setNewApp({...newApp, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ruta del Ejecutable</label>
              <div className="relative">
                <Folder className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                <input 
                  type="text" 
                  placeholder="ej. C:\Program Files\..."
                  className="w-full pl-9 pr-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-brand-teal focus:outline-none font-mono text-sm"
                  value={newApp.path}
                  onChange={e => setNewApp({...newApp, path: e.target.value})}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">URL del Icono</label>
              <input 
                type="text" 
                placeholder="https://..."
                className="w-full px-4 py-2 rounded-lg border border-gray-200 focus:ring-2 focus:ring-brand-teal focus:outline-none"
                value={newApp.iconUrl}
                onChange={e => setNewApp({...newApp, iconUrl: e.target.value})}
              />
            </div>
            <div className="flex items-end">
               <button 
                 onClick={handleSaveApp}
                 className="w-full bg-brand-teal hover:bg-teal-700 text-white font-medium rounded-lg py-2 flex items-center justify-center shadow-sm transition-all"
               >
                 <Save size={18} className="mr-2" />
                 Guardar Aplicación
               </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredApps.map((app) => (
          <div key={app.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 hover:shadow-md transition-shadow flex flex-col justify-between h-full">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center overflow-hidden">
                  {app.iconUrl ? (
                    <img src={app.iconUrl} alt={app.name} className="w-8 h-8 object-contain" onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                      (e.target as HTMLImageElement).parentElement!.classList.add('bg-gray-200');
                    }} />
                  ) : (
                    <Monitor className="text-gray-400" />
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-gray-800">{app.name}</h3>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    app.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {app.status === 'active' ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => startEdit(app)}
                  className="text-gray-400 hover:text-brand-teal transition-colors"
                  title="Editar"
                >
                  <Edit size={20} />
                </button>
                <button 
                  onClick={() => handleToggleStatus(app.id)}
                  className={`transition-colors ${app.status === 'active' ? 'text-brand-teal' : 'text-gray-300'}`}
                  title={app.status === 'active' ? 'Desactivar' : 'Activar'}
                >
                  {app.status === 'active' ? <ToggleRight size={28} /> : <ToggleLeft size={28} />}
                </button>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
              <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Ruta del Ejecutable</p>
              <p className="text-xs text-gray-700 font-mono break-all">{app.path}</p>
            </div>
            <div className="mt-3">
              <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Campañas Asignadas</p>
              <div className="flex flex-wrap gap-1">
                {(app as any).projectIds?.length
                  ? (app as any).projectIds.slice(0, 5).map((pid: number) => {
                      const proj = projects.find((p) => Number(p.id) === Number(pid));
                      return <span key={pid} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{proj?.name || pid}</span>;
                    })
                  : <span className="text-xs text-gray-400">Sin asignaciones</span>}
              </div>
            </div>
            <div className="mt-3">
              <button
                onClick={() => openAssign(app.id)}
                className="w-full text-sm text-brand-teal hover:text-white hover:bg-brand-teal border border-brand-teal rounded-lg py-2 transition-colors flex items-center justify-center gap-2"
              >
                <Settings size={16} />
                Gestionar Acceso
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Assign Modal */}
      {assignAppId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-800">Asignar Campañas a la Aplicación</h3>
              <button onClick={() => setAssignAppId(null)} className="text-gray-400 hover:text-gray-600">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Área</label>
                <select 
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  value={assignAreaId}
                  onChange={(e) => setAssignAreaId(e.target.value)}
                >
                  {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>
              <div className="border rounded-lg divide-y">
                {(projectsByArea[assignAreaId] || []).map((p) => {
                  const checked = assignSelected.includes(Number(p.id));
                  return (
                    <label key={p.id} className="flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-gray-50">
                      <span className="text-sm text-gray-800">{p.name}</span>
                      <input 
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProject(Number(p.id))}
                        className="hidden"
                      />
                      {checked ? <CheckSquare className="text-brand-teal" size={18} /> : <Square className="text-gray-300" size={18} />}
                    </label>
                  );
                })}
                {(!projectsByArea[assignAreaId] || projectsByArea[assignAreaId].length === 0) && (
                  <div className="px-4 py-6 text-sm text-gray-500 text-center">No hay campañas para esta área</div>
                )}
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
              <button onClick={() => setAssignAppId(null)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                Cancelar
              </button>
              <button onClick={saveAssignments} className="px-4 py-2 text-sm font-medium text-white bg-brand-teal rounded-lg hover:bg-teal-700 shadow-sm">
                Guardar Asignaciones
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
