import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Room, HostelBlock, Student } from '../types';
import {
  BedDouble,
  Building,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Filter,
  Search,
  Users,
  Wifi,
  Sparkles,
} from 'lucide-react';

export const RoomAllocationView: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const [blocks, setBlocks] = useState<HostelBlock[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedBlockId, setSelectedBlockId] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [isAllocating, setIsAllocating] = useState(false);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [blocksRes, roomsRes, studentsRes] = await Promise.all([
        apiFetch('/api/blocks'),
        apiFetch('/api/rooms'),
        apiFetch('/api/students'),
      ]);

      if (blocksRes.ok) setBlocks(await blocksRes.ok ? await blocksRes.json() : []);
      if (roomsRes.ok) setRooms(await roomsRes.ok ? await roomsRes.json() : []);
      if (studentsRes.ok) setStudents(await studentsRes.ok ? await studentsRes.json() : []);
    } catch (e) {
      console.error('Failed to load room data:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAllocate = async () => {
    if (!selectedRoom || !selectedStudentId) {
      alert('Please select a student to allocate.');
      return;
    }

    try {
      setIsAllocating(true);
      const res = await apiFetch('/api/rooms/allocate', {
        method: 'POST',
        body: JSON.stringify({
          studentId: Number(selectedStudentId),
          roomId: selectedRoom.id,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Allocation failed');
        return;
      }

      alert('Room allocated successfully!');
      setSelectedRoom(null);
      setSelectedStudentId('');
      fetchData();
    } catch (e: any) {
      alert('Allocation error: ' + e.message);
    } finally {
      setIsAllocating(false);
    }
  };

  // Filter Rooms
  const filteredRooms = rooms.filter((r) => {
    if (selectedBlockId !== 'all' && r.block_id !== Number(selectedBlockId)) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (searchTerm && !r.room_number.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  const availableStudents = students.filter((s) => !s.room_id || s.room_id !== selectedRoom?.id);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Room & Bed Allocation</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time occupancy matrix, vacant bed assignment, and floor plan layout.
          </p>
        </div>

        {user?.role !== 'student' && (
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-xl">
              Role: {user?.role.toUpperCase()} (Allocation Permissions Enabled)
            </span>
          </div>
        )}
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3">
        {/* Block Filter Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setSelectedBlockId('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedBlockId === 'all'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Blocks
          </button>
          {blocks.map((b) => (
            <button
              key={b.id}
              onClick={() => setSelectedBlockId(b.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedBlockId === b.id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {b.block_name}
            </button>
          ))}
        </div>

        {/* Status Filter & Search Input */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search Room (e.g. A-101)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none"
          >
            <option value="all">All Status</option>
            <option value="available">Available</option>
            <option value="full">Full</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>
      </div>

      {/* Room Grid Display */}
      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredRooms.map((room) => {
            const isFull = room.occupied_count >= room.capacity;
            const availableBeds = room.capacity - room.occupied_count;

            return (
              <div
                key={room.id}
                className={`bg-white rounded-2xl p-4 border transition-all hover:shadow-md relative flex flex-col justify-between ${
                  isFull ? 'border-slate-200/80' : 'border-indigo-200 bg-indigo-50/10'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{room.room_number}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        room.status === 'full'
                          ? 'bg-rose-50 text-rose-600 border-rose-200'
                          : room.status === 'available'
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                          : 'bg-amber-50 text-amber-600 border-amber-200'
                      }`}
                    >
                      {room.status.toUpperCase()}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 font-medium mt-1">{room.block_name} • Floor {room.floor}</p>

                  <div className="mt-3 bg-slate-50 rounded-xl p-2.5 border border-slate-100 text-xs space-y-1.5">
                    <div className="flex items-center justify-between text-slate-700">
                      <span>Room Type:</span>
                      <span className="font-semibold capitalize">{room.room_type}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700">
                      <span>Occupancy:</span>
                      <span className="font-semibold text-slate-900">
                        {room.occupied_count} / {room.capacity} Beds
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700">
                      <span>Annual Rent:</span>
                      <span className="font-bold text-indigo-600">₹{room.rent_amount.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Amenities Badges */}
                  {room.amenities && room.amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {room.amenities.map((item, idx) => (
                        <span key={idx} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                          {item}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500">
                    {availableBeds > 0 ? `${availableBeds} bed(s) free` : 'Fully Occupied'}
                  </span>

                  {user?.role !== 'student' && (
                    <button
                      onClick={() => setSelectedRoom(room)}
                      disabled={isFull}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                        isFull
                          ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Allocate</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Allocation Modal */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-slate-900">Allocate Room {selectedRoom.room_number}</h3>
            <p className="text-xs text-slate-500 mt-1">
              Select a student to assign to this vacant bed in {selectedRoom.block_name}.
            </p>

            <div className="my-4 bg-slate-50 p-3 rounded-2xl border border-slate-200/80 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Current Occupancy:</span>
                <span className="font-semibold text-slate-900">
                  {selectedRoom.occupied_count} / {selectedRoom.capacity}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Rent Amount:</span>
                <span className="font-semibold text-indigo-600">₹{selectedRoom.rent_amount.toLocaleString()}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">Select Student:</label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">-- Choose Student --</option>
                {availableStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.roll_number}) - {s.branch}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6 flex items-center justify-end space-x-2">
              <button
                onClick={() => setSelectedRoom(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleAllocate}
                disabled={isAllocating || !selectedStudentId}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
              >
                {isAllocating ? 'Allocating...' : 'Confirm Allocation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
