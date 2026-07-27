import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Complaint } from '../types';
import {
  Wrench,
  AlertCircle,
  CheckCircle2,
  Clock,
  Plus,
  Sparkles,
  Filter,
  UserCheck,
  MessageSquare,
} from 'lucide-react';

export const ComplaintTrackingView: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [loading, setLoading] = useState<boolean>(true);

  // New Complaint Modal State
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('plumbing');
  const [priority, setPriority] = useState('medium');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // AI Triage Modal State
  const [aiTriageResult, setAiTriageResult] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/complaints');
      if (res.ok) {
        setComplaints(await res.json());
      }
    } catch (e) {
      console.error('Failed to load complaints:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const handleCreate = async () => {
    if (!title || !description) return;

    try {
      setIsSubmitting(true);
      const res = await apiFetch('/api/complaints', {
        method: 'POST',
        body: JSON.stringify({ category, title, description, priority }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Failed to submit complaint');
        return;
      }

      alert('Complaint registered successfully!');
      setShowCreateModal(false);
      setTitle('');
      setDescription('');
      fetchComplaints();
    } catch (e: any) {
      alert('Error: ' + e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: number, newStatus: string) => {
    try {
      const res = await apiFetch(`/api/complaints/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus, wardenId: user?.id }),
      });
      if (res.ok) {
        fetchComplaints();
      }
    } catch (e) {
      console.error('Failed to update complaint status', e);
    }
  };

  const handleAiTriage = async (c: Complaint) => {
    try {
      setAiLoading(true);
      setAiTriageResult(null);
      const res = await apiFetch('/api/ai/assistant', {
        method: 'POST',
        body: JSON.stringify({
          action: 'triage_complaint',
          contextData: c,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setAiTriageResult(data.answer);
      } else {
        const err = await res.json();
        alert(err.error || 'AI Triage unavailable');
      }
    } catch (e: any) {
      alert('AI Triage error: ' + e.message);
    } finally {
      setAiLoading(false);
    }
  };

  const filtered = complaints.filter((c) => {
    if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    return true;
  });

  const priorityColor = {
    urgent: 'bg-rose-50 text-rose-600 border-rose-200',
    high: 'bg-amber-50 text-amber-600 border-amber-200',
    medium: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    low: 'bg-slate-50 text-slate-600 border-slate-200',
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Title & Add Button */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Hostel Complaints & Maintenance</h1>
          <p className="text-xs text-slate-500 mt-1">
            Student ticket lodging, warden assignments, resolution timelines, and AI-powered issue triage.
          </p>
        </div>

        {user?.role === 'student' && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-indigo-600 text-white rounded-2xl font-semibold text-xs flex items-center space-x-2 hover:bg-indigo-700 shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>File New Ticket</span>
          </button>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
          >
            <option value="all">All Categories</option>
            <option value="plumbing">Plumbing</option>
            <option value="electrical">Electrical</option>
            <option value="carpentry">Carpentry</option>
            <option value="wifi">Wi-Fi</option>
            <option value="cleaning">Cleaning</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium"
          >
            <option value="all">All Status</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* Tickets List */}
      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500">Loading complaints...</div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ticket) => (
            <div
              key={ticket.id}
              className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center space-x-2">
                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                      priorityColor[ticket.priority]
                    }`}
                  >
                    {ticket.priority} Priority
                  </span>
                  <span className="text-xs font-bold text-slate-400">•</span>
                  <span className="text-xs font-semibold uppercase text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                    {ticket.category}
                  </span>
                  <span className="text-xs text-slate-400">{ticket.created_at}</span>
                </div>

                <h3 className="text-sm font-bold text-slate-900">{ticket.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{ticket.description}</p>

                <div className="flex items-center space-x-4 pt-1 text-[11px] text-slate-500 font-medium">
                  <span>Student: {ticket.student_name} ({ticket.roll_number})</span>
                  <span>Room: {ticket.room_number} ({ticket.block_name})</span>
                  {ticket.assigned_warden_name && <span>Assigned: {ticket.assigned_warden_name}</span>}
                </div>
              </div>

              {/* Status Pipeline & Controls */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                <button
                  onClick={() => handleAiTriage(ticket)}
                  className="px-3 py-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-xl text-xs font-semibold flex items-center space-x-1"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>AI Triage</span>
                </button>

                {user?.role !== 'student' && (
                  <select
                    value={ticket.status}
                    onChange={(e) => handleUpdateStatus(ticket.id, e.target.value)}
                    className="px-3 py-1.5 text-xs font-semibold bg-slate-100 border border-slate-200 rounded-xl"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                )}

                <span
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                    ticket.status === 'resolved'
                      ? 'bg-emerald-50 text-emerald-600'
                      : ticket.status === 'in_progress'
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-rose-50 text-rose-600'
                  }`}
                >
                  {ticket.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* AI Triage Modal */}
      {(aiLoading || aiTriageResult) && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
            <div className="flex items-center space-x-2 text-indigo-600 font-bold text-sm mb-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>AI Maintenance Technician Analysis</span>
            </div>

            {aiLoading ? (
              <div className="p-8 text-center text-xs text-slate-500 space-y-2">
                <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                <p>Analyzing maintenance details via Gemini API...</p>
              </div>
            ) : (
              <div className="my-3 text-xs text-slate-700 bg-slate-50 p-4 rounded-2xl border border-slate-200 whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto">
                {aiTriageResult}
              </div>
            )}

            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setAiTriageResult(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">File Maintenance Complaint</h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700">Title / Subject</label>
                <input
                  type="text"
                  placeholder="e.g. Bathroom tap leaking..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  >
                    <option value="plumbing">Plumbing</option>
                    <option value="electrical">Electrical</option>
                    <option value="carpentry">Carpentry</option>
                    <option value="wifi">Wi-Fi</option>
                    <option value="cleaning">Cleaning</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700">Priority Level</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe the issue in detail..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-2">
              <button
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={isSubmitting || !title || !description}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
