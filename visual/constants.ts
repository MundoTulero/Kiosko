import { User, Campaign, AppAccess, UserLog, RegisteredApp, Area, Project } from './types';

export const MOCK_USERS: User[] = [
  {
    id: 'u1',
    documentId: '1098234567',
    name: 'Sarah Miller',
    email: 'sarah.miller@becall.com',
    role: 'Manager',
    department: 'Ingeniería',
    status: 'online',
    lastActive: 'Ahora mismo',
    connectionTime: '6h 45m',
    avatar: 'https://picsum.photos/seed/sarah/200',
    apps: ['salesforce', 'jira', 'slack']
  },
  {
    id: 'u2',
    documentId: '9876543210',
    name: 'James Doe',
    email: 'james.doe@becall.com',
    role: 'Agent',
    department: 'Ventas',
    status: 'break',
    lastActive: 'Hace 15m',
    connectionTime: '4h 12m',
    avatar: 'https://picsum.photos/seed/james/200',
    apps: ['salesforce', 'slack']
  },
  {
    id: 'u3',
    documentId: '1122334455',
    name: 'Ana Lopez',
    email: 'ana.lopez@becall.com',
    role: 'Admin',
    department: 'RRHH',
    status: 'meeting',
    lastActive: 'Hace 5m',
    connectionTime: '7h 05m',
    avatar: 'https://picsum.photos/seed/ana/200',
    apps: ['workday', 'slack', 'jira', 'zoom']
  },
  {
    id: 'u4',
    documentId: '5566778899',
    name: 'Michael King',
    email: 'michael.king@becall.com',
    role: 'Agent',
    department: 'Marketing',
    status: 'offline',
    lastActive: 'Hace 2h',
    connectionTime: '0h 00m',
    avatar: 'https://picsum.photos/seed/mike/200',
    apps: ['hubspot', 'slack']
  },
  {
    id: 'u5',
    documentId: '9988776655',
    name: 'Emily Chen',
    email: 'emily.chen@becall.com',
    role: 'Agent',
    department: 'Soporte',
    status: 'online',
    lastActive: 'Ahora mismo',
    connectionTime: '5h 30m',
    avatar: 'https://picsum.photos/seed/emily/200',
    apps: ['zendesk', 'slack']
  }
];

export const MOCK_AREAS: Area[] = [
  { id: 'a1', name: 'Ingeniería', description: 'Desarrollo de software e infraestructura TI', manager: 'Sarah Miller', employeeCount: 12 },
  { id: 'a2', name: 'Ventas', description: 'Equipos de ventas entrantes y salientes', manager: 'Roberto Gomez', employeeCount: 24 },
  { id: 'a3', name: 'Marketing', description: 'Marketing digital y reconocimiento de marca', manager: 'Lisa Ray', employeeCount: 8 },
  { id: 'a4', name: 'Soporte', description: 'Éxito del cliente y soporte técnico', manager: 'David Chen', employeeCount: 18 },
  { id: 'a5', name: 'RRHH', description: 'Recursos humanos y reclutamiento', manager: 'Ana Lopez', employeeCount: 4 },
];

export const MOCK_PROJECTS: Project[] = [
  { id: 'p1', name: 'Campaña Q4', areaId: 'a2', status: 'Active', description: 'Impulso de ventas de fin de año' },
  { id: 'p2', name: 'Migración de Plataforma', areaId: 'a1', status: 'Active', description: 'Mover sistemas heredados a la nube' },
  { id: 'p3', name: 'Renovación de Marca', areaId: 'a3', status: 'Planned', description: 'Lanzamiento de nuevo logo y web' },
  { id: 'p4', name: 'Bot IA Soporte', areaId: 'a4', status: 'Archived', description: 'Prueba de sistema de respuesta automática' },
];

export const MOCK_CAMPAIGNS: Campaign[] = [
  { id: 'c1', name: 'Alcance Q4', status: 'Active', totalCalls: 1240, answerRate: 45, avgDuration: '3m 12s' },
  { id: 'c2', name: 'Retención', status: 'Active', totalCalls: 850, answerRate: 62, avgDuration: '5m 45s' },
  { id: 'c3', name: 'Lanzamiento Producto', status: 'Paused', totalCalls: 3200, answerRate: 28, avgDuration: '1m 30s' },
  { id: 'c4', name: 'Encuesta Feedback', status: 'Completed', totalCalls: 500, answerRate: 15, avgDuration: '2m 10s' },
];

export const AVAILABLE_APPS: AppAccess[] = [
  { id: 'salesforce', name: 'Salesforce', icon: 'cloud' },
  { id: 'jira', name: 'Jira', icon: 'list' },
  { id: 'slack', name: 'Slack', icon: 'message-circle' },
  { id: 'hubspot', name: 'HubSpot', icon: 'target' },
  { id: 'zendesk', name: 'Zendesk', icon: 'life-buoy' },
];

export const MOCK_LOGS: UserLog[] = [
  { id: 'l1', userId: 'u1', userName: 'Sarah Miller', documentId: '1098234567', timestamp: '2023-10-24 08:00:00', action: 'Login', details: 'Inicio de sesión vía SSO', status: 'online' },
  { id: 'l2', userId: 'u1', userName: 'Sarah Miller', documentId: '1098234567', timestamp: '2023-10-24 10:15:00', action: 'App Usage', details: 'Abrió Jira', status: 'online' },
  { id: 'l3', userId: 'u2', userName: 'James Doe', documentId: '9876543210', timestamp: '2023-10-24 09:30:00', action: 'Login', details: 'Inicio de sesión', status: 'online' },
  { id: 'l4', userId: 'u2', userName: 'James Doe', documentId: '9876543210', timestamp: '2023-10-24 12:00:00', action: 'Status Change', details: 'Cambió estado a Descanso', status: 'break' },
  { id: 'l5', userId: 'u3', userName: 'Ana Lopez', documentId: '1122334455', timestamp: '2023-10-24 08:05:00', action: 'Login', details: 'Inicio de sesión', status: 'online' },
  { id: 'l6', userId: 'u4', userName: 'Michael King', documentId: '5566778899', timestamp: '2023-10-23 18:00:00', action: 'Logout', details: 'Cierre de sesión', status: 'offline' },
  { id: 'l7', userId: 'u5', userName: 'Emily Chen', documentId: '9988776655', timestamp: '2023-10-24 08:30:00', action: 'Login', details: 'Inicio de sesión', status: 'online' },
  { id: 'l8', userId: 'u5', userName: 'Emily Chen', documentId: '9988776655', timestamp: '2023-10-24 14:00:00', action: 'Status Change', details: 'Cambió estado a Reunión', status: 'meeting' },
];

export const MOCK_REGISTERED_APPS: RegisteredApp[] = [
  { id: 'ra1', name: 'Google Chrome', path: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/e1/Google_Chrome_icon_%28February_2022%29.svg', status: 'active' },
  { id: 'ra2', name: 'Slack', path: 'C:\\Users\\AppData\\Local\\slack\\slack.exe', iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/d/d5/Slack_icon_2019.svg', status: 'active' },
  { id: 'ra3', name: 'Notepad++', path: 'C:\\Program Files\\Notepad++\\notepad++.exe', iconUrl: 'https://upload.wikimedia.org/wikipedia/commons/f/f5/Notepad_plus_plus.png', status: 'inactive' },
];

export const CHART_DATA_CONNECTION = [
  { time: '08:00', users: 120 },
  { time: '10:00', users: 850 },
  { time: '12:00', users: 1100 },
  { time: '14:00', users: 1248 },
  { time: '16:00', users: 1150 },
  { time: '18:00', users: 400 },
];

export const CHART_DATA_CAMPAIGN = [
  { name: 'Alcance Q4', calls: 1240, success: 450 },
  { name: 'Retención', calls: 850, success: 520 },
  { name: 'Lanzamiento', calls: 3200, success: 800 },
  { name: 'Encuesta', calls: 500, success: 75 },
];