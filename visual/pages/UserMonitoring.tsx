import React, { useState, useEffect, useRef } from 'react';
import { Search, Filter, MoreHorizontal, Clock, AlertCircle, CheckCircle2, User as UserIcon, Monitor, MessageSquare, X, Send } from 'lucide-react';
import { io, Socket } from 'socket.io-client';

export const UserMonitoring: React.FC = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Monitoring State
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [showMonitorModal, setShowMonitorModal] = useState(false);
    const [screenFrame, setScreenFrame] = useState<string | null>(null);
    const [chatMessages, setChatMessages] = useState<any[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const socketRef = useRef<Socket | null>(null);
    const chatEndRef = useRef<HTMLDivElement>(null);

    const fetchUsers = async () => {
        try {
            const token = localStorage.getItem('auth_token') || '';
            const params = new URLSearchParams();
            if (searchTerm) params.append('search', searchTerm);

            const res = await fetch(`${import.meta.env.VITE_API_URL}/portal/dashboard/monitoring?${params.toString()}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setUsers(data);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        // Initialize Socket.io
        const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:4000');
        socketRef.current = socket;

        socket.on('screen-update', (frame: string) => {
            setScreenFrame(frame);
        });

        socket.on('new-chat-message', (msg: any) => {
            setChatMessages(prev => [...prev, msg]);
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    useEffect(() => {
        const timeout = setTimeout(() => {
            fetchUsers();
        }, 500); // Debounce search
        return () => clearTimeout(timeout);
    }, [searchTerm]);

    // Poll for updates every 10 seconds
    useEffect(() => {
        const interval = setInterval(fetchUsers, 10000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages]);

    const startMonitoring = (user: any) => {
        if (!user.kioskUserId) {
            alert("Este usuario no tiene una sesión de Kiosco vinculada.");
            return;
        }
        setSelectedUser(user);
        setChatMessages([]);
        setScreenFrame(null);
        setShowMonitorModal(true);

        socketRef.current?.emit('join-room', user.kioskUserId);
        socketRef.current?.emit('start-monitoring', user.kioskUserId);
    };

    const stopMonitoring = () => {
        if (selectedUser && selectedUser.kioskUserId) {
            socketRef.current?.emit('stop-monitoring', selectedUser.kioskUserId);
        }
        setShowMonitorModal(false);
        setSelectedUser(null);
    };

    const sendMessage = () => {
        if (!newMessage.trim() || !selectedUser || !selectedUser.kioskUserId) return;

        const msgData = {
            userId: selectedUser.kioskUserId,
            message: newMessage,
            fromAdmin: true
        };

        socketRef.current?.emit('chat-message', msgData);
        setChatMessages(prev => [...prev, { ...msgData, timestamp: new Date() }]);
        setNewMessage('');
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'online': return 'bg-green-100 text-green-700';
            case 'break': return 'bg-yellow-100 text-yellow-700';
            case 'meeting': return 'bg-red-100 text-red-700';
            case 'ready': return 'bg-blue-100 text-blue-700';
            case 'lunch': return 'bg-orange-100 text-orange-700';
            case 'bath': return 'bg-purple-100 text-purple-700';
            case 'training': return 'bg-indigo-100 text-indigo-700';
            case 'offline': return 'bg-gray-100 text-gray-700';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

    const getStatusText = (status: string) => {
        switch (status) {
            case 'online': return 'Conectado';
            case 'break': return 'Descanso';
            case 'meeting': return 'Reunión';
            case 'ready': return 'Listo';
            case 'lunch': return 'Almuerzo';
            case 'bath': return 'Baño';
            case 'training': return 'Formación';
            case 'offline': return 'Desconectado';
            default: return status;
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'online':
            case 'ready':
                return <CheckCircle2 size={14} className="mr-1" />;
            case 'break':
            case 'lunch':
            case 'bath':
                return <Clock size={14} className="mr-1" />;
            case 'meeting':
            case 'training':
                return <AlertCircle size={14} className="mr-1" />;
            default: return null;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Monitoreo de Usuarios</h2>
                    <p className="text-gray-500 dark:text-gray-300 text-sm mt-1">Estado en tiempo real de todos los empleados registrados</p>
                </div>
                <div className="flex gap-2">
                    <button className="bg-white border border-gray-200 text-gray-700 font-medium rounded-lg text-sm px-4 py-2 flex items-center shadow-sm hover:bg-gray-50">
                        <Filter size={16} className="mr-2" />
                        Filtrar Estado
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                        <input
                            type="text"
                            placeholder="Buscar por nombre o departamento..."
                            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-transparent transition-all"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 text-gray-600 text-xs uppercase font-semibold">
                            <tr>
                                <th className="px-6 py-4">Empleado</th>
                                <th className="px-6 py-4">Departamento/Proyecto</th>
                                <th className="px-6 py-4">Rol</th>
                                <th className="px-6 py-4">Estado</th>
                                <th className="px-6 py-4">Tiempo Estado</th>
                                <th className="px-6 py-4 text-right">Monitoreo</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {users.map((user) => (
                                <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-brand-light flex items-center justify-center text-brand-teal font-bold text-xs">
                                                <UserIcon size={16} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-medium text-gray-900">{user.name}</p>
                                                <p className="text-xs text-gray-500">{user.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-600">
                                        <div className="flex flex-col">
                                            <span>{user.department}</span>
                                            <span className="text-xs text-gray-400">{user.project}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-600">
                                            {user.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusColor(user.status)}`}>
                                            {getStatusIcon(user.status)}
                                            {getStatusText(user.status)}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-600 font-mono">
                                        {user.connectionTime}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                onClick={() => startMonitoring(user)}
                                                disabled={user.status === 'offline'}
                                                className={`p-2 rounded-lg transition-all ${user.status === 'offline'
                                                        ? 'text-gray-200 cursor-not-allowed'
                                                        : 'text-gray-400 hover:text-brand-teal hover:bg-brand-light'
                                                    }`}
                                                title={user.status === 'offline' ? "Usuario desconectado" : "Ver Pantalla y Chat"}
                                            >
                                                <Monitor size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {users.length === 0 && !loading && (
                                <tr>
                                    <td colSpan={6} className="px-6 py-10 text-center text-gray-500">
                                        No se encontraron usuarios.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Monitor Modal */}
            {showMonitorModal && selectedUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center justify-between p-4 border-b">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-brand-light flex items-center justify-center text-brand-teal font-bold">
                                    <UserIcon size={20} />
                                </div>
                                <div>
                                    <h3 className="font-bold text-gray-900">{selectedUser.name}</h3>
                                    <p className="text-xs text-brand-teal flex items-center">
                                        <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
                                        Monitoreo Activo - {selectedUser.hostname} ({selectedUser.ipAddress})
                                    </p>
                                    <p className="text-[10px] text-gray-400 mt-0.5">
                                        MAC: {selectedUser.macAddress}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={stopMonitoring}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400"
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div className="flex-1 flex overflow-hidden">
                            {/* Screen View */}
                            <div className="flex-[2] bg-gray-900 flex items-center justify-center p-4 overflow-hidden">
                                {screenFrame ? (
                                    <img
                                        src={`data:image/jpeg;base64,${screenFrame}`}
                                        alt="User Screen"
                                        className="max-w-full max-h-full object-contain shadow-lg rounded"
                                    />
                                ) : (
                                    <div className="text-center text-gray-500">
                                        <Monitor size={48} className="mx-auto mb-4 opacity-20" />
                                        <p>Esperando señal de pantalla...</p>
                                        <p className="text-xs mt-2">Asegúrese de que el Kiosco esté abierto en el equipo del usuario</p>
                                    </div>
                                )}
                            </div>

                            {/* Chat View */}
                            <div className="flex-1 border-l flex flex-col bg-gray-50">
                                <div className="p-3 bg-white border-b flex items-center gap-2">
                                    <MessageSquare size={18} className="text-brand-teal" />
                                    <span className="font-semibold text-sm">Chat en Vivo</span>
                                </div>

                                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                    {chatMessages.map((msg, i) => (
                                        <div key={i} className={`flex ${msg.fromAdmin ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`max-w-[85%] p-3 rounded-2xl text-sm shadow-sm ${msg.fromAdmin
                                                ? 'bg-brand-teal text-white rounded-tr-none'
                                                : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
                                                }`}>
                                                <p>{msg.message}</p>
                                                <p className={`text-[10px] mt-1 opacity-70 ${msg.fromAdmin ? 'text-right' : ''}`}>
                                                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                    {chatMessages.length === 0 && (
                                        <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-2 opacity-50">
                                            <MessageSquare size={32} />
                                            <p className="text-xs">No hay mensajes anteriores</p>
                                        </div>
                                    )}
                                    <div ref={chatEndRef} />
                                </div>

                                <div className="p-4 bg-white border-t">
                                    <div className="relative">
                                        <input
                                            type="text"
                                            placeholder="Escribe un mensaje..."
                                            className="w-full pl-4 pr-12 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-brand-teal transition-all text-sm"
                                            value={newMessage}
                                            onChange={(e) => setNewMessage(e.target.value)}
                                            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                                        />
                                        <button
                                            onClick={sendMessage}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-brand-teal text-white rounded-lg hover:bg-teal-600 transition-all shadow-md"
                                        >
                                            <Send size={18} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
