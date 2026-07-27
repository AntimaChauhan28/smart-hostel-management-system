import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  PieChart as PieChartIcon,
  BarChart3,
  Users,
  Bed,
  CreditCard,
  AlertCircle,
  TrendingUp,
  CheckCircle2,
  Clock,
  Building,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';

interface DashboardViewProps {
  setActiveTab: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ setActiveTab }) => {
  const { apiFetch, user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await apiFetch('/api/dashboard/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.error('Error fetching dashboard stats:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading Hostel Analytics...</p>
        </div>
      </div>
    );
  }

  const overview = stats.overview;

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/20 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full">
                Full-Stack Dashboard
              </span>
              <span className="text-slate-400 text-xs">Updated Live</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">
              Welcome back, {user?.name || 'User'}!
            </h1>
            <p className="text-slate-300 text-xs mt-1 max-w-2xl leading-relaxed">
              Real-time operational metrics for resident allocations, financial fee status, maintenance tickets, and daily attendance logs.
            </p>
          </div>

          <button
            onClick={() => setActiveTab('ai_assistant')}
            className="flex items-center space-x-2 bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-600 hover:to-violet-600 text-white px-4 py-2.5 rounded-2xl font-semibold text-xs shadow-lg shadow-indigo-500/20 transition-all self-start md:self-center"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Launch AI Copilot</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Occupancy Rate */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Hostel Occupancy</span>
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Bed className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-extrabold text-slate-900">{overview.occupancyPercentage}%</span>
              <span className="text-xs text-slate-500">
                ({overview.occupiedBeds}/{overview.totalBeds} Beds)
              </span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-indigo-600 h-2 rounded-full transition-all duration-500"
                style={{ width: `${overview.occupancyPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* KPI 2: Fee Collections */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Fee Collection</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-extrabold text-slate-900">
                ₹{(overview.totalFeePaid / 1000).toFixed(0)}k
              </span>
              <span className="text-xs text-slate-500">
                / ₹{(overview.totalFeeDue / 1000).toFixed(0)}k Total
              </span>
            </div>
            <p className="text-[11px] font-medium text-amber-600 mt-1 flex items-center space-x-1">
              <AlertCircle className="w-3 h-3" />
              <span>Pending Dues: ₹{overview.pendingFees.toLocaleString()}</span>
            </p>
          </div>
        </div>

        {/* KPI 3: Complaints */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Maintenance</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-extrabold text-slate-900">{overview.activeComplaints}</span>
              <span className="text-xs font-medium text-slate-500">Open Tickets</span>
            </div>
            <p className="text-[11px] font-medium text-emerald-600 mt-1 flex items-center space-x-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>{overview.resolvedComplaints} tickets resolved</span>
            </p>
          </div>
        </div>

        {/* KPI 4: Active Visitors */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Visitors</span>
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-extrabold text-slate-900">{overview.activeVisitors}</span>
              <span className="text-xs text-slate-500">On Premises</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Verified at Gate Entry</p>
          </div>
        </div>
      </div>

      {/* Visual Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Hostel Block Occupancy Comparison */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Block Occupancy Distribution</h3>
              <p className="text-xs text-slate-500">Total occupied beds vs capacity per block</p>
            </div>
            <div className="p-2 bg-slate-100 rounded-xl text-slate-600">
              <Building className="w-4 h-4" />
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.blockOccupancy} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="block_name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderRadius: '12px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="occupied" name="Occupied Beds" fill="#6366f1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="capacity" name="Total Capacity" fill="#e2e8f0" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Complaints by Category */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Complaints by Category</h3>
              <p className="text-xs text-slate-500">Reported issues vs resolved status</p>
            </div>
            <div className="p-2 bg-slate-100 rounded-xl text-slate-600">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.complaintsByCategory} layout="vertical" margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="category" type="category" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderRadius: '12px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Total Filed" fill="#f59e0b" radius={[0, 6, 6, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Quick Access Action Grid */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-3xl p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Quick Operational Actions</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button
            onClick={() => setActiveTab('rooms')}
            className="p-4 bg-white rounded-2xl border border-slate-200 text-left hover:border-indigo-500 hover:shadow-md transition-all group"
          >
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl w-fit group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Bed className="w-5 h-5" />
            </div>
            <p className="font-semibold text-xs text-slate-900 mt-3">Allocate Rooms</p>
            <p className="text-[11px] text-slate-500">Manage student beds</p>
          </button>

          <button
            onClick={() => setActiveTab('fees')}
            className="p-4 bg-white rounded-2xl border border-slate-200 text-left hover:border-emerald-500 hover:shadow-md transition-all group"
          >
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl w-fit group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <CreditCard className="w-5 h-5" />
            </div>
            <p className="font-semibold text-xs text-slate-900 mt-3">Log Fee Payment</p>
            <p className="text-[11px] text-slate-500">Record transaction</p>
          </button>

          <button
            onClick={() => setActiveTab('complaints')}
            className="p-4 bg-white rounded-2xl border border-slate-200 text-left hover:border-amber-500 hover:shadow-md transition-all group"
          >
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl w-fit group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="font-semibold text-xs text-slate-900 mt-3">Track Complaints</p>
            <p className="text-[11px] text-slate-500">Maintenance workflow</p>
          </button>

          <button
            onClick={() => setActiveTab('sql_inspector')}
            className="p-4 bg-white rounded-2xl border border-slate-200 text-left hover:border-purple-500 hover:shadow-md transition-all group"
          >
            <div className="p-2 bg-purple-50 text-purple-600 rounded-xl w-fit group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <Sparkles className="w-5 h-5" />
            </div>
            <p className="font-semibold text-xs text-slate-900 mt-3">SQL Database Playground</p>
            <p className="text-[11px] text-slate-500">Inspect 8+ schema tables</p>
          </button>
        </div>
      </div>
    </div>
  );
};
