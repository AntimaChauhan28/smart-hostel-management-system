import initSqlJs, { Database } from 'sql.js';

let dbInstance: Database | null = null;

export async function getDatabase(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const SQL = await initSqlJs();
  dbInstance = new SQL.Database();

  // Enable foreign key constraints
  dbInstance.run('PRAGMA foreign_keys = ON;');

  // Initialize 8+ normalized tables
  initializeSchema(dbInstance);

  // Seed sample records
  seedInitialData(dbInstance);

  return dbInstance;
}

function initializeSchema(db: Database) {
  // Table 1: users
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT CHECK(role IN ('student', 'warden', 'admin')) NOT NULL,
      phone TEXT,
      avatar_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Table 2: hostel_blocks
  db.run(`
    CREATE TABLE IF NOT EXISTS hostel_blocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      block_name TEXT UNIQUE NOT NULL,
      total_floors INTEGER NOT NULL,
      total_rooms INTEGER NOT NULL,
      warden_id INTEGER,
      gender_type TEXT CHECK(gender_type IN ('male', 'female', 'co-ed')) NOT NULL,
      description TEXT,
      FOREIGN KEY (warden_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  // Table 3: rooms
  db.run(`
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      block_id INTEGER NOT NULL,
      room_number TEXT NOT NULL,
      floor INTEGER NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 2,
      occupied_count INTEGER NOT NULL DEFAULT 0,
      rent_amount REAL NOT NULL,
      room_type TEXT CHECK(room_type IN ('single', 'double', 'triple', 'deluxe')) NOT NULL,
      status TEXT CHECK(status IN ('available', 'full', 'maintenance')) NOT NULL DEFAULT 'available',
      amenities TEXT,
      FOREIGN KEY (block_id) REFERENCES hostel_blocks(id) ON DELETE CASCADE,
      UNIQUE(block_id, room_number)
    );
  `);

  // Table 4: students
  db.run(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      roll_number TEXT UNIQUE NOT NULL,
      branch TEXT NOT NULL,
      year INTEGER NOT NULL,
      room_id INTEGER,
      guardian_name TEXT NOT NULL,
      guardian_phone TEXT NOT NULL,
      fee_status TEXT CHECK(fee_status IN ('paid', 'pending', 'overdue')) DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL
    );
  `);

  // Table 5: fee_records
  db.run(`
    CREATE TABLE IF NOT EXISTS fee_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      amount_due REAL NOT NULL,
      amount_paid REAL NOT NULL DEFAULT 0,
      due_date DATE NOT NULL,
      status TEXT CHECK(status IN ('paid', 'pending', 'overdue')) NOT NULL DEFAULT 'pending',
      payment_date DATE,
      transaction_ref TEXT,
      fee_type TEXT CHECK(fee_type IN ('tuition_hostel', 'mess', 'security_deposit', 'maintenance')) NOT NULL,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );
  `);

  // Table 6: complaints
  db.run(`
    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      room_id INTEGER NOT NULL,
      category TEXT CHECK(category IN ('plumbing', 'electrical', 'carpentry', 'wifi', 'cleaning', 'other')) NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      priority TEXT CHECK(priority IN ('low', 'medium', 'high', 'urgent')) NOT NULL DEFAULT 'medium',
      status TEXT CHECK(status IN ('open', 'in_progress', 'resolved', 'rejected')) NOT NULL DEFAULT 'open',
      assigned_warden_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME,
      feedback TEXT,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE,
      FOREIGN KEY (assigned_warden_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  // Table 7: attendance
  db.run(`
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      date DATE NOT NULL,
      status TEXT CHECK(status IN ('present', 'absent', 'late', 'leave_approved')) NOT NULL,
      time_in TEXT,
      remark TEXT,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      UNIQUE(student_id, date)
    );
  `);

  // Table 8: visitor_logs
  db.run(`
    CREATE TABLE IF NOT EXISTS visitor_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      visitor_name TEXT NOT NULL,
      relation TEXT NOT NULL,
      contact_no TEXT NOT NULL,
      entry_time DATETIME NOT NULL,
      exit_time DATETIME,
      purpose TEXT NOT NULL,
      approved_by_warden_id INTEGER,
      status TEXT CHECK(status IN ('pending', 'approved', 'rejected', 'checked_out')) NOT NULL DEFAULT 'pending',
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
      FOREIGN KEY (approved_by_warden_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  // Table 9: leave_requests (Bonus Table)
  db.run(`
    CREATE TABLE IF NOT EXISTS leave_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL,
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      reason TEXT NOT NULL,
      destination TEXT NOT NULL,
      emergency_contact TEXT NOT NULL,
      status TEXT CHECK(status IN ('pending', 'approved', 'rejected')) NOT NULL DEFAULT 'pending',
      approved_by TEXT,
      applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    );
  `);

  // Create Indexes for SQL query optimization
  db.run(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_students_roll ON students(roll_number);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_students_room ON students(room_id);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_rooms_block ON rooms(block_id, status);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_fee_status ON fee_records(status, due_date);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status, priority);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_attendance_student_date ON attendance(student_id, date);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_visitor_status ON visitor_logs(status);`);
}

function seedInitialData(db: Database) {
  // Check if data already exists
  const res = db.exec("SELECT COUNT(*) FROM users;");
  if (res.length > 0 && res[0].values[0][0] as number > 0) {
    return;
  }

  // Insert Users
  db.run(`
    INSERT INTO users (id, name, email, password, role, phone, avatar_url) VALUES
    (1, 'Dr. S. K. Verma', 'admin@hostel.edu', 'admin123', 'admin', '+91 98765 43210', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
    (2, 'Prof. Rajesh Kumar', 'warden.male@hostel.edu', 'warden123', 'warden', '+91 98123 45678', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'),
    (3, 'Dr. Meenakshi Sundaram', 'warden.female@hostel.edu', 'warden123', 'warden', '+91 98234 56789', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'),
    (4, 'Rahul Sharma', 'rahul.sharma@student.edu', 'student123', 'student', '+91 99887 76655', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80'),
    (5, 'Ananya Patel', 'ananya.patel@student.edu', 'student123', 'student', '+91 98765 11223', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'),
    (6, 'Vikram Singh', 'vikram.singh@student.edu', 'student123', 'student', '+91 97654 33221', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80'),
    (7, 'Priya Nair', 'priya.nair@student.edu', 'student123', 'student', '+91 96543 22110', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'),
    (8, 'Arjun Reddy', 'arjun.reddy@student.edu', 'student123', 'student', '+91 95432 11009', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80');
  `);

  // Insert Hostel Blocks
  db.run(`
    INSERT INTO hostel_blocks (id, block_name, total_floors, total_rooms, warden_id, gender_type, description) VALUES
    (1, 'Aryabhata Boys Hostel (Block A)', 4, 32, 2, 'male', 'Senior boys block equipped with Wi-Fi, study lounges, and indoor sports area.'),
    (2, 'Gargi Girls Hostel (Block B)', 4, 30, 3, 'female', 'Girls hostel block with 24/7 biometric security, reading hall, and gym facilities.'),
    (3, 'C.V. Raman Executive Hostel (Block C)', 3, 20, 2, 'co-ed', 'Post-graduate and research scholars block with single air-conditioned deluxe rooms.');
  `);

  // Insert Rooms
  db.run(`
    INSERT INTO rooms (id, block_id, room_number, floor, capacity, occupied_count, rent_amount, room_type, status, amenities) VALUES
    (1, 1, 'A-101', 1, 2, 2, 28000, 'double', 'full', 'Attached Bath, Study Table, AC, Balcony'),
    (2, 1, 'A-102', 1, 2, 1, 28000, 'double', 'available', 'Attached Bath, Study Table, Fan'),
    (3, 1, 'A-201', 2, 1, 1, 38000, 'single', 'full', 'Single Bed, AC, Refrigerator, Study Lamp'),
    (4, 1, 'A-202', 2, 3, 2, 22000, 'triple', 'available', '3 Beds, Wardrobes, Study Desks'),
    (5, 2, 'B-101', 1, 2, 2, 29000, 'double', 'full', 'Attached Bath, AC, Balcony, Wi-Fi'),
    (6, 2, 'B-102', 1, 2, 1, 29000, 'double', 'available', 'Study Desk, Storage Lockers'),
    (7, 2, 'B-201', 2, 1, 1, 40000, 'single', 'full', 'Deluxe Bed, AC, Modular Wardrobe'),
    (8, 3, 'C-301', 3, 1, 0, 45000, 'deluxe', 'available', 'King Size, Executive Desk, Kitchenette, AC');
  `);

  // Insert Students
  db.run(`
    INSERT INTO students (id, user_id, roll_number, branch, year, room_id, guardian_name, guardian_phone, fee_status) VALUES
    (1, 4, '2022-CSE-042', 'Computer Science Engg.', 3, 1, 'Ramesh Sharma', '+91 98111 22334', 'paid'),
    (2, 5, '2023-ECE-018', 'Electronics & Comm. Engg.', 2, 5, 'Suresh Patel', '+91 98222 33445', 'pending'),
    (3, 6, '2022-MECH-089', 'Mechanical Engg.', 3, 1, 'Mahendra Singh', '+91 98333 44556', 'overdue'),
    (4, 7, '2021-IT-005', 'Information Technology', 4, 5, 'K. V. Nair', '+91 98444 55667', 'paid'),
    (5, 8, '2023-CIVIL-031', 'Civil Engg.', 2, 2, 'Venkatesh Reddy', '+91 98555 66778', 'pending');
  `);

  // Insert Fee Records
  db.run(`
    INSERT INTO fee_records (id, student_id, amount_due, amount_paid, due_date, status, payment_date, transaction_ref, fee_type) VALUES
    (1, 1, 28000, 28000, '2026-07-15', 'paid', '2026-07-10', 'TXN984210491', 'tuition_hostel'),
    (2, 1, 6000, 6000, '2026-07-20', 'paid', '2026-07-12', 'TXN984210882', 'mess'),
    (3, 2, 29000, 15000, '2026-08-01', 'pending', NULL, NULL, 'tuition_hostel'),
    (4, 3, 28000, 0, '2026-06-30', 'overdue', NULL, NULL, 'tuition_hostel'),
    (5, 4, 29000, 29000, '2026-07-01', 'paid', '2026-06-28', 'TXN772183920', 'tuition_hostel'),
    (6, 5, 28000, 10000, '2026-08-10', 'pending', NULL, NULL, 'tuition_hostel');
  `);

  // Insert Complaints
  db.run(`
    INSERT INTO complaints (id, student_id, room_id, category, title, description, priority, status, assigned_warden_id, created_at, resolved_at, feedback) VALUES
    (1, 1, 1, 'wifi', 'Frequent Wi-Fi Disconnection on Floor 1', 'Wi-Fi signals drop every 15 minutes during evening peak hours in room A-101.', 'high', 'in_progress', 2, '2026-07-25 10:30:00', NULL, NULL),
    (2, 3, 1, 'plumbing', 'Water Leakage in Bathroom Tap', 'Main flush tank tap in room A-101 bathroom is continuously leaking water.', 'urgent', 'open', 2, '2026-07-26 14:15:00', NULL, NULL),
    (3, 2, 5, 'electrical', 'Study Lamp Socket Not Functioning', 'Left desk wall outlet has stopped supplying power since yesterday.', 'medium', 'resolved', 3, '2026-07-20 09:00:00', '2026-07-21 16:30:00', 'Fixed promptly by hostel electrician. Excellent service!'),
    (4, 5, 2, 'cleaning', 'Scheduled Room Deep Cleaning Request', 'Requesting room deep sanitization before mid-term exams starting next week.', 'low', 'open', 2, '2026-07-27 08:45:00', NULL, NULL);
  `);

  // Insert Attendance
  const today = '2026-07-27';
  const yesterday = '2026-07-26';
  db.run(`
    INSERT INTO attendance (id, student_id, date, status, time_in, remark) VALUES
    (1, 1, '${yesterday}', 'present', '21:15', 'Verified at biometric gate'),
    (2, 2, '${yesterday}', 'present', '20:45', 'Verified at biometric gate'),
    (3, 3, '${yesterday}', 'absent', NULL, 'Uninformed absence - Warden alerted'),
    (4, 4, '${yesterday}', 'present', '21:30', 'Verified at biometric gate'),
    (5, 5, '${yesterday}', 'leave_approved', NULL, 'Official weekend leave pass'),
    (6, 1, '${today}', 'present', '21:00', 'Night roll call verified'),
    (7, 2, '${today}', 'present', '21:20', 'Night roll call verified'),
    (8, 3, '${today}', 'late', '22:45', 'Late entry by 45 mins - Warning issued'),
    (9, 4, '${today}', 'present', '20:50', 'Night roll call verified'),
    (10, 5, '${today}', 'leave_approved', NULL, 'On approved leave');
  `);

  // Insert Visitor Logs
  db.run(`
    INSERT INTO visitor_logs (id, student_id, visitor_name, relation, contact_no, entry_time, exit_time, purpose, approved_by_warden_id, status) VALUES
    (1, 1, 'Ramesh Sharma', 'Father', '+91 98111 22334', '2026-07-25 11:00:00', '2026-07-25 14:30:00', 'Delivering books and semester essentials', 2, 'checked_out'),
    (2, 2, 'Suresh Patel', 'Father', '+91 98222 33445', '2026-07-27 10:00:00', NULL, 'Fee payment discussion and health checkup', 3, 'approved'),
    (3, 3, 'Karan Malhotra', 'Cousin', '+91 99112 23344', '2026-07-27 15:30:00', NULL, 'Brief visit to hand over project laptop', NULL, 'pending');
  `);

  // Insert Leave Requests
  db.run(`
    INSERT INTO leave_requests (id, student_id, start_date, end_date, reason, destination, emergency_contact, status, approved_by, applied_at) VALUES
    (1, 5, '2026-07-25', '2026-07-28', 'Family wedding ceremony', 'Hyderabad, Telangana', '+91 98555 66778', 'approved', 'Prof. Rajesh Kumar', '2026-07-22 10:00:00'),
    (2, 1, '2026-08-05', '2026-08-08', 'Attending National Tech Symposium', 'IIT Bombay, Mumbai', '+91 98111 22334', 'pending', NULL, '2026-07-26 18:30:00');
  `);
}

export function executeRawSql(sqlQuery: string): { columns: string[]; values: any[][]; executionTimeMs: number; error?: string } {
  if (!dbInstance) {
    return { columns: [], values: [], executionTimeMs: 0, error: 'Database not initialized' };
  }

  const startTime = performance.now();
  try {
    const results = dbInstance.exec(sqlQuery);
    const executionTimeMs = Number((performance.now() - startTime).toFixed(2));

    if (results.length === 0) {
      return { columns: ['Message'], values: [['Query executed successfully with 0 rows returned.']], executionTimeMs };
    }

    const { columns, values } = results[0];
    return { columns, values, executionTimeMs };
  } catch (err: any) {
    const executionTimeMs = Number((performance.now() - startTime).toFixed(2));
    return { columns: [], values: [], executionTimeMs, error: err.message || String(err) };
  }
}
