import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X, AlertTriangle } from 'lucide-react';

type NotificationType = 'success' | 'error' | 'info' | 'warning';

interface Notification {
    id: string;
    type: NotificationType;
    message: string;
}

interface NotificationContextType {
    notify: (message: string, type?: NotificationType) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotification = () => {
    const context = useContext(NotificationContext);
    if (!context) throw new Error('useNotification must be used within NotificationProvider');
    return context;
};

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [notifications, setNotifications] = useState<Notification[]>([]);

    const notify = useCallback((message: string, type: NotificationType = 'success') => {
        const id = Math.random().toString(36).substring(2, 9);
        setNotifications((prev) => [...prev, { id, type, message }]);
        setTimeout(() => {
            setNotifications((prev) => prev.filter((n) => n.id !== id));
        }, 5000);
    }, []);

    const remove = (id: string) => {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
    };

    return (
        <NotificationContext.Provider value={{ notify }}>
            {children}
            <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none">
                {notifications.map((n) => (
                    <div
                        key={n.id}
                        className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl border animate-in slide-in-from-right-full duration-300 min-w-[300px] max-w-md ${n.type === 'success' ? 'bg-white border-green-100 text-green-800' :
                                n.type === 'error' ? 'bg-white border-red-100 text-red-800' :
                                    n.type === 'warning' ? 'bg-white border-orange-100 text-orange-800' :
                                        'bg-white border-blue-100 text-blue-800'
                            }`}
                    >
                        <div className={`p-2 rounded-full ${n.type === 'success' ? 'bg-green-50 text-green-600' :
                                n.type === 'error' ? 'bg-red-50 text-red-600' :
                                    n.type === 'warning' ? 'bg-orange-50 text-orange-600' :
                                        'bg-blue-50 text-blue-600'
                            }`}>
                            {n.type === 'success' && <CheckCircle2 size={20} />}
                            {n.type === 'error' && <AlertCircle size={20} />}
                            {n.type === 'warning' && <AlertTriangle size={20} />}
                            {n.type === 'info' && <Info size={20} />}
                        </div>
                        <div className="flex-1">
                            <p className="text-sm font-semibold">{n.message}</p>
                        </div>
                        <button
                            onClick={() => remove(n.id)}
                            className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>
                ))}
            </div>
        </NotificationContext.Provider>
    );
};
