import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  BedDouble,
  Receipt,
  Wrench,
  ClipboardCheck,
  UserPlus,
  PlaneTakeoff,
  Database,
  Sparkles,
  Shield,
  Layers,
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const { user } = useAuth();

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard & Analytics',
      icon: LayoutDashboard,
      roles: ['admin', 'warden', 'student'],
    },
    {
      id: 'rooms',
      label: 'Room Allocation',
      icon: BedDouble,
      roles: ['admin', 'warden', 'student'],
    },
    {
      id: 'fees',
      label: 'Fee Management',
      icon: Receipt,
      roles: ['admin', 'warden', 'student'],
      badge: user?.role === 'student' && user.studentDetails?.fee_status === 'overdue' ? 'Due' : null,
    },
    {
      id: 'complaints',
      label: 'Complaints & Maintenance',
      icon: Wrench,
      roles: ['admin', 'warden', 'student'],
    },
    {
      id: 'attendance',
      label: 'Attendance Register',
      icon: ClipboardCheck,
      roles: ['admin', 'warden', 'student'],
    },
    {
      id: 'visitors',
      label: 'Visitor Pass Management',
      icon: UserPlus,
      roles: ['admin', 'warden', 'student'],
    },
    {
      id: 'leaves',
      label: 'Outstation Leave Passes',
      icon: PlaneTakeoff,
      roles: ['admin', 'warden', 'student'],
    },
    {
      id: 'sql_inspector',
      label: 'SQL Database Explorer',
      icon: Database,
      roles: ['admin', 'warden', 'student'],
      tag: '8+ Tables',
    },
    {
      id: 'ai_assistant',
      label: 'AI Hostel Copilot',
      icon: Sparkles,
      roles: ['admin', 'warden', 'student'],
      tag: 'Gemini',
    },
  ];

  return (
    <aside className="w-full lg:w-64 bg-slate-900 text-slate-300 flex-shrink-0 p-4 border-r border-slate-800 flex flex-col justify-between">
      <div>
        {/* User Identity Mini Card */}
        <div className="bg-slate-800/80 rounded-2xl p-3 border border-slate-700/60 mb-6">
          <div className="flex items-center space-x-2 text-[11px] font-semibold tracking-wide uppercase text-indigo-400">
            <Shield className="w-3.5 h-3.5" />
            <span>{user?.role} Portal</span>
          </div>
          <p className="text-xs font-medium text-slate-200 mt-1 truncate">{user?.name}</p>
          <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1">
          {navItems
            .filter((item) => !user || item.roles.includes(user.role))
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.tag && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      {item.tag}
                    </span>
                  )}

                  {item.badge && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500 text-white animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
        </nav>
      </div>

      {/* SQL Architecture Footer Badge */}
      <div className="mt-8 pt-4 border-t border-slate-800">
        <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800/80 text-[11px] space-y-1">
          <div className="flex items-center justify-between text-slate-300 font-semibold">
            <span>MySQL Schema</span>
            <span className="text-emerald-400 font-bold">Normalized</span>
          </div>
          <p className="text-slate-500 text-[10px] leading-relaxed">
            Includes PK/FK, Joins, Transactions, Triggers & Indexing.
          </p>
        </div>
      </div>
    </aside>
  );
};
