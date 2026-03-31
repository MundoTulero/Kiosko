import React from 'react';
import { LayoutDashboard, Users, ShieldCheck, BarChart3, Settings, LogOut, FileClock, Grid, Building2, UserCog } from 'lucide-react';
import { NavItem } from '../types';

interface SidebarProps {
  activeTab: NavItem;
  setActiveTab: (tab: NavItem) => void;
  onLogout: () => void;
  allowedPages?: NavItem[];
  collapsed?: boolean;
  onOpenSettings?: () => void;
  branding?: { appName: string; logoUrl?: string };
  showSettings?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, onLogout, allowedPages, collapsed, onOpenSettings, branding, showSettings }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Panel Principal', icon: <LayoutDashboard size={20} /> },
    { id: 'monitoring', label: 'Monitoreo de Usuarios', icon: <Users size={20} /> },
    { id: 'users', label: 'Gestión de Usuarios', icon: <UserCog size={20} /> },
    { id: 'structure', label: 'Organización', icon: <Building2 size={20} /> },
    { id: 'logs', label: 'Registros de Actividad', icon: <FileClock size={20} /> },
    { id: 'apps', label: 'Registro de Apps', icon: <Grid size={20} /> },
    { id: 'access', label: 'Control de Acceso', icon: <ShieldCheck size={20} /> },
    { id: 'roles', label: 'Roles', icon: <ShieldCheck size={20} /> },
    { id: 'analytics', label: 'Analítica de Campañas', icon: <BarChart3 size={20} /> },
  ];

  const visibleItems = allowedPages && allowedPages.length
    ? menuItems.filter(m => (allowedPages as string[]).includes(m.id))
    : menuItems;

  const adminItems = visibleItems.filter(m => ['users', 'access', 'roles', 'structure'].includes(m.id));
  const generalItems = visibleItems.filter(m => !['users', 'access', 'roles', 'structure'].includes(m.id));

  return (
    <aside className={`hidden md:flex ${collapsed ? 'w-20' : 'w-64'} flex-col bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 h-screen fixed left-0 top-0 z-10 transition-all duration-200`}>
      <div className="flex h-20 items-center justify-center border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-2">
          {branding?.logoUrl ? (
            <img src={branding.logoUrl} alt={branding.appName} className="h-8 w-8 object-contain" />
          ) : (
            <span className="text-3xl font-bold text-brand-teal tracking-tighter">be</span>
          )}
          {!collapsed && (
            <span className="text-xl font-bold text-brand-orange tracking-tighter">
              {branding?.appName || 'call'}
            </span>
          )}
        </div>
      </div>

      <nav className={`flex-1 ${collapsed ? 'px-2' : 'px-4'} py-6 space-y-6 overflow-y-auto`}>
        {generalItems.length > 0 && (
          <div className="space-y-2">
            {!collapsed && <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase px-4">General</p>}
            {generalItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as NavItem)}
                title={item.label}
                className={`flex w-full items-center ${collapsed ? 'justify-center px-3' : 'px-4'} py-3 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.id
                    ? 'bg-brand-teal text-white shadow-md'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-brand-teal'
                }`}
              >
                <span className={collapsed ? '' : 'mr-3'}>{item.icon}</span>
                {!collapsed && item.label}
              </button>
            ))}
          </div>
        )}
        {(adminItems.length > 0 || showSettings) && (
          <div className="space-y-2">
            {!collapsed && <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase px-4">Administración</p>}
            {adminItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as NavItem)}
                title={item.label}
                className={`flex w-full items-center ${collapsed ? 'justify-center px-3' : 'px-4'} py-3 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.id
                    ? 'bg-brand-teal text-white shadow-md'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-brand-teal'
                }`}
              >
                <span className={collapsed ? '' : 'mr-3'}>{item.icon}</span>
                {!collapsed && item.label}
              </button>
            ))}
            {showSettings && (
              <button
                onClick={onOpenSettings}
                disabled={!onOpenSettings}
                title="Configuración"
                className={`flex w-full items-center ${collapsed ? 'justify-center px-3' : 'px-4'} py-3 rounded-lg text-sm font-medium transition-colors ${!onOpenSettings ? 'opacity-50 cursor-not-allowed' : ''} text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-brand-teal`}
              >
                <span className={collapsed ? '' : 'mr-3'}><Settings size={20} /></span>
                {!collapsed && 'Configuración'}
              </button>
            )}
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-gray-100 dark:border-gray-800">
        <button 
            onClick={onLogout}
            className={`flex w-full items-center ${collapsed ? 'justify-center px-3' : 'px-4'} py-3 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm font-medium transition-colors mt-1`}
            title="Cerrar Sesión"
        >
            <LogOut size={20} className={collapsed ? '' : 'mr-3'} />
            {!collapsed && 'Cerrar Sesión'}
        </button>
      </div>
    </aside>
  );
};
