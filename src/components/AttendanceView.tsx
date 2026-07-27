import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Attendance } from '../types';
import {
  ClipboardCheck,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Save,
  UserCheck,
} from 'lucide-react';

export const AttendanceView: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const res = await apiFetch(`/api/attendance?date=${date}`);
      if (res.ok) {
        setAttendanceRecords(await res.json());
      }
    } catch (e) {
      console.error('Failed to load attendance:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [date]);

  const handleStatusChange = (studentId: number, status: 'present' | 'absent' | 'late' | 'leave_approved') => {
    setAttendanceRecords((prev) =>
      prev.map((rec) => (rec.student_id === studentId ? { ...rec, status } : rec))
    );
  };

  const handleSaveAttendance = async () => {
    try {
      setIsSaving(true);
      const payload = attendanceRecords.map((r) => ({
        studentId: r.student_id,
        status: r.status,
        remark: r.remark,
      }));

      const res = await apiFetch('/api/attendance/mark', {
        method: 'POST',
        body: JSON.stringify({ date, records: payload }),
      });

      if (res.ok) {
        alert('Attendance records updated successfully!');
        fetchAttendance();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to save attendance');
      }
    } catch (e: any) {
      alert('Error: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const total = attendanceRecords.length;
  const presentCount = attendanceRecords.filter((r) => r.status === 'present' || r.status === 'late').length;
  const presentPct = total > 0 ? Math.round((presentCount / total) * 100) : 100;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Title Bar */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Hostel Biometric & Night Roll Call</h1>
          <p className="text-xs text-slate-500 mt-1">
            Daily resident presence verification, leave cross-referencing, and absenteeism alerts.
          </p>
        </div>

        {user?.role !== 'student' && (
          <button
            onClick={handleSaveAttendance}
            disabled={isSaving || attendanceRecords.length === 0}
            className="px-4 py-2.5 bg-emerald-600 text-white rounded-2xl font-semibold text-xs flex items-center space-x-2 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Submit Roll Call'}</span>
          </button>
        )}
      </div>

      {/* Date Picker & Stats Strip */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Calendar className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-semibold text-slate-700">Select Date:</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-4 text-xs font-semibold">
          <span className="text-slate-600">
            Attendance Rate: <strong className="text-emerald-600">{presentPct}%</strong>
          </span>
          <span className="text-slate-400">|</span>
          <span className="text-slate-600">
            Total Students: <strong className="text-slate-900">{total}</strong>
          </span>
        </div>
      </div>

      {/* Roster Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading attendance register...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="p-3.5 pl-5">Student</th>
                  <th className="p-3.5">Roll Number</th>
                  <th className="p-3.5">Room & Block</th>
                  <th className="p-3.5">Entry Time</th>
                  <th className="p-3.5">Attendance Status</th>
                  <th className="p-3.5">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attendanceRecords.map((record) => (
                  <tr key={record.student_id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 pl-5 font-bold text-slate-900">{record.student_name}</td>
                    <td className="p-3.5 font-mono text-slate-600 text-[11px]">{record.roll_number}</td>
                    <td className="p-3.5 font-medium text-slate-700">
                      {record.room_number || 'Unallocated'} ({record.block_name || 'Block'})
                    </td>
                    <td className="p-3.5 font-mono text-slate-500 text-[11px]">{record.time_in || '—'}</td>
                    <td className="p-3.5">
                      {user?.role === 'student' ? (
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            record.status === 'present'
                              ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                              : record.status === 'late'
                              ? 'bg-amber-50 text-amber-600 border-amber-200'
                              : record.status === 'leave_approved'
                              ? 'bg-purple-50 text-purple-600 border-purple-200'
                              : 'bg-rose-50 text-rose-600 border-rose-200'
                          }`}
                        >
                          {record.status.replace('_', ' ').toUpperCase()}
                        </span>
                      ) : (
                        <div className="flex items-center space-x-1">
                          <button
                            onClick={() => handleStatusChange(record.student_id, 'present')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                              record.status === 'present'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-emerald-50'
                            }`}
                          >
                            Present
                          </button>
                          <button
                            onClick={() => handleStatusChange(record.student_id, 'late')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                              record.status === 'late'
                                ? 'bg-amber-500 text-white border-amber-500'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-amber-50'
                            }`}
                          >
                            Late
                          </button>
                          <button
                            onClick={() => handleStatusChange(record.student_id, 'absent')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                              record.status === 'absent'
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-rose-50'
                            }`}
                          >
                            Absent
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="p-3.5 text-slate-500 text-[11px]">{record.remark || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
