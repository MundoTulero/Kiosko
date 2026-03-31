import React from 'react';
import { User, Lock, Key, Mail, Shield, Building } from 'lucide-react';

interface ProfileProps {
    user: {
        id: number;
        email: string;
        fullName: string;
        areaName?: string;
        projectName?: string;
    } | null;
}

export const Profile: React.FC<ProfileProps> = ({ user }) => {
    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Mi Perfil</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* User Card */}
                <div className="md:col-span-1">
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 text-center">
                        <div className="w-24 h-24 mx-auto bg-brand-light rounded-full mb-4 flex items-center justify-center border-2 border-brand-teal">
                            <User size={48} className="text-brand-teal" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900">{user?.fullName || 'Cargando...'}</h3>
                        <p className="text-sm text-gray-500 mb-4">Colaborador BeCall</p>

                        <div className="space-y-3 text-left border-t border-gray-100 pt-4">
                            <div className="flex items-center gap-3 text-sm text-gray-600">
                                <Mail size={16} className="text-gray-400" />
                                <span className="truncate" title={user?.email}>{user?.email || '-'}</span>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-gray-600">
                                <Shield size={16} className="text-gray-400" />
                                <span>{user?.areaName || 'Sin Área'}</span>
                            </div>
                            <div className="flex items-center gap-3 text-sm text-gray-600">
                                <Building size={16} className="text-gray-400" />
                                <span>{user?.projectName || 'Sin Proyecto'}</span>
                            </div>
                        </div>
                    </div>
                </div>



                {/* Password Change Form */}
                <div className="md:col-span-2">
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                        <h3 className="text-lg font-bold text-gray-800 mb-1 flex items-center gap-2">
                            <Lock size={20} className="text-brand-teal" />
                            Configuración de Seguridad
                        </h3>
                        <p className="text-gray-500 text-sm mb-6">Actualiza tu contraseña para mantener tu cuenta segura.</p>

                        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña Actual</label>
                                <div className="relative">
                                    <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                    <input
                                        type="password"
                                        className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none transition-all"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Nueva Contraseña</label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                        <input
                                            type="password"
                                            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none transition-all"
                                            placeholder="••••••••"
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar Contraseña</label>
                                    <div className="relative">
                                        <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                                        <input
                                            type="password"
                                            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none transition-all"
                                            placeholder="••••••••"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 flex justify-end">
                                <button className="bg-brand-teal hover:bg-teal-700 text-white font-medium rounded-lg text-sm px-6 py-2.5 shadow-md transition-all">
                                    Actualizar Contraseña
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};
