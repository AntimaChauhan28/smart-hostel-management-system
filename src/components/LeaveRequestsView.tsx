import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { LeaveRequest } from '../types';
import { PlaneTakeoff, Plus, CheckCircle2, XCircle, Clock, MapPin, Calendar, PhoneCall } from 'lucide-react';

export const LeaveRequestsView: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // New Leave Modal
  const [showModal, setShowModal] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [destination, setDestination] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/leaves');
      if (res.ok) setLeaves(await res.json());
    } catch (e) {
      console.error('Failed to load leave requests:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleCreate = async () => {
    if (!startDate || !endDate || !reason || !destination || !emergencyContact) return;

    try {
      setIsSubmitting(true);
      const res = await apiFetch('/api/leaves', {
        method: 'POST',
        body: JSON.stringify({ startDate, endDate, reason, destination, emergencyContact }),
      });

      if (res.ok) {
        alert('Leave request submitted successfully!');
        setShowModal(false);
        setReason('');
        setDestination('');
        setEmergencyContact('');
        fetchLeaves();
      }
    } catch (e: any) {
      alert('Error: ' + e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (id: number, status: string) => {
    try {
      const res = await apiFetch(`/api/leaves/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      if (res.ok) fetchLeaves();
    } catch (e) {
      console.error('Failed to update leave status:', e);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Outstation Leave & Gate Pass Requests</h1>
          <p className="text-xs text-slate-500 mt-1">
            Student leave pass applications, parent verification, warden authorization, and departure tracking.
          </p>
        </div>

        {user?.role === 'student' && (
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2.5 bg-indigo-600 text-white rounded-2xl font-semibold text-xs flex items-center space-x-2 hover:bg-indigo-700 shadow-md shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            <span>Apply for Outstation Leave</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {leaves.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{item.student_name}</h3>
                  <p className="text-[11px] text-slate-500 font-mono">{item.roll_number} • Room {item.room_number || 'A-101'}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                    item.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                      : item.status === 'pending'
                      ? 'bg-amber-50 text-amber-600 border border-amber-200'
                      : 'bg-rose-50 text-rose-600 border border-rose-200'
                  }`}
                >
                  {item.status.toUpperCase()}
                </span>
              </div>

              <div className="mt-4 bg-slate-50 p-3 rounded-2xl border border-slate-100 text-xs space-y-1.5">
                <div className="flex items-center space-x-2 text-slate-700">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Duration: <strong>{item.start_date}</strong> to <strong>{item.end_date}</strong></span>
                </div>
                <div className="flex items-center space-x-2 text-slate-700">
                  <MapPin className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Destination: <strong>{item.destination}</strong></span>
                </div>
                <div className="flex items-center space-x-2 text-slate-700">
                  <PhoneCall className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Emergency Guardian: <strong>{item.emergency_contact}</strong></span>
                </div>
              </div>

              <p className="mt-3 text-xs text-slate-600 italic">"{item.reason}"</p>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Applied: {item.applied_at}</span>

              {user?.role !== 'student' && item.status === 'pending' && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleUpdateStatus(item.id, 'approved')}
                    className="px-3 py-1 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleUpdateStatus(item.id, 'rejected')}
                    className="px-3 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl font-semibold"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 space-y-3">
            <h3 className="text-lg font-bold text-slate-900">Apply Outstation Leave Pass</h3>
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700">Destination Address</label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="City / State address..."
                  className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700">Guardian Emergency Contact</label>
                <input
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="+91 98765..."
                  className="w-full p-2.5 mt-1 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700">Reason for Leave</label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Detailed reason..."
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
                Submit Application
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
