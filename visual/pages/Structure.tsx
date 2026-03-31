import React, { useEffect, useState } from 'react';
import { Building2, Briefcase, Plus, MoreVertical, FolderOpen, Layers, X, Trash2 } from 'lucide-react';
import { Area, Project } from '../types';

export const Structure: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'areas' | 'projects'>('areas');
  const [areas, setAreas] = useState<Area[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [newItemManagerOrArea, setNewItemManagerOrArea] = useState('');

  const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || '') : '';
  const api = import.meta.env.VITE_API_URL as string;

  const loadAll = async () => {
    const headers = { Authorization: `Bearer ${token}` };
    const [aRes, pRes] = await Promise.all([
      fetch(`${api}/portal/areas`, { headers }),
      fetch(`${api}/portal/projects`, { headers })
    ]);
    const aData = await aRes.json();
    const pData = await pRes.json();
    setAreas(aData.map((a: any) => ({
      id: String(a.id),
      name: a.name,
      description: a.description || '',
      manager: a.manager || 'Sin Asignar',
      employeeCount: a.employeeCount ?? 0
    })));
    setProjects(pData.map((p: any) => ({
      id: String(p.id),
      name: p.name,
      description: p.description || '',
      areaId: String(p.areaId),
      status: p.status || 'Active'
    })));
  };

  useEffect(() => { loadAll(); }, []);

  const handleCreate = () => {
    if (!newItemName) return;

    if (activeTab === 'areas') {
      fetch(`${api}/portal/areas`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: newItemName,
          description: newItemDesc,
          manager: newItemManagerOrArea || null
        })
      }).then(() => loadAll());
    } else {
      const areaId = newItemManagerOrArea || (areas[0]?.id || '');
      if (!areaId) {
        alert('Debes crear y seleccionar un Área antes de crear un Proyecto');
        return;
      }
      fetch(`${api}/portal/projects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: newItemName,
          description: newItemDesc,
          areaId,
          status: 'Active'
        })
      }).then(() => loadAll());
    }
    
    // Reset and Close
    setNewItemName('');
    setNewItemDesc('');
    setNewItemManagerOrArea('');
    setIsModalOpen(false);
  };

  const handleDelete = (id: string, type: 'area' | 'project') => {
      if(window.confirm(`¿Estás seguro de eliminar este ${type === 'area' ? 'área' : 'proyecto'}?`)) {
          if (type === 'area') {
              fetch(`${api}/portal/areas/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
              }).then(() => loadAll());
          } else {
              fetch(`${api}/portal/projects/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` }
              }).then(() => loadAll());
          }
      }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Estructura Organizacional</h2>
          <p className="text-gray-500 dark:text-gray-300 text-sm mt-1">Gestiona áreas (departamentos) y proyectos operativos.</p>
        </div>
        <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-brand-teal hover:bg-teal-700 text-white font-medium rounded-lg text-sm px-4 py-2 flex items-center shadow-md transition-all"
        >
          <Plus size={16} className="mr-2" />
          {activeTab === 'areas' ? 'Crear Área' : 'Crear Proyecto'}
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('areas')}
            className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center ${
              activeTab === 'areas'
                ? 'border-brand-teal text-brand-teal'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Building2 size={18} className="mr-2" />
            Áreas y Departamentos
          </button>
          <button
            onClick={() => setActiveTab('projects')}
            className={`whitespace-nowrap pb-4 px-1 border-b-2 font-medium text-sm flex items-center ${
              activeTab === 'projects'
                ? 'border-brand-teal text-brand-teal'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            <Briefcase size={18} className="mr-2" />
            Proyectos y Campañas
          </button>
        </nav>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeTab === 'areas' ? (
          areas.map((area) => (
            <div key={area.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 hover:shadow-md transition-all group relative">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                  <FolderOpen size={24} />
                </div>
                <div className="flex gap-1">
                    <button 
                        onClick={() => handleDelete(area.id, 'area')}
                        className="text-gray-300 hover:text-red-500 p-1 rounded-full hover:bg-red-50 transition-colors"
                    >
                        <Trash2 size={18} />
                    </button>
                </div>
              </div>
              <h3 className="text-lg font-bold text-gray-800 mb-1">{area.name}</h3>
              <p className="text-sm text-gray-500 mb-4 h-10 overflow-hidden text-ellipsis">{area.description}</p>
              
              <div className="flex items-center justify-between text-sm pt-4 border-t border-gray-100">
                <div>
                  <span className="text-gray-500 block text-xs">Gerente</span>
                  <span className="font-medium text-gray-700">{area.manager}</span>
                </div>
                <div className="text-right">
                  <span className="text-gray-500 block text-xs">Personal</span>
                  <span className="font-medium text-gray-700">{area.employeeCount} Miembros</span>
                </div>
              </div>
            </div>
          ))
        ) : (
          projects.map((project) => (
            <div key={project.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 hover:shadow-md transition-all relative">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
                  <Layers size={24} />
                </div>
                <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    project.status === 'Active' ? 'bg-green-100 text-green-700' :
                    project.status === 'Planned' ? 'bg-blue-100 text-blue-700' :
                    'bg-gray-100 text-gray-600'
                    }`}>
                    {project.status === 'Active' ? 'Activo' : project.status === 'Planned' ? 'Planeado' : 'Archivado'}
                    </span>
                    <button 
                        onClick={() => handleDelete(project.id, 'project')}
                        className="text-gray-300 hover:text-red-500 p-1 rounded-full hover:bg-red-50 transition-colors"
                    >
                        <Trash2 size={18} />
                    </button>
                </div>
              </div>
              <h3 className="text-lg font-bold text-gray-800 mb-1">{project.name}</h3>
              <p className="text-sm text-gray-500 mb-4 h-10 overflow-hidden text-ellipsis">{project.description}</p>
              
              <div className="pt-4 border-t border-gray-100">
                 <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Building2 size={14} className="text-gray-400" />
                    <span>Pertenece a: <span className="font-medium text-gray-800">{areas.find(a => a.id === project.areaId)?.name || 'Desconocido'}</span></span>
                 </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <h3 className="text-lg font-bold text-gray-800">
                        Crear {activeTab === 'areas' ? 'Nueva Área' : 'Nuevo Proyecto'}
                    </h3>
                    <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Nombre</label>
                        <input 
                            type="text" 
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none" 
                            placeholder={activeTab === 'areas' ? "ej. Finanzas" : "ej. Auditoría Q4"}
                            value={newItemName}
                            onChange={e => setNewItemName(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
                        <textarea 
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none" 
                            rows={3}
                            placeholder="Breve descripción..."
                            value={newItemDesc}
                            onChange={e => setNewItemDesc(e.target.value)}
                        />
                    </div>
                    
                    {activeTab === 'areas' ? (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Nombre del Gerente</label>
                            <input 
                                type="text" 
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none" 
                                placeholder="ej. Juan Perez"
                                value={newItemManagerOrArea}
                                onChange={e => setNewItemManagerOrArea(e.target.value)}
                            />
                        </div>
                    ) : (
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Asignar a Área</label>
                            <select 
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none bg-white"
                                value={newItemManagerOrArea}
                                onChange={e => setNewItemManagerOrArea(e.target.value)}
                            >
                                <option value="">Seleccionar Área</option>
                                {areas.map(a => (
                                    <option key={a.id} value={a.id}>{a.name}</option>
                                ))}
                            </select>
                        </div>
                    )}
                    
                    <button 
                        onClick={handleCreate}
                        className="w-full bg-brand-teal hover:bg-teal-700 text-white font-medium rounded-lg py-2 mt-2 shadow-sm"
                    >
                        Crear
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};
