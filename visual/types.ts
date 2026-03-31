export type UserStatus = 'online' | 'offline' | 'break' | 'meeting';

export interface User {
  id: string;
  documentId: string;
  name: string;
  email?: string; // Added for user management
  role: 'Admin' | 'Manager' | 'Agent';
  department: string;
  status: UserStatus;
  lastActive: string;
  connectionTime: string;
  avatar: string;
  apps: string[];
}

export interface Area {
  id: string;
  name: string;
  description: string;
  manager: string;
  employeeCount: number;
}

export interface Project {
  id: string;
  name: string;
  areaId: string;
  status: 'Active' | 'Planned' | 'Archived';
  description: string;
}

export interface Campaign {
  id: string;
  name: string;
  status: 'Active' | 'Paused' | 'Completed';
  totalCalls: number;
  answerRate: number;
  avgDuration: string;
}

export interface AppAccess {
  id: string;
  name: string;
  icon: string;
}

export interface RegisteredApp {
  id: string;
  name: string;
  path: string;
  iconUrl: string;
  status: 'active' | 'inactive';
}

export interface UserLog {
  id: string;
  userId: string;
  userName: string;
  documentId: string;
  timestamp: string;
  action: 'Login' | 'Logout' | 'Status Change' | 'App Usage';
  details: string;
  status: UserStatus | 'N/A';
}

export type NavItem = 'dashboard' | 'monitoring' | 'access' | 'roles' | 'analytics' | 'logs' | 'apps' | 'structure' | 'users' | 'profile';
