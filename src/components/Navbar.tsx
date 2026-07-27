import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Building2,
  UserCheck,
  LogOut,
  ChevronDown,
  ShieldAlert,
  Sparkles,
  Database,
  Bell,
  RefreshCw,
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, setActiveTab }) => {
  const { user, quickSwitchUser, logout } = useAuth();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);

  const handleRoleSwitch = async (email: string) => {
    setIsSwitching(true);
    setShowRoleMenu(false);
    await quickSwitchUser(email);
    setIsSwitching(false);
  };

  const roleBadgeColor = {
    admin: 'bg-rose-500/10 text-rose-600 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800',
    warden: 'bg-amber-500/10 text-amber-600 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800',
    student: 'bg-indigo-500/10 text-indigo-600 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-400 dark:border-indigo-800',
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 py-3 transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo & Name */}
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-gradient-to-tr from-indigo-600 to-violet-600 rounded-xl text-white shadow-md shadow-indigo-500/20">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-slate-900 text-lg tracking-tight">HostelPulse</span>
              <span className="text-[10px] font-semibold tracking-wider uppercase bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                MySQL Engine
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium hidden sm:block">Smart Full-Stack Hostel Platform</p>
          </div>
        </div>

        {/* Quick Nav Tools & User Profile */}
        <div className="flex items-center space-x-3">
          {/* SQL Inspector Quick Access */}
          <button
            onClick={() => setActiveTab('sql_inspector')}
            className={`flex items-center space-x-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
              activeTab === 'sql_inspector'
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Database className="w-3.5 h-3.5 text-indigo-500" />
            <span className="hidden sm:inline">SQL Explorer</span>
          </button>

          {/* Quick Role Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              disabled={isSwitching}
              className="flex items-center space-x-2 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 px-3 py-1.5 rounded-xl text-xs font-medium text-slate-700 transition-all focus:outline-none"
              title="Switch demo user profile"
            >
              {isSwitching ? (
                <RefreshCw className="w-3.5 h-3.5 text-indigo-600 animate-spin" />
              ) : (
                <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
              )}
              <span className="hidden md:inline font-semibold">Demo Role Switcher</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {showRoleMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-3 py-1.5 border-b border-slate-100 mb-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Select Role to Test Portal</p>
                </div>
                
                <button
                  onClick={() => handleRoleSwitch('admin@hostel.edu')}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex items-start space-x-2 transition-colors"
                >
                  <div className="w-2 h-2 rounded-full bg-rose-500 mt-1.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-800">Administrator</p>
                    <p className="text-[11px] text-slate-500">Dr. S. K. Verma (Chief Admin)</p>
                  </div>
                </button>

                <button
                  onClick={() => handleRoleSwitch('warden.male@hostel.edu')}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex items-start space-x-2 transition-colors"
                >
                  <div className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-800">Hostel Warden</p>
                    <p className="text-[11px] text-slate-500">Prof. Rajesh Kumar (Block A)</p>
                  </div>
                </button>

                <button
                  onClick={() => handleRoleSwitch('rahul.sharma@student.edu')}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 flex items-start space-x-2 transition-colors"
                >
                  <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-800">Resident Student</p>
                    <p className="text-[11px] text-slate-500">Rahul Sharma (CSE 3rd Yr)</p>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* User Profile Card */}
          {user && (
            <div className="flex items-center space-x-3 pl-2 border-l border-slate-200">
              <img
                src={user.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                alt={user.name}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-indigo-500/20"
              />
              <div className="hidden lg:block text-left">
                <p className="text-xs font-semibold text-slate-900 leading-none">{user.name}</p>
                <div className="flex items-center space-x-1 mt-1">
                  <span
                    className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border ${
                      roleBadgeColor[user.role] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {user.role}
                  </span>
                </div>
              </div>

              <button
                onClick={logout}
                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                title="Logout session"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
