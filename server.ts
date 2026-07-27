import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { getDatabase, executeRawSql } from './src/db/database.js';
import { GoogleGenAI } from '@google/genai';

const JWT_SECRET = process.env.JWT_SECRET || 'smart-hostel-jwt-secret-key-2026';
const PORT = 3000;

// Initialize Gemini Client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient && process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Middleware to extend Express Request with user
interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    role: 'student' | 'warden' | 'admin';
    name: string;
  };
}

// Auth Middleware
function authenticateToken(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Access token required' });
    return;
  }

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) {
      res.status(403).json({ error: 'Invalid or expired token' });
      return;
    }
    req.user = user;
    next();
  });
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Ensure DB is initialized
  const db = await getDatabase();

  // Helper to convert SQL query results into array of objects
  const queryObjects = (sql: string, params: any[] = []): any[] => {
    try {
      const stmt = db.prepare(sql);
      stmt.bind(params);
      const rows: any[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      stmt.free();
      return rows;
    } catch (e: any) {
      console.error('SQL Error:', e.message, 'Query:', sql);
      throw e;
    }
  };

  // -------------------------------------------------------------
  // AUTHENTICATION ROUTES
  // -------------------------------------------------------------
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password required' });
      return;
    }

    try {
      const users = queryObjects('SELECT id, name, email, role, phone, avatar_url, password FROM users WHERE email = ?', [email]);
      if (users.length === 0) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const user = users[0];
      if (user.password !== password) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      // If user is a student, fetch student detail
      let studentDetails = null;
      if (user.role === 'student') {
        const studentRows = queryObjects(
          `SELECT s.*, r.room_number, b.block_name 
           FROM students s 
           LEFT JOIN rooms r ON s.room_id = r.id 
           LEFT JOIN hostel_blocks b ON r.block_id = b.id 
           WHERE s.user_id = ?`,
          [user.id]
        );
        if (studentRows.length > 0) {
          studentDetails = studentRows[0];
        }
      }

      const payload = { id: user.id, email: user.email, role: user.role, name: user.name };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });

      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          avatarUrl: user.avatar_url,
          studentDetails,
        },
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/auth/me', authenticateToken, (req: AuthRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    try {
      const users = queryObjects('SELECT id, name, email, role, phone, avatar_url FROM users WHERE id = ?', [req.user.id]);
      if (users.length === 0) {
        res.status(404).json({ error: 'User not found' });
        return;
      }

      const user = users[0];
      let studentDetails = null;
      if (user.role === 'student') {
        const studentRows = queryObjects(
          `SELECT s.*, r.room_number, b.block_name 
           FROM students s 
           LEFT JOIN rooms r ON s.room_id = r.id 
           LEFT JOIN hostel_blocks b ON r.block_id = b.id 
           WHERE s.user_id = ?`,
          [user.id]
        );
        if (studentRows.length > 0) studentDetails = studentRows[0];
      }

      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          avatarUrl: user.avatar_url,
          studentDetails,
        },
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // -------------------------------------------------------------
  // DASHBOARD ANALYTICS API
  // -------------------------------------------------------------
  app.get('/api/dashboard/stats', authenticateToken, (_req: Request, res: Response) => {
    try {
      const totalStudents = queryObjects('SELECT COUNT(*) as count FROM students')[0].count;
      const totalRooms = queryObjects('SELECT COUNT(*) as count FROM rooms')[0].count;
      const occupiedBeds = queryObjects('SELECT SUM(occupied_count) as count FROM rooms')[0].count || 0;
      const totalBeds = queryObjects('SELECT SUM(capacity) as count FROM rooms')[0].count || 1;

      const totalFeeDue = queryObjects('SELECT SUM(amount_due) as total FROM fee_records')[0].total || 0;
      const totalFeePaid = queryObjects('SELECT SUM(amount_paid) as total FROM fee_records')[0].total || 0;
      const pendingFees = totalFeeDue - totalFeePaid;

      const activeComplaints = queryObjects("SELECT COUNT(*) as count FROM complaints WHERE status IN ('open', 'in_progress')")[0].count;
      const resolvedComplaints = queryObjects("SELECT COUNT(*) as count FROM complaints WHERE status = 'resolved'")[0].count;

      const activeVisitors = queryObjects("SELECT COUNT(*) as count FROM visitor_logs WHERE status = 'approved' AND exit_time IS NULL")[0].count;

      // Block-wise occupancy
      const blockOccupancy = queryObjects(`
        SELECT 
          b.block_name,
          SUM(r.occupied_count) as occupied,
          SUM(r.capacity) as capacity,
          ROUND((CAST(SUM(r.occupied_count) AS FLOAT) / SUM(r.capacity)) * 100, 1) as occupancy_rate
        FROM hostel_blocks b
        JOIN rooms r ON b.id = r.block_id
        GROUP BY b.id
      `);

      // Fee collection by status
      const feeBreakdown = queryObjects(`
        SELECT status, COUNT(*) as count, SUM(amount_due) as total_due, SUM(amount_paid) as total_paid
        FROM fee_records
        GROUP BY status
      `);

      // Category-wise complaints
      const complaintsByCategory = queryObjects(`
        SELECT category, COUNT(*) as count, 
               SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved
        FROM complaints
        GROUP BY category
      `);

      // Attendance statistics
      const attendanceSummary = queryObjects(`
        SELECT status, COUNT(*) as count
        FROM attendance
        WHERE date = (SELECT MAX(date) FROM attendance)
        GROUP BY status
      `);

      res.json({
        overview: {
          totalStudents,
          totalRooms,
          occupiedBeds,
          totalBeds,
          occupancyPercentage: Math.round((occupiedBeds / totalBeds) * 100),
          totalFeeDue,
          totalFeePaid,
          pendingFees,
          activeComplaints,
          resolvedComplaints,
          activeVisitors,
        },
        blockOccupancy,
        feeBreakdown,
        complaintsByCategory,
        attendanceSummary,
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // -------------------------------------------------------------
  // STUDENTS API
  // -------------------------------------------------------------
  app.get('/api/students', authenticateToken, (_req: Request, res: Response) => {
    try {
      const students = queryObjects(`
        SELECT 
          s.id, s.user_id, u.name, u.email, u.phone, u.avatar_url,
          s.roll_number, s.branch, s.year, s.room_id, r.room_number,
          b.block_name, s.guardian_name, s.guardian_phone, s.fee_status, s.created_at
        FROM students s
        JOIN users u ON s.user_id = u.id
        LEFT JOIN rooms r ON s.room_id = r.id
        LEFT JOIN hostel_blocks b ON r.block_id = b.id
        ORDER BY s.roll_number ASC
      `);
      res.json(students);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // -------------------------------------------------------------
  // HOSTEL BLOCKS & ROOMS API
  // -------------------------------------------------------------
  app.get('/api/blocks', authenticateToken, (_req: Request, res: Response) => {
    try {
      const blocks = queryObjects(`
        SELECT b.*, u.name as warden_name
        FROM hostel_blocks b
        LEFT JOIN users u ON b.warden_id = u.id
      `);
      res.json(blocks);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/rooms', authenticateToken, (req: Request, res: Response) => {
    try {
      const blockId = req.query.blockId;
      let sql = `
        SELECT r.*, b.block_name
        FROM rooms r
        JOIN hostel_blocks b ON r.block_id = b.id
      `;
      const params = [];
      if (blockId) {
        sql += ` WHERE r.block_id = ?`;
        params.push(blockId);
      }
      sql += ` ORDER BY b.block_name, r.room_number`;

      const rooms = queryObjects(sql, params);
      const formattedRooms = rooms.map((r: any) => ({
        ...r,
        amenities: r.amenities ? r.amenities.split(', ') : [],
      }));
      res.json(formattedRooms);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // Room Allocation Endpoint (Transaction-like behavior)
  app.post('/api/rooms/allocate', authenticateToken, (req: AuthRequest, res: Response) => {
    const { studentId, roomId } = req.body;

    if (!studentId || !roomId) {
      res.status(400).json({ error: 'Student ID and Room ID are required' });
      return;
    }

    try {
      db.run('BEGIN TRANSACTION;');

      // Check room availability
      const room = queryObjects('SELECT * FROM rooms WHERE id = ?', [roomId])[0];
      if (!room) {
        db.run('ROLLBACK;');
        res.status(404).json({ error: 'Room not found' });
        return;
      }

      if (room.occupied_count >= room.capacity) {
        db.run('ROLLBACK;');
        res.status(400).json({ error: 'Room is already full' });
        return;
      }

      // Check current student room
      const student = queryObjects('SELECT * FROM students WHERE id = ?', [studentId])[0];
      if (!student) {
        db.run('ROLLBACK;');
        res.status(404).json({ error: 'Student not found' });
        return;
      }

      // If student was in another room, decrement old room count
      if (student.room_id) {
        db.run('UPDATE rooms SET occupied_count = MAX(0, occupied_count - 1), status = "available" WHERE id = ?', [student.room_id]);
      }

      // Assign student to new room
      db.run('UPDATE students SET room_id = ? WHERE id = ?', [roomId, studentId]);

      // Increment new room occupancy
      const newOccupancy = room.occupied_count + 1;
      const newStatus = newOccupancy >= room.capacity ? 'full' : 'available';
      db.run('UPDATE rooms SET occupied_count = ?, status = ? WHERE id = ?', [newOccupancy, newStatus, roomId]);

      db.run('COMMIT;');
      res.json({ success: true, message: 'Room allocated successfully!' });
    } catch (e: any) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      res.status(500).json({ error: e.message });
    }
  });

  // -------------------------------------------------------------
  // FEE MANAGEMENT API
  // -------------------------------------------------------------
  app.get('/api/fees', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
      let sql = `
        SELECT f.*, s.roll_number, u.name as student_name
        FROM fee_records f
        JOIN students s ON f.student_id = s.id
        JOIN users u ON s.user_id = u.id
      `;
      const params: any[] = [];

      // If student role, only see own fees
      if (req.user?.role === 'student') {
        sql += ` WHERE s.user_id = ?`;
        params.push(req.user.id);
      }

      sql += ` ORDER BY f.due_date DESC`;
      const fees = queryObjects(sql, params);
      res.json(fees);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/fees/pay', authenticateToken, (req: Request, res: Response) => {
    const { feeId, amount, transactionRef } = req.body;
    if (!feeId || !amount) {
      res.status(400).json({ error: 'Fee ID and amount required' });
      return;
    }

    try {
      const fee = queryObjects('SELECT * FROM fee_records WHERE id = ?', [feeId])[0];
      if (!fee) {
        res.status(404).json({ error: 'Fee record not found' });
        return;
      }

      const newPaid = fee.amount_paid + Number(amount);
      const newStatus = newPaid >= fee.amount_due ? 'paid' : 'pending';
      const today = new Date().toISOString().split('T')[0];
      const txn = transactionRef || `TXN${Math.floor(100000000 + Math.random() * 900000000)}`;

      db.run(
        `UPDATE fee_records 
         SET amount_paid = ?, status = ?, payment_date = ?, transaction_ref = ? 
         WHERE id = ?`,
        [newPaid, newStatus, today, txn, feeId]
      );

      // Also update student fee_status summary
      const studentFees = queryObjects('SELECT status FROM fee_records WHERE student_id = ?', [fee.student_id]);
      let studentStatus = 'paid';
      if (studentFees.some((f: any) => f.status === 'overdue')) {
        studentStatus = 'overdue';
      } else if (studentFees.some((f: any) => f.status === 'pending')) {
        studentStatus = 'pending';
      }

      db.run('UPDATE students SET fee_status = ? WHERE id = ?', [studentStatus, fee.student_id]);

      res.json({ success: true, message: 'Payment logged successfully', transactionRef: txn, newStatus });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // -------------------------------------------------------------
  // COMPLAINT TRACKING API
  // -------------------------------------------------------------
  app.get('/api/complaints', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
      let sql = `
        SELECT c.*, u.name as student_name, s.roll_number, r.room_number, b.block_name, w.name as assigned_warden_name
        FROM complaints c
        JOIN students s ON c.student_id = s.id
        JOIN users u ON s.user_id = u.id
        JOIN rooms r ON c.room_id = r.id
        JOIN hostel_blocks b ON r.block_id = b.id
        LEFT JOIN users w ON c.assigned_warden_id = w.id
      `;
      const params: any[] = [];

      if (req.user?.role === 'student') {
        sql += ` WHERE s.user_id = ?`;
        params.push(req.user.id);
      }

      sql += ` ORDER BY c.created_at DESC`;
      const complaints = queryObjects(sql, params);
      res.json(complaints);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/complaints', authenticateToken, (req: AuthRequest, res: Response) => {
    const { category, title, description, priority } = req.body;
    if (!category || !title || !description) {
      res.status(400).json({ error: 'Missing required complaint fields' });
      return;
    }

    try {
      // Find student record for user
      const student = queryObjects('SELECT id, room_id FROM students WHERE user_id = ?', [req.user?.id])[0];
      if (!student || !student.room_id) {
        res.status(400).json({ error: 'You must be an assigned hostel student to raise a complaint.' });
        return;
      }

      const p = priority || 'medium';
      const now = new Date().toISOString().replace('T', ' ').substring(0, 19);

      db.run(
        `INSERT INTO complaints (student_id, room_id, category, title, description, priority, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'open', ?)`,
        [student.id, student.room_id, category, title, description, p, now]
      );

      res.json({ success: true, message: 'Complaint registered successfully!' });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put('/api/complaints/:id/status', authenticateToken, (req: AuthRequest, res: Response) => {
    const complaintId = req.params.id;
    const { status, wardenId, feedback } = req.body;

    try {
      const now = status === 'resolved' ? new Date().toISOString().replace('T', ' ').substring(0, 19) : null;
      db.run(
        `UPDATE complaints 
         SET status = ?, assigned_warden_id = COALESCE(?, assigned_warden_id), resolved_at = COALESCE(?, resolved_at), feedback = COALESCE(?, feedback) 
         WHERE id = ?`,
        [status, wardenId || null, now, feedback || null, complaintId]
      );

      res.json({ success: true, message: 'Complaint status updated' });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // -------------------------------------------------------------
  // ATTENDANCE API
  // -------------------------------------------------------------
  app.get('/api/attendance', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
      const dateParam = req.query.date || new Date().toISOString().split('T')[0];
      let sql = `
        SELECT a.*, s.roll_number, u.name as student_name, r.room_number, b.block_name
        FROM attendance a
        JOIN students s ON a.student_id = s.id
        JOIN users u ON s.user_id = u.id
        LEFT JOIN rooms r ON s.room_id = r.id
        LEFT JOIN hostel_blocks b ON r.block_id = b.id
        WHERE a.date = ?
      `;
      const params: any[] = [dateParam];

      if (req.user?.role === 'student') {
        sql = `
          SELECT a.*, s.roll_number, u.name as student_name, r.room_number, b.block_name
          FROM attendance a
          JOIN students s ON a.student_id = s.id
          JOIN users u ON s.user_id = u.id
          LEFT JOIN rooms r ON s.room_id = r.id
          LEFT JOIN hostel_blocks b ON r.block_id = b.id
          WHERE s.user_id = ?
          ORDER BY a.date DESC
        `;
        params.length = 0;
        params.push(req.user.id);
      }

      const records = queryObjects(sql, params);
      res.json(records);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/attendance/mark', authenticateToken, (req: AuthRequest, res: Response) => {
    const { date, records } = req.body; // records: [{ studentId, status, remark }]
    if (!date || !Array.isArray(records)) {
      res.status(400).json({ error: 'Date and records array required' });
      return;
    }

    try {
      db.run('BEGIN TRANSACTION;');
      for (const item of records) {
        const timeIn = item.status === 'present' || item.status === 'late' ? new Date().toTimeString().substring(0, 5) : null;
        db.run(
          `INSERT INTO attendance (student_id, date, status, time_in, remark)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(student_id, date) DO UPDATE SET status = excluded.status, time_in = excluded.time_in, remark = excluded.remark`,
          [item.studentId, date, item.status, timeIn, item.remark || null]
        );
      }
      db.run('COMMIT;');
      res.json({ success: true, message: `Attendance marked for ${records.length} students` });
    } catch (e: any) {
      try { db.run('ROLLBACK;'); } catch (_) {}
      res.status(500).json({ error: e.message });
    }
  });

  // -------------------------------------------------------------
  // VISITOR LOGS API
  // -------------------------------------------------------------
  app.get('/api/visitors', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
      let sql = `
        SELECT v.*, s.roll_number, u.name as student_name, r.room_number, w.name as approved_by_warden_name
        FROM visitor_logs v
        JOIN students s ON v.student_id = s.id
        JOIN users u ON s.user_id = u.id
        LEFT JOIN rooms r ON s.room_id = r.id
        LEFT JOIN users w ON v.approved_by_warden_id = w.id
      `;
      const params: any[] = [];

      if (req.user?.role === 'student') {
        sql += ` WHERE s.user_id = ?`;
        params.push(req.user.id);
      }

      sql += ` ORDER BY v.entry_time DESC`;
      const visitors = queryObjects(sql, params);
      res.json(visitors);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/visitors', authenticateToken, (req: AuthRequest, res: Response) => {
    const { visitorName, relation, contactNo, purpose } = req.body;
    if (!visitorName || !relation || !contactNo || !purpose) {
      res.status(400).json({ error: 'All visitor fields required' });
      return;
    }

    try {
      const student = queryObjects('SELECT id FROM students WHERE user_id = ?', [req.user?.id])[0];
      if (!student) {
        res.status(400).json({ error: 'Student record not found' });
        return;
      }

      const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
      db.run(
        `INSERT INTO visitor_logs (student_id, visitor_name, relation, contact_no, entry_time, purpose, status)
         VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
        [student.id, visitorName, relation, contactNo, now, purpose]
      );

      res.json({ success: true, message: 'Visitor entry requested. Awaiting Warden approval.' });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put('/api/visitors/:id/status', authenticateToken, (req: AuthRequest, res: Response) => {
    const id = req.params.id;
    const { status } = req.body;

    try {
      const exitTime = status === 'checked_out' ? new Date().toISOString().replace('T', ' ').substring(0, 19) : null;
      db.run(
        `UPDATE visitor_logs 
         SET status = ?, approved_by_warden_id = ?, exit_time = COALESCE(?, exit_time) 
         WHERE id = ?`,
        [status, req.user?.id, exitTime, id]
      );

      res.json({ success: true, message: 'Visitor status updated' });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // -------------------------------------------------------------
  // LEAVE REQUESTS API
  // -------------------------------------------------------------
  app.get('/api/leaves', authenticateToken, (req: AuthRequest, res: Response) => {
    try {
      let sql = `
        SELECT l.*, s.roll_number, u.name as student_name, r.room_number
        FROM leave_requests l
        JOIN students s ON l.student_id = s.id
        JOIN users u ON s.user_id = u.id
        LEFT JOIN rooms r ON s.room_id = r.id
      `;
      const params: any[] = [];

      if (req.user?.role === 'student') {
        sql += ` WHERE s.user_id = ?`;
        params.push(req.user.id);
      }

      sql += ` ORDER BY l.applied_at DESC`;
      const leaves = queryObjects(sql, params);
      res.json(leaves);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/leaves', authenticateToken, (req: AuthRequest, res: Response) => {
    const { startDate, endDate, reason, destination, emergencyContact } = req.body;
    if (!startDate || !endDate || !reason || !destination || !emergencyContact) {
      res.status(400).json({ error: 'All leave request fields are required' });
      return;
    }

    try {
      const student = queryObjects('SELECT id FROM students WHERE user_id = ?', [req.user?.id])[0];
      if (!student) {
        res.status(400).json({ error: 'Student record not found' });
        return;
      }

      const now = new Date().toISOString().replace('T', ' ').substring(0, 19);
      db.run(
        `INSERT INTO leave_requests (student_id, start_date, end_date, reason, destination, emergency_contact, status, applied_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`,
        [student.id, startDate, endDate, reason, destination, emergencyContact, now]
      );

      res.json({ success: true, message: 'Leave application submitted successfully!' });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.put('/api/leaves/:id/status', authenticateToken, (req: AuthRequest, res: Response) => {
    const id = req.params.id;
    const { status } = req.body;

    try {
      db.run('UPDATE leave_requests SET status = ?, approved_by = ? WHERE id = ?', [status, req.user?.name, id]);
      res.json({ success: true, message: `Leave request ${status}` });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // -------------------------------------------------------------
  // RAW SQL EXECUTION & SCHEMA INSPECTOR API
  // -------------------------------------------------------------
  app.post('/api/sql/query', authenticateToken, (req: AuthRequest, res: Response) => {
    const { query } = req.body;
    if (!query) {
      res.status(400).json({ error: 'SQL query string required' });
      return;
    }

    try {
      const result = executeRawSql(query);
      res.json(result);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/api/sql/schema', authenticateToken, (_req: Request, res: Response) => {
    try {
      const tablesSql = queryObjects("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';");
      const schema = tablesSql.map((t: any) => {
        const tableName = t.name;
        const columns = queryObjects(`PRAGMA table_info(${tableName});`).map((col: any) => ({
          name: col.name,
          type: col.type,
          primaryKey: col.pk === 1,
          nullable: col.notnull === 0,
        }));
        const fks = queryObjects(`PRAGMA foreign_key_list(${tableName});`).map((fk: any) => ({
          from: fk.from,
          toTable: fk.table,
          toCol: fk.to,
        }));
        const indexes = queryObjects(`PRAGMA index_list(${tableName});`).map((idx: any) => ({
          name: idx.name,
          unique: idx.unique === 1,
        }));
        const rowCount = queryObjects(`SELECT COUNT(*) as c FROM ${tableName}`)[0].c;

        return {
          tableName,
          columns,
          foreignKeys: fks,
          indexes,
          rowCount,
        };
      });

      res.json(schema);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // -------------------------------------------------------------
  // AI HOSTEL ASSISTANT ROUTE (Gemini API)
  // -------------------------------------------------------------
  app.post('/api/ai/assistant', authenticateToken, async (req: AuthRequest, res: Response) => {
    const { prompt, action, contextData } = req.body;

    const gemini = getGeminiClient();
    if (!gemini) {
      res.status(503).json({
        error: 'Gemini API Key is not configured. Please add GEMINI_API_KEY in Secrets panel.',
      });
      return;
    }

    try {
      let systemInstruction = 'You are the Smart Hostel Management System AI Assistant. Provide helpful, accurate, and concise administrative or student guidance.';
      let userPrompt = prompt || '';

      if (action === 'triage_complaint') {
        systemInstruction = 'Analyze hostel maintenance complaints and suggest urgency, category, and step-by-step resolution steps.';
        userPrompt = `Complaint Details: ${JSON.stringify(contextData)}. Please triage this complaint and outline recommended priority and technician assignment.`;
      } else if (action === 'room_allocation_suggestion') {
        systemInstruction = 'Analyze student background, branch, year, and hostel room capacities to suggest optimal room placement.';
        userPrompt = `Student Data: ${JSON.stringify(contextData)}. Suggest the best matching hostel block and room type based on occupancy and amenities.`;
      }

      const response = await gemini.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      res.json({ answer: response.text || 'No response generated.' });
    } catch (e: any) {
      res.status(500).json({ error: e.message || 'Gemini AI execution failed' });
    }
  });

  // -------------------------------------------------------------
  // VITE & STATIC FILE SERVING
  // -------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
