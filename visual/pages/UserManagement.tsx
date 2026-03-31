import React, { useEffect, useState } from 'react';
import { Search, Plus, Edit2, Trash2, Mail, CreditCard, Building, User, Lock, ChevronLeft, ChevronRight } from 'lucide-react';
import { User as UserType } from '../types';
import { useNotification } from '../components/NotificationProvider';
import { AdminPasswordResetModal } from '../components/AdminPasswordResetModal';

export const UserManagement: React.FC = () => {
  const { notify } = useNotification();
  const [users, setUsers] = useState<UserType[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [areas, setAreas] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [resettingUser, setResettingUser] = useState<UserType | null>(null);

  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    documentId: '',
    email: '',
    password: '',
    role: 'AGENT',
    areaId: '',
    projectId: ''
  });

  useEffect(() => {
    const handler = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(searchTerm);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchTerm]);

  const getRoleText = (role: string) => {
    return role;
  };

  const fetchMeta = async () => {
    try {
      const token = localStorage.getItem('auth_token') || '';
      const headers = { Authorization: `Bearer ${token}` };
      const [aRes, pRes, rRes, meRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_URL}/portal/areas`, { headers }),
        fetch(`${import.meta.env.VITE_API_URL}/portal/projects`, { headers }),
        fetch(`${import.meta.env.VITE_API_URL}/portal/roles`, { headers }),
        fetch(`${import.meta.env.VITE_API_URL}/portal/me`, { headers })
      ]);
      setAreas(await aRes.json());
      setProjects(await pRes.json());
      const rolesData = await rRes.json();
      setRoles(rolesData);
      const me = await meRes.json();
      const roleNames = (me.roles || []).map((r: any) => String(r).toUpperCase());
      setIsAdmin(roleNames.includes('ADMIN'));
    } catch {
      setIsAdmin(false);
    }
  };

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('auth_token') || '';
      const res = await fetch(`${import.meta.env.VITE_API_URL}/portal/users?page=${page}&limit=10&search=${encodeURIComponent(debouncedSearch)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        setError('No se pudieron cargar los usuarios');
        setLoading(false);
        return;
      }
      const response = await res.json();
      const data = response.data || [];
      setTotalPages(response.meta?.totalPages || 1);

      const mapped: UserType[] = data.map((u: any) => ({
        id: String(u.id),
        documentId: u.documentId || 'N/A',
        name: u.fullName || u.full_name || u.email,
        email: u.email,
        role: (u.roles?.[0] || 'AGENT') as any,
        department: u.area || 'Sin área',
        status: 'offline',
        lastActive: 'N/A',
        connectionTime: '0h 0m',
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(u.fullName || u.email)}&background=random`,
        apps: []
      })) as any;
      (mapped as any).forEach((m: any, idx: number) => {
        m.project = data[idx].project || null;
        m.projectId = data[idx].projectId || data[idx].project_id || null;
        m.areaId = data[idx].areaId || data[idx].area_id || null;
      });
      setUsers(mapped);
    } catch {
      setError('Error de red');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMeta(); }, []);
  useEffect(() => { fetchUsers(); }, [page, debouncedSearch]);

  const handleOpenCreate = () => {
    setEditingId(null);
    const defaultRole = roles.find((r: any) => r.name === 'AGENT')?.name || roles[0]?.name || 'AGENT';
    setFormData({
      name: '',
      documentId: '',
      email: '',
      password: '',
      role: defaultRole,
      areaId: areas[0]?.id ? String(areas[0].id) : '',
      projectId: ''
    });
    setShowModal(true);
  };

  const handleOpenEdit = (user: UserType) => {
    // If user is ADMIN and current user is not ADMIN, prevent editing
    if (user.role.toUpperCase() === 'ADMIN' && !isAdmin) {
      alert('Solo los administradores pueden editar usuarios con rol de Administrador.');
      return;
    }

    setEditingId(user.id);
    const projectId = (user as any).projectId || (user as any).project_id || (projects.find(p => p.name === (user as any).project)?.id) || '';
    setFormData({
      name: user.name,
      documentId: user.documentId,
      email: user.email || '',
      password: '',
      role: user.role,
      areaId: (areas.find(a => a.name === user.department)?.id && String(areas.find(a => a.name === user.department)!.id)) || (user as any).areaId || '',
      projectId: String(projectId)
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Deseas desactivar este usuario?')) return;
    try {
      const token = localStorage.getItem('auth_token') || '';
      const res = await fetch(`${import.meta.env.VITE_API_URL}/portal/users/${id}/deactivate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        alert('No se pudo desactivar el usuario');
        return;
      }
      fetchUsers();
    } catch {
      alert('Error de red');
    }
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.documentId || !formData.email || (!editingId && !formData.password)) {
      alert('Por favor completa los campos obligatorios: Nombre, Documento, Correo y Contraseña.');
      return;
    }
    setSaving(true);
    const token = localStorage.getItem('auth_token') || '';
    const api = import.meta.env.VITE_API_URL as string;
    const toApiRole = (r: string) => String(r).toUpperCase();
    try {
      if (editingId) {
        const payload: any = {
          email: formData.email,
          fullName: formData.name,
          documentId: formData.documentId,
          roles: [toApiRole(formData.role)],
          areaId: formData.areaId || null,
          projectId: formData.projectId || null
        };
        const res = await fetch(`${api}/portal/users/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload)
        });
        if (!res.ok) {
          notify('No se pudo actualizar el usuario', 'error');
          setSaving(false);
          return;
        }
        notify('Usuario actualizado con éxito', 'success');

      } else {
        const password = formData.password!;
        const payload = {
          email: formData.email,
          fullName: formData.name,
          documentId: formData.documentId,
          password,
          roles: [toApiRole(formData.role)],
          areaId: formData.areaId || null,
          projectId: formData.projectId || null
        };
        const res = await fetch(`${api}/portal/users`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(payload)
        });
        if (!res.ok) {
          notify('No se pudo crear el usuario', 'error');
          setSaving(false);
          return;
        }
        notify('Usuario creado con éxito', 'success');

      }
      await fetchUsers();
      setShowModal(false);
    } catch {
      notify('Error de red', 'error');
    } finally {

      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Gestión de Usuarios</h2>
          <p className="text-gray-500 dark:text-gray-300 text-sm mt-1">Crea, edita y gestiona cuentas de usuario y accesos.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="bg-brand-orange hover:bg-orange-500 text-white font-medium rounded-lg text-sm px-4 py-2 flex items-center shadow-md transition-all"
        >
          <Plus size={16} className="mr-2" />
          Crear Nuevo Usuario
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Buscar por nombre o documento..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-teal transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading && (
          <div className="p-4 text-sm text-gray-500">Cargando usuarios...</div>
        )}
        {error && (
          <div className="p-4 text-sm text-red-600 bg-red-50 border-b border-red-200">{error}</div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold">
              <tr>
                <th className="px-6 py-4">Detalles de Usuario</th>
                <th className="px-6 py-4">Contacto</th>
                <th className="px-6 py-4">Rol y Organización</th>
                <th className="px-6 py-4 text-center">Estado</th>
                <th className="px-6 py-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-brand-light flex items-center justify-center text-brand-teal font-bold border border-gray-100">
                        <User size={20} />
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">{user.name}</div>
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                          <CreditCard size={12} /> {user.documentId}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-600 flex items-center gap-2">
                      <Mail size={14} className="text-gray-400" />
                      {user.email || 'no-email@becall.com'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 font-medium">{getRoleText(user.role)}</div>
                    <div className="text-xs text-gray-500 flex items-center gap-1">
                      <Building size={12} /> Área: {user.department}
                    </div>
                    {('project' in (user as any)) && (user as any).project && (
                      <div className="text-xs text-gray-500 flex items-center gap-1">
                        <Building size={12} /> Campaña: {(user as any).project}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                      Cuenta Activa
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setResettingUser(user)}
                        className="p-2 text-gray-400 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                        title="Restablecer Contraseña"
                      >
                        <Lock size={18} />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(user)}
                        className="p-2 text-gray-400 hover:text-brand-teal hover:bg-teal-50 rounded-lg transition-colors"
                        title="Editar Usuario"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(user.id)}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Eliminar Usuario"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    No se encontraron usuarios.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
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

      {/* Create/Edit User Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-800">{editingId ? 'Editar Usuario' : 'Crear Nuevo Usuario'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <span className="text-2xl">&times;</span>
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nombre Completo</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none"
                    placeholder="Juan Perez"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
              </div>
              {!editingId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña Temporal</label>
                  <input
                    type="password"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none"
                    placeholder="Temp123!"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Documento ID</label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="text"
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none"
                    placeholder="12345678"
                    value={formData.documentId}
                    onChange={(e) => setFormData({ ...formData, documentId: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Correo Electrónico</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                  <input
                    type="email"
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none"
                    placeholder="juan.perez@empresa.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Rol</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none bg-white"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                >
                  {roles.map(r => {
                    // Filter ADMIN role if current user is not admin
                    if (r.name.toUpperCase() === 'ADMIN' && !isAdmin) return null;
                    return <option key={r.id} value={r.name}>{r.name}</option>;
                  })}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Área</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  value={formData.areaId}
                  onChange={async (e) => {
                    const areaId = e.target.value;
                    setFormData({ ...formData, areaId, projectId: '' });
                    const token = localStorage.getItem('auth_token') || '';
                    const res = await fetch(`${import.meta.env.VITE_API_URL}/portal/projects?areaId=${areaId}`, {
                      headers: { Authorization: `Bearer ${token}` }
                    });
                    const data = await res.json();
                    setProjects(data);
                  }}
                >
                  <option value="">Selecciona un área</option>
                  {areas.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Campaña</label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white"
                  value={formData.projectId}
                  onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  disabled={!formData.areaId}
                >
                  <option value="">Selecciona una campaña</option>
                  {projects.filter(p => String(p.areaId) === String(formData.areaId)).map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">
                Cancelar
              </button>
              <button onClick={handleSubmit} disabled={saving} className="px-4 py-2 text-sm font-medium text-white bg-brand-teal rounded-lg hover:bg-teal-700 shadow-sm disabled:opacity-70">
                {saving ? 'Guardando...' : editingId ? 'Guardar Cambios' : 'Crear Usuario'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Reset Password Modal */}
      {resettingUser && (
        <AdminPasswordResetModal
          userId={Number(resettingUser.id)}
          userName={resettingUser.name}
          token={localStorage.getItem('auth_token') || ''}
          onClose={() => setResettingUser(null)}
          onSuccess={() => setResettingUser(null)}
          notify={notify}
        />
      )}
    </div>
  );
};
