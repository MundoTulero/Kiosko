import React, { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Menu, Bell, User, ChevronLeft, ChevronRight, Sun, Moon } from 'lucide-react';
import { NavItem } from './types';
import { Dashboard } from './pages/Dashboard';
import { UserMonitoring } from './pages/UserMonitoring';
import { AccessControl } from './pages/AccessControl';
import { CampaignAnalytics } from './pages/CampaignAnalytics';
import { UserLogs } from './pages/UserLogs';
import { AppRegistry } from './pages/AppRegistry';
import { Structure } from './pages/Structure';
import { UserManagement } from './pages/UserManagement';
import { Profile } from './pages/Profile';
import { Login } from './pages/Login';
import { RolePermissions } from './pages/RolePermissions';

import { PasswordChangeModal } from './components/PasswordChangeModal';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [requirePasswordChange, setRequirePasswordChange] = useState(false);
  const [activeTab, setActiveTab] = useState<NavItem>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [allowedPages, setAllowedPages] = useState<NavItem[] | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [settingsAllowed, setSettingsAllowed] = useState(false);
  const [settings, setSettings] = useState({
    appName: 'BeCall',
    loginSubtitle: 'Portal de Gestión de Personal',
    logoUrl: '',
    faviconUrl: '',
    theme: 'light'
  });
  const [settingsDraft, setSettingsDraft] = useState(settings);

  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    const savedUser = localStorage.getItem('auth_user');
    const savedSettings = localStorage.getItem('app_settings');
    if (token && savedUser) {
      setIsAuthenticated(true);
      setUser(JSON.parse(savedUser));
    }
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings({ ...settings, ...parsed });
        setSettingsDraft({ ...settings, ...parsed });
      } catch {
        setSettingsDraft(settings);
      }
    }
    setIsInitializing(false);
  }, []);

  const handleLogin = (data: { token: string; user: any; requirePasswordChange?: boolean }) => {
    localStorage.setItem('auth_token', data.token);
    localStorage.setItem('auth_user', JSON.stringify(data.user));
    setUser(data.user);
    setIsAuthenticated(true);
    if (data.requirePasswordChange) {
      setRequirePasswordChange(true);
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    const apply = (theme: string) => {
      const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', isDark);
    };
    apply(settings.theme);
    let media: MediaQueryList | null = null;
    const listener = () => apply(settings.theme);
    if (settings.theme === 'system') {
      media = window.matchMedia('(prefers-color-scheme: dark)');
      media.addEventListener('change', listener);
    }
    return () => {
      if (media) media.removeEventListener('change', listener);
    };
  }, [settings.theme]);

  useEffect(() => {
    const title = `${settings.appName} - ${getPageTitle(activeTab)}`;
    document.title = title;
    const favicon = settings.faviconUrl;
    const link = document.getElementById('app-favicon') as HTMLLinkElement | null;
    if (link && favicon) link.href = favicon;
  }, [settings.appName, settings.faviconUrl, activeTab]);

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setIsAuthenticated(false);
    setUser(null);
    setRequirePasswordChange(false);
    setActiveTab('dashboard');
  };

  useEffect(() => {
    const loadPermissions = async () => {
      if (!isAuthenticated) return;
      try {
        const token = localStorage.getItem('auth_token') || '';
        const res = await fetch(`${import.meta.env.VITE_API_URL}/portal/me/pages`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!res.ok) {
          if (res.status === 401) handleLogout();
          setAllowedPages(null);
          return;
        }
        const pages = await res.json();
        setAllowedPages(pages as NavItem[]);
        if (pages.length && !pages.includes(activeTab)) {
          setActiveTab(pages[0]);
        }
        setSettingsAllowed(pages.includes('roles'));
      } catch {
        setAllowedPages(null);
        setSettingsAllowed(false);
      }
    };
    loadPermissions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard />;
      case 'monitoring': return <UserMonitoring />;
      case 'logs': return <UserLogs />;
      case 'apps': return <AppRegistry />;
      case 'structure': return <Structure />;
      case 'users': return <UserManagement />;
      case 'profile': return <Profile user={user} />;
      case 'access': return <AccessControl />;
      case 'roles': return <RolePermissions />;
      case 'analytics': return <CampaignAnalytics />;
      default: return <Dashboard />;
    }
  };

  const getPageTitle = (tab: NavItem) => {
    const titles: Record<NavItem, string> = {
      dashboard: 'Panel Principal',
      monitoring: 'Monitoreo de Usuarios',
      logs: 'Registros de Actividad',
      apps: 'Registro de Aplicaciones',
      structure: 'Estructura Organizacional',
      users: 'Gestión de Usuarios',
      profile: 'Mi Perfil',
      access: 'Control de Acceso',
      analytics: 'Analítica de Campañas',
      roles: 'Gestión de Roles'
    };
    return titles[tab];
  };

  if (isInitializing) {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50 text-gray-500">Cargando...</div>;
  }

  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} appName={settings.appName} loginSubtitle={settings.loginSubtitle} logoUrl={settings.logoUrl} />;
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      {requirePasswordChange && (
        <PasswordChangeModal
          token={localStorage.getItem('auth_token') || ''}
          onSuccess={() => setRequirePasswordChange(false)}
        />
      )}

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black bg-opacity-50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}

      {/* Sidebar - responsive container */}
      <div className={`fixed inset-y-0 left-0 z-30 transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:inset-auto md:transform-none ${sidebarOpen ? 'translate-x-0 transform' : '-translate-x-full transform'}`}>
        <Sidebar
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setActiveTab(tab);
            setSidebarOpen(false);
          }}
          onLogout={handleLogout}
          allowedPages={allowedPages || undefined}
          collapsed={sidebarCollapsed}
          onOpenSettings={settingsAllowed ? () => {
            setSettingsDraft(settings);
            setSettingsOpen(true);
          } : undefined}
          branding={{ appName: settings.appName, logoUrl: settings.logoUrl }}
          showSettings={settingsAllowed}
        />
      </div>

      <div className={`flex-1 ${sidebarCollapsed ? 'md:ml-20' : 'md:ml-64'} flex flex-col min-h-screen transition-all duration-200 bg-gray-50 text-gray-900 dark:bg-gray-900 dark:text-gray-100`}>
        {/* Header */}
        <header className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 h-20 px-6 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button
              className="md:hidden text-gray-500 hover:text-gray-700"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              <Menu size={24} />
            </button>
            <button
              className="hidden md:inline-flex text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-white"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            >
              {sidebarCollapsed ? <ChevronRight size={24} /> : <ChevronLeft size={24} />}
            </button>
            <h1 className="text-xl font-semibold text-gray-800 dark:text-gray-100 capitalize hidden sm:block">
              {getPageTitle(activeTab)}
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative">
              <button
                onClick={() => setThemeOpen(!themeOpen)}
                className="relative p-2 text-gray-400 dark:text-gray-300 hover:text-brand-teal transition-colors"
                title="Tema"
              >
                {settings.theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
              </button>
              {themeOpen && (
                <div className="absolute right-0 mt-2 w-36 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-lg z-50">
                  {['light', 'dark', 'system'].map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        setSettings({ ...settings, theme: t });
                        localStorage.setItem('app_settings', JSON.stringify({ ...settings, theme: t }));
                        setThemeOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-sm ${settings.theme === t ? 'text-brand-teal' : 'text-gray-600 dark:text-gray-300'} hover:bg-gray-50 dark:hover:bg-gray-800`}
                    >
                      {t === 'light' ? 'Claro' : t === 'dark' ? 'Oscuro' : 'Sistema'}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button className="relative p-2 text-gray-400 dark:text-gray-300 hover:text-brand-teal transition-colors">
              <Bell size={22} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
            <div className="h-8 w-px bg-gray-200 dark:bg-gray-700 mx-1"></div>
            <div
              className="flex items-center gap-3 cursor-pointer group"
              onClick={() => setActiveTab('profile')}
            >
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100 group-hover:text-brand-teal transition-colors">
                  {user?.fullName || 'Usuario'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">{user?.email || 'Sesión Activa'}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-brand-light flex items-center justify-center border border-gray-200 dark:border-gray-700 group-hover:ring-2 group-hover:ring-brand-teal transition-all">
                <User size={20} className="text-brand-teal" />
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            {renderContent()}
          </div>
        </main>
      </div >
      {settingsOpen && settingsAllowed && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">Configuración</h3>
              <button onClick={() => setSettingsOpen(false)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">×</button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Nombre de la aplicación</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
                  value={settingsDraft.appName}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, appName: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">Texto del login</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
                  value={settingsDraft.loginSubtitle}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, loginSubtitle: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">URL del logo</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
                  value={settingsDraft.logoUrl}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, logoUrl: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1">URL del ícono</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
                  value={settingsDraft.faviconUrl}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, faviconUrl: e.target.value })}
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800 flex justify-end gap-3 border-t border-gray-100 dark:border-gray-800">
              <button onClick={() => setSettingsOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                Cancelar
              </button>
              <button
                onClick={() => {
                  setSettings(settingsDraft);
                  localStorage.setItem('app_settings', JSON.stringify(settingsDraft));
                  setSettingsOpen(false);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-brand-teal rounded-lg hover:bg-teal-700 shadow-sm"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div >
  );
}

export default App;
