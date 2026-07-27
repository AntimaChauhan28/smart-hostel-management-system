import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { VisitorLog } from '../types';
import { UserPlus, CheckCircle2, Clock, XCircle, LogOut, ShieldAlert, Plus } from 'lucide-react';

export const VisitorManagementView: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const [visitors, setVisitors] = useState<VisitorLog[]>([]);
  const [loading, setLoading] = useState(true);

  // New Pass Modal
  const [showModal, setShowModal] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [relation, setRelation] = useState('');
  const [contactNo, setContactNo] = useState('');
  const [purpose, setPurpose] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchVisitors = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/visitors');
      if (res.ok) setVisitors(await res.json());
    } catch (e) {
      console.error('Failed to load visitor logs:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisitors();
  }, []);

  const handleCreate = async () => {
    if (!visitorName || !relation || !contactNo || !purpose) return;

    try {
      setIsSubmitting(true);
      const res = await apiFetch('/api/visitors', {
        method: 'POST',
        body: JSON.stringify({ visitorName, relation, contactNo, purpose }),
      });

      if (res.ok) {
        alert('Visitor pass request submitted!');
        setShowModal(false);
        setVisitorName('');
        setRelation('');
        setContactNo('');
        setPurpose('');
        fetchVisitors();
      }
    } catch (e: any) {
      alert('Error: ' + e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: number, status: string) => {
    try {
      const res = await apiFetch(`/api/visitors/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      if (res.ok) fetchVisitors();
    } catch (e) {
      console.error('Failed to update visitor status:', e);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Visitor Gate Pass & Entry Logs</h1>
          <p className="text-xs text-slate-500 mt-1">
            Guardian and guest verification, entry/exit timestamp tracking, and warden approval workflow.
          </p>
        </div>

        {user?.role === 'student' && (
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2.5 bg-indigo-600 text-white rounded-2xl font-semibold text-xs flex items-center space-x-2 hover:bg-indigo-700 shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>Request Visitor Pass</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading visitor logs...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="p-3.5 pl-5">Visitor Name</th>
                  <th className="p-3.5">Relation</th>
                  <th className="p-3.5">Student / Room</th>
                  <th className="p-3.5">Purpose</th>
                  <th className="p-3.5">Entry Time</th>
                  <th className="p-3.5">Exit Time</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right pr-5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visitors.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 pl-5">
                      <p className="font-bold text-slate-900">{v.visitor_name}</p>
                      <p className="text-[11px] text-slate-500 font-mono">{v.contact_no}</p>
                    </td>
                    <td className="p-3.5 font-medium text-slate-700">{v.relation}</td>
                    <td className="p-3.5">
                      <p className="font-semibold text-slate-800">{v.student_name}</p>
                      <p className="text-[11px] text-slate-500">{v.room_number || 'Room'}</p>
                    </td>
                    <td className="p-3.5 text-slate-600 font-medium max-w-xs">{v.purpose}</td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-500">{v.entry_time}</td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-500">{v.exit_time || 'On Campus'}</td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          v.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-600'
                            : v.status === 'checked_out'
                            ? 'bg-slate-100 text-slate-600'
                            : v.status === 'pending'
                            ? 'bg-amber-50 text-amber-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {v.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3.5 text-right pr-5 space-x-2">
                      {user?.role !== 'student' && v.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(v.id, 'approved')}
                            className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg font-semibold hover:bg-emerald-700 text-[11px]"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(v.id, 'rejected')}
                            className="px-2.5 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg font-semibold text-[11px]"
                          >
                            Reject
                          </button>
                        </>
                      )}

                      {v.status === 'approved' && !v.exit_time && (
                        <button
                          onClick={() => handleUpdateStatus(v.id, 'checked_out')}
                          className="px-2.5 py-1 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 text-[11px] flex items-center space-x-1 inline-flex"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>Check Out</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 space-y-3">
            <h3 className="text-lg font-bold text-slate-900">Apply Visitor Gate Pass</h3>
            <div className="space-y-2 text-xs">
              <div>
                <label className="font-semibold text-slate-700">Visitor Full Name</label>
                <input
                  type="text"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="e.g. Ramesh Sharma"
                  className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700">Relation</label>
                  <input
                    type="text"
                    value={relation}
                    onChange={(e) => setRelation(e.target.value)}
                    placeholder="Father / Cousin..."
                    className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">Contact Number</label>
                  <input
                    type="text"
                    value={contactNo}
                    onChange={(e) => setContactNo(e.target.value)}
                    placeholder="+91 98111..."
                    className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700">Purpose of Visit</label>
                <textarea
                  rows={2}
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  placeholder="Reason for visit..."
                  className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-2">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleCreate}
                disabled={isSubmitting}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700"
              >
                Submit Pass
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
