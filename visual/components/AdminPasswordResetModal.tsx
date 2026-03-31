import React, { useState } from 'react';
import { Lock, AlertCircle, CheckCircle2, XCircle, X } from 'lucide-react';

interface AdminPasswordResetModalProps {
    userId: number;
    userName: string;
    onClose: () => void;
    onSuccess: () => void;
    token: string;
    notify: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminPasswordResetModal: React.FC<AdminPasswordResetModalProps> = ({
    userId, userName, onClose, onSuccess, token, notify
}) => {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const validateRequirements = (pwd: string) => {
        return {
            length: pwd.length >= 14,
            upper: /[A-Z]/.test(pwd),
            lower: /[a-z]/.test(pwd),
            number: /[0-9]/.test(pwd),
            special: /[!@#$%^&*(),.?":{}|<>]/.test(pwd),
        };
    };

    const reqs = validateRequirements(newPassword);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (newPassword !== confirmPassword) {
            setError('Las contraseñas no coinciden');
            return;
        }

        if (!Object.values(reqs).every(Boolean)) {
            setError('La contraseña no cumple con todos los requisitos');
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL}/auth/reset-password/${userId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ newPassword })
            });

            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'Error al restablecer la contraseña');
                notify(data.error || 'Error al restablecer la contraseña', 'error');
            } else {
                notify('Contraseña restablecida con éxito. El usuario deberá cambiarla al ingresar.', 'success');
                onSuccess();
            }
        } catch (err) {
            setError('Error de conexión');
            notify('Error de conexión', 'error');
        } finally {
            setLoading(false);
        }
    };

    const Requirement = ({ label, met }: { label: string; met: boolean }) => (
        <div className={`flex items-center gap-2 text-xs ${met ? 'text-green-600' : 'text-gray-400'}`}>
            {met ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
            <span>{label}</span>
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-[70] flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-300">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                    <div className="flex items-center gap-2 text-brand-orange">
                        <Lock size={20} />
                        <h3 className="font-bold text-gray-800">Restablecer Contraseña</h3>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6 border-b border-orange-50 bg-orange-50/30">
                    <p className="text-sm text-gray-600">
                        Estás restableciendo la contraseña para: <span className="font-bold text-gray-900">{userName}</span>
                    </p>
                    <p className="text-xs text-orange-600 mt-1 italic">
                        El usuario será obligado a cambiar esta contraseña en su próximo inicio de sesión.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {error && (
                        <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm border border-red-100">
                            <AlertCircle size={18} />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Nueva Contraseña</label>
                            <input
                                type="password"
                                required
                                autoFocus
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none transition-all"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-4 bg-gray-50 rounded-xl border border-gray-100">
                            <Requirement label="Mínimo 14 caracteres" met={reqs.length} />
                            <Requirement label="Una mayúscula" met={reqs.upper} />
                            <Requirement label="Una minúscula" met={reqs.lower} />
                            <Requirement label="Un número" met={reqs.number} />
                            <Requirement label="Carácter especial" met={reqs.special} />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Confirmar Nueva Contraseña</label>
                            <input
                                type="password"
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-brand-teal focus:border-transparent outline-none transition-all"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 font-medium rounded-lg hover:bg-gray-50 transition-all"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-[2] bg-brand-orange hover:bg-orange-600 text-white font-bold py-2 rounded-lg shadow-lg transition-all transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70"
                        >
                            {loading ? 'Procesando...' : 'Restablecer'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
