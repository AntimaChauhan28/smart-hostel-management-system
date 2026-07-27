export type UserRole = 'student' | 'warden' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  avatarUrl?: string;
  created_at: string;
}

export interface Student {
  id: number;
  user_id: number;
  name: string;
  email: string;
  roll_number: string;
  branch: string;
  year: number;
  room_id: number | null;
  room_number?: string;
  block_name?: string;
  guardian_name: string;
  guardian_phone: string;
  fee_status: 'paid' | 'pending' | 'overdue';
  created_at: string;
}

export interface HostelBlock {
  id: number;
  block_name: string;
  total_floors: number;
  total_rooms: number;
  warden_id: number;
  warden_name?: string;
  gender_type: 'male' | 'female' | 'co-ed';
  description: string;
}

export interface Room {
  id: number;
  block_id: number;
  block_name?: string;
  room_number: string;
  floor: number;
  capacity: number;
  occupied_count: number;
  rent_amount: number;
  room_type: 'single' | 'double' | 'triple' | 'deluxe';
  status: 'available' | 'full' | 'maintenance';
  amenities: string[];
}

export interface FeeRecord {
  id: number;
  student_id: number;
  student_name?: string;
  roll_number?: string;
  amount_due: number;
  amount_paid: number;
  due_date: string;
  status: 'paid' | 'pending' | 'overdue';
  payment_date: string | null;
  transaction_ref: string | null;
  fee_type: 'tuition_hostel' | 'mess' | 'security_deposit' | 'maintenance';
}

export interface Complaint {
  id: number;
  student_id: number;
  student_name?: string;
  roll_number?: string;
  room_id: number;
  room_number?: string;
  block_name?: string;
  category: 'plumbing' | 'electrical' | 'carpentry' | 'wifi' | 'cleaning' | 'other';
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'rejected';
  assigned_warden_id: number | null;
  assigned_warden_name?: string;
  created_at: string;
  resolved_at: string | null;
  feedback?: string;
}

export interface Attendance {
  id: number;
  student_id: number;
  student_name?: string;
  roll_number?: string;
  room_number?: string;
  date: string;
  status: 'present' | 'absent' | 'late' | 'leave_approved';
  time_in: string | null;
  remark: string | null;
}

export interface VisitorLog {
  id: number;
  student_id: number;
  student_name?: string;
  roll_number?: string;
  room_number?: string;
  visitor_name: string;
  relation: string;
  contact_no: string;
  entry_time: string;
  exit_time: string | null;
  purpose: string;
  approved_by_warden_id: number | null;
  status: 'pending' | 'approved' | 'rejected' | 'checked_out';
}

export interface LeaveRequest {
  id: number;
  student_id: number;
  student_name?: string;
  roll_number?: string;
  room_number?: string;
  start_date: string;
  end_date: string;
  reason: string;
  destination: string;
  emergency_contact: string;
  status: 'pending' | 'approved' | 'rejected';
  approved_by: string | null;
  applied_at: string;
}

export interface SqlQueryResult {
  columns: string[];
  values: (string | number | boolean | null)[][];
  executionTimeMs: number;
  rowCount: number;
  error?: string;
}

export interface SchemaTable {
  tableName: string;
  columns: {
    name: string;
    type: string;
    primaryKey: boolean;
    foreignKey?: { table: string; column: string };
    nullable: boolean;
  }[];
  indexes: { name: string; columns: string[]; unique: boolean }[];
  rowCount: number;
}
