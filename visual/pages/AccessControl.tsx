import React, { useEffect, useState } from 'react';
import { Shield, RefreshCw, Search, ChevronLeft, ChevronRight } from 'lucide-react';

export const AccessControl: React.FC = () => {
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string; role: string; avatar: string; department: string }>>([]);
  const [roles, setRoles] = useState<Array<{ id: number; name: string }>>([]);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const token = typeof window !== 'undefined' ? (localStorage.getItem('auth_token') || '') : '';
  const api = import.meta.env.VITE_API_URL as string;

  useEffect(() => {
    const handler = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchTerm);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const loadData = async () => {
    const headers = { Authorization: `Bearer ${token}` };
    // Fetch users with pagination and search
    const uRes = await fetch(`${api}/portal/users?page=${page}&limit=10&search=${encodeURIComponent(debouncedSearch)}`, { headers });
    const uData = await uRes.json();
    
    // Fetch roles only once if empty
    if (roles.length === 0) {
      const rRes = await fetch(`${api}/portal/roles`, { headers });
      const rData = await rRes.json();
      setRoles(rData);
    }

    if (uData.data) {
      setUsers(
        uData.data.map((u: any) => ({
          id: String(u.id),
          name: u.fullName || u.email,
          email: u.email,
          role: (u.roles?.[0] || 'AGENT'),
          avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(u.fullName || u.email)}&background=random`,
          department: u.area || 'General',
        }))
      );
      setTotalPages(uData.meta.totalPages);
    } else {
      // Fallback if backend not ready or different format
       setUsers([]);
    }
  };

  useEffect(() => { loadData(); }, [page, debouncedSearch]);

  const findRoleIdByName = (name: string) => {
    const r = roles.find(x => x.name.toUpperCase() === name.toUpperCase());
    return r?.id;
  };

  const handleRoleChange = async (userId: string, roleName: string) => {
    setSaving(true);
    try {
      const role = roles.find(r => r.name.toUpperCase() === roleName.toUpperCase());
      if (!role) return;
      await fetch(`${api}/portal/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ roles: [role.name.toUpperCase()] }),
      });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: role.name } : u));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
            <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Control de Acceso</h2>
            <p className="text-gray-500 dark:text-gray-300 text-sm mt-1">Asigne roles a usuarios; permisos por rol se manejan en “Roles”</p>
        </div>
        <div className="flex gap-2">
            <button onClick={() => loadData()} className="bg-white border border-gray-200 text-gray-700 font-medium rounded-lg text-sm px-4 py-2 flex items-center shadow-sm hover:bg-gray-50">
                <RefreshCw size={16} className="mr-2" />
                Recargar
            </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Buscar por nombre o correo..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-teal transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {users.map((user) => (
            <div key={user.id} className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
                <div className="flex items-center gap-4 w-full lg:w-1/4">
                    <img src={user.avatar} alt={user.name} className="w-12 h-12 rounded-full object-cover" />
                    <div>
                        <h3 className="font-semibold text-gray-900">{user.name}</h3>
                        <p className="text-sm text-gray-500">{user.department}</p>
                    </div>
                </div>

                <div className="w-full lg:w-1/4">
                    <label className="block text-xs font-medium text-gray-500 uppercase mb-1">Asignación de Rol</label>
                    <div className="relative">
                        <Shield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                        <select 
                            value={user.role}
                            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm bg-gray-50 focus:ring-2 focus:ring-brand-teal focus:bg-white transition-all appearance-none cursor-pointer"
                            onChange={(e) => handleRoleChange(user.id, e.target.value)}
                        >
                            {roles.map(r => (
                              <option key={r.id} value={r.name}>{r.name}</option>
                            ))}
                        </select>
                    </div>
                </div>

            </div>
          ))}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 rounded-lg shadow-sm">
          <div className="flex flex-1 justify-between sm:hidden">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Anterior
            </button>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Página <span className="font-medium">{page}</span> de <span className="font-medium">{totalPages}</span>
              </p>
            </div>
            <div>
              <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                >
                  <span className="sr-only">Anterior</span>
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                >
                  <span className="sr-only">Siguiente</span>
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
