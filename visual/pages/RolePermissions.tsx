import React, { useEffect, useState } from 'react';
import { Shield, RefreshCw, Plus, Save } from 'lucide-react';
import { NavItem } from '../types';

export const RolePermissions: React.FC = () => {
  const [roles, setRoles] = useState<Array<{ id: number; name: string }>>([]);
  const [rolePages, setRolePages] = useState<Record<number, string[]>>({});
  const [saving, setSaving] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const PAGES: { id: NavItem; label: string }[] = [
    { id: 'dashboard', label: 'Panel' },
    { id: 'monitoring', label: 'Monitoreo' },
    { id: 'users', label: 'Usuarios' },
    { id: 'structure', label: 'Organización' },
    { id: 'logs', label: 'Registros' },
    { id: 'apps', label: 'Apps' },
    { id: 'access', label: 'Acceso' },
    { id: 'roles', label: 'Roles' },
    { id: 'analytics', label: 'Analítica' },
    { id: 'profile', label: 'Perfil' },
  ];

  const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || '') : '';
  const api = import.meta.env.VITE_API_URL as string;

  const loadData = async () => {
    const headers = { Authorization: `Bearer ${token}` };
    const rRes = await fetch(`${api}/portal/roles`, { headers });
    const rData = await rRes.json();
    setRoles(rData);
    const map: Record<number, string[]> = {};
    for (const r of rData) {
      // eslint-disable-next-line no-await-in-loop
      const res = await fetch(`${api}/portal/roles/${r.id}/pages`, { headers });
      // eslint-disable-next-line no-await-in-loop
      const pages = await res.json();
      map[r.id] = pages;
    }
    setRolePages(map);
  };

  useEffect(() => { loadData(); }, []);

  const createRole = async () => {
    if (!newRoleName) return;
    const res = await fetch(`${api}/portal/roles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: newRoleName })
    });
    if (res.ok) {
      setNewRoleName('');
      setIsAdding(false);
      loadData();
    }
  };

  const togglePageForRole = async (roleId: number, page: NavItem) => {
    const current = new Set(rolePages[roleId] || []);
    if (current.has(page)) current.delete(page);
    else current.add(page);
    const updated = Array.from(current);
    setRolePages(prev => ({ ...prev, [roleId]: updated }));
    setSaving(true);
    try {
      await fetch(`${api}/portal/roles/${roleId}/pages`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ pages: updated }),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Roles y Permisos</h2>
          <p className="text-gray-500 dark:text-gray-300 text-sm mt-1">Defina qué páginas del panel puede ver cada rol</p>
        </div>
        <div className="flex gap-2">
          {!isAdding ? (
            <button 
              onClick={() => setIsAdding(true)} 
              className="bg-brand-orange hover:bg-orange-500 text-white font-medium rounded-lg text-sm px-4 py-2 flex items-center shadow-md transition-all"
            >
              <Plus size={16} className="mr-2" />
              Nuevo Rol
            </button>
          ) : (
            <div className="flex gap-2 animate-in slide-in-from-right">
               <input 
                 type="text" 
                 placeholder="Nombre del rol" 
                 className="px-3 py-1 border border-gray-300 rounded-lg text-sm"
                 value={newRoleName}
                 onChange={(e) => setNewRoleName(e.target.value)}
               />
               <button onClick={createRole} className="bg-brand-teal text-white px-3 py-1 rounded-lg text-sm">Crear</button>
               <button onClick={() => setIsAdding(false)} className="bg-gray-200 text-gray-600 px-3 py-1 rounded-lg text-sm">X</button>
            </div>
          )}
          <button onClick={loadData} className="bg-white border border-gray-200 text-gray-700 font-medium rounded-lg text-sm px-4 py-2 flex items-center shadow-sm hover:bg-gray-50">
            <RefreshCw size={16} className="mr-2" />
            Recargar
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {roles.map((role) => {
          const pages = rolePages[role.id] || [];
          return (
            <div key={role.id} className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <Shield className="text-brand-teal" size={18} />
                <h3 className="font-semibold text-gray-900">{role.name}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {PAGES.map(pg => {
                  const checked = pages.includes(pg.id);
                  return (
                    <label key={pg.id} className={`inline-flex items-center px-3 py-1.5 rounded-lg border text-sm cursor-pointer transition-all ${
                      checked 
                        ? 'bg-brand-light border-brand-teal text-brand-teal font-medium' 
                        : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                    }`}>
                      <input 
                        type="checkbox" 
                        className="hidden"
                        checked={checked}
                        onChange={() => togglePageForRole(role.id, pg.id)}
                      />
                      {pg.label}
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {saving && <div className="text-sm text-gray-500">Guardando cambios...</div>}
    </div>
  );
};
