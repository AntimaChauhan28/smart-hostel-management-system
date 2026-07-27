import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { SqlQueryResult, SchemaTable } from '../types';
import {
  Database,
  Play,
  Table as TableIcon,
  Key,
  Layers,
  Clock,
  Sparkles,
  Code2,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';

export const SqlInspectorView: React.FC = () => {
  const { apiFetch } = useAuth();
  const [schema, setSchema] = useState<SchemaTable[]>([]);
  const [activeTab, setActiveTab] = useState<'editor' | 'er_diagram' | 'indexes'>('er_diagram');
  const [query, setQuery] = useState<string>(`-- Interview Ready SQL Demo: 3-Table Join for Overdue Hostel Fees
SELECT 
  s.roll_number,
  u.name AS student_name,
  u.phone AS student_phone,
  r.room_number,
  b.block_name,
  f.amount_due,
  f.amount_paid,
  (f.amount_due - f.amount_paid) AS pending_due,
  f.due_date,
  f.status AS fee_status
FROM fee_records f
JOIN students s ON f.student_id = s.id
JOIN users u ON s.user_id = u.id
LEFT JOIN rooms r ON s.room_id = r.id
LEFT JOIN hostel_blocks b ON r.block_id = b.id
WHERE f.status IN ('pending', 'overdue')
ORDER BY f.due_date ASC;`);

  const [queryResult, setQueryResult] = useState<SqlQueryResult | null>(null);
  const [isExecuting, setIsExecuting] = useState<boolean>(false);
  const [loadingSchema, setLoadingSchema] = useState<boolean>(true);

  const fetchSchema = async () => {
    try {
      setLoadingSchema(true);
      const res = await apiFetch('/api/sql/schema');
      if (res.ok) {
        setSchema(await res.json());
      }
    } catch (e) {
      console.error('Failed to load SQL schema:', e);
    } finally {
      setLoadingSchema(false);
    }
  };

  const handleRunQuery = async (customSql?: string) => {
    const sqlToRun = customSql || query;
    if (!sqlToRun.trim()) return;

    try {
      setIsExecuting(true);
      const res = await apiFetch('/api/sql/query', {
        method: 'POST',
        body: JSON.stringify({ query: sqlToRun }),
      });

      if (res.ok) {
        const data = await res.json();
        setQueryResult(data);
      } else {
        const err = await res.json();
        setQueryResult({
          columns: [],
          values: [],
          executionTimeMs: 0,
          rowCount: 0,
          error: err.error || 'SQL execution failed',
        });
      }
    } catch (e: any) {
      setQueryResult({
        columns: [],
        values: [],
        executionTimeMs: 0,
        rowCount: 0,
        error: e.message,
      });
    } finally {
      setIsExecuting(false);
    }
  };

  useEffect(() => {
    fetchSchema();
    handleRunQuery();
  }, []);

  const templates = [
    {
      title: '1. Overdue Fees (3-Table JOIN)',
      sql: `SELECT s.roll_number, u.name, r.room_number, f.amount_due, f.amount_paid, f.due_date, f.status
FROM fee_records f
JOIN students s ON f.student_id = s.id
JOIN users u ON s.user_id = u.id
LEFT JOIN rooms r ON s.room_id = r.id
WHERE f.status IN ('pending', 'overdue')
ORDER BY f.due_date ASC;`,
    },
    {
      title: '2. Block Occupancy & Capacity (Aggregates + GROUP BY)',
      sql: `SELECT 
  b.block_name,
  b.gender_type,
  u.name AS warden_in_charge,
  COUNT(r.id) AS total_rooms,
  SUM(r.capacity) AS total_bed_capacity,
  SUM(r.occupied_count) AS total_occupied_beds,
  ROUND((CAST(SUM(r.occupied_count) AS FLOAT) / SUM(r.capacity)) * 100, 1) AS occupancy_pct
FROM hostel_blocks b
LEFT JOIN users u ON b.warden_id = u.id
JOIN rooms r ON b.id = r.block_id
GROUP BY b.id;`,
    },
    {
      title: '3. Complaints Triage Breakdown (LEFT JOIN + COUNT)',
      sql: `SELECT 
  c.category,
  c.priority,
  COUNT(*) AS total_tickets,
  SUM(CASE WHEN c.status = 'resolved' THEN 1 ELSE 0 END) as resolved_count,
  SUM(CASE WHEN c.status = 'open' THEN 1 ELSE 0 END) as open_count
FROM complaints c
GROUP BY c.category, c.priority
ORDER BY total_tickets DESC;`,
    },
    {
      title: '4. Active Visitors on Campus (JOIN + WHERE NULL)',
      sql: `SELECT 
  v.visitor_name,
  v.relation,
  v.contact_no,
  v.entry_time,
  v.purpose,
  u.name AS student_being_visited,
  r.room_number,
  b.block_name
FROM visitor_logs v
JOIN students s ON v.student_id = s.id
JOIN users u ON s.user_id = u.id
LEFT JOIN rooms r ON s.room_id = r.id
LEFT JOIN hostel_blocks b ON r.block_id = b.id
WHERE v.status = 'approved' AND v.exit_time IS NULL;`,
    },
    {
      title: '5. Student Night Attendance Summary (Date Filters)',
      sql: `SELECT 
  a.date,
  a.status AS attendance_status,
  COUNT(*) AS student_count
FROM attendance a
GROUP BY a.date, a.status
ORDER BY a.date DESC;`,
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Title Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white p-6 rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full">
              Normalized MySQL Engine
            </span>
            <span className="text-slate-400 text-xs">8+ Tables Normalized</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight mt-1">
            Database Architecture & SQL Playground
          </h1>
          <p className="text-slate-300 text-xs mt-1 max-w-2xl leading-relaxed">
            Inspect relational database schema, foreign keys, query execution plans, and run live complex SQL queries (JOINs, aggregations, indexing).
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center space-x-1 bg-slate-800/80 p-1 rounded-2xl border border-slate-700/60">
          <button
            onClick={() => setActiveTab('er_diagram')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'er_diagram'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ER Diagram (8+ Tables)
          </button>
          <button
            onClick={() => setActiveTab('editor')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'editor'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Live SQL Query Console
          </button>
          <button
            onClick={() => setActiveTab('indexes')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'indexes'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Indexes & Optimization
          </button>
        </div>
      </div>

      {/* VIEW 1: ER DIAGRAM SCHEMA VISUALIZER */}
      {activeTab === 'er_diagram' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between text-xs text-slate-600 font-medium">
            <span>
              Database Engine: <strong>Normalized Relational SQL</strong> • Primary Keys (PK) • Foreign Keys (FK)
            </span>
            <span className="text-indigo-600 font-bold">{schema.length} Active Tables</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {schema.map((table) => (
              <div
                key={table.tableName}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Table Header */}
                  <div className="bg-slate-900 text-white p-3.5 px-4 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <TableIcon className="w-4 h-4 text-indigo-400" />
                      <span className="font-mono font-bold text-xs">{table.tableName}</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {table.rowCount} rows
                    </span>
                  </div>

                  {/* Columns List */}
                  <div className="p-3 divide-y divide-slate-100 text-xs">
                    {table.columns.map((col) => (
                      <div key={col.name} className="py-1.5 flex items-center justify-between">
                        <div className="flex items-center space-x-1.5">
                          {col.primaryKey ? (
                            <Key className="w-3 h-3 text-amber-500" title="Primary Key" />
                          ) : (
                            <div className="w-3 h-3 rounded-full border border-slate-300" />
                          )}
                          <span className={`font-mono text-[11px] ${col.primaryKey ? 'font-bold text-slate-900' : 'text-slate-700'}`}>
                            {col.name}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400 uppercase">{col.type}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Foreign Keys Badge */}
                {table.foreignKeys && table.foreignKeys.length > 0 && (
                  <div className="p-3 bg-slate-50 border-t border-slate-100 text-[10px] space-y-1">
                    <p className="font-bold text-slate-500 uppercase tracking-wider">Foreign Keys (FK):</p>
                    {table.foreignKeys.map((fk, idx) => (
                      <p key={idx} className="font-mono text-indigo-600">
                        {fk.from} ➔ {fk.toTable}({fk.toCol})
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 2: LIVE SQL QUERY EDITOR & EXECUTOR */}
      {activeTab === 'editor' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Template Queries Selector (Left Column) */}
            <div className="bg-white p-4 rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Interview SQL Templates
              </h3>
              <div className="space-y-2">
                {templates.map((tpl, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setQuery(tpl.sql);
                      handleRunQuery(tpl.sql);
                    }}
                    className="w-full text-left p-2.5 rounded-2xl bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 border border-slate-200/80 transition-all group"
                  >
                    <p className="text-xs font-bold text-slate-800 group-hover:text-indigo-600">
                      {tpl.title}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate font-mono mt-0.5">
                      {tpl.sql.replace(/\n/g, ' ')}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* SQL Code Area & Results (Right Column) */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-slate-950 rounded-3xl p-4 border border-slate-800 shadow-xl space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
                  <div className="flex items-center space-x-2">
                    <Code2 className="w-4 h-4 text-indigo-400" />
                    <span className="font-bold text-slate-200">Interactive SQL Console</span>
                  </div>

                  <button
                    onClick={() => handleRunQuery()}
                    disabled={isExecuting}
                    className="px-4 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 hover:from-emerald-600 hover:to-teal-600 shadow-md shadow-emerald-500/20 disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isExecuting ? 'Running...' : 'Execute SQL'}</span>
                  </button>
                </div>

                <textarea
                  rows={8}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full bg-slate-900 text-emerald-400 font-mono text-xs p-3.5 rounded-2xl border border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed resize-none"
                />
              </div>

              {/* Execution Results Grid */}
              {queryResult && (
                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
                  <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2 text-slate-700 font-semibold">
                      {queryResult.error ? (
                        <AlertCircle className="w-4 h-4 text-rose-500" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      )}
                      <span>
                        {queryResult.error ? 'SQL Syntax Error' : `Returned ${queryResult.rowCount} Rows`}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1 text-slate-500 font-mono text-[11px]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{queryResult.executionTimeMs} ms</span>
                    </div>
                  </div>

                  {queryResult.error ? (
                    <div className="p-4 bg-rose-50 text-rose-700 font-mono text-xs border-t border-rose-100">
                      {queryResult.error}
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-80 overflow-y-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 border-b border-slate-200 font-mono text-[11px] text-slate-700">
                            {queryResult.columns.map((col, idx) => (
                              <th key={idx} className="p-2.5 font-bold whitespace-nowrap">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                          {queryResult.values.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-slate-50/80">
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="p-2.5 whitespace-nowrap text-slate-800">
                                  {cell === null ? (
                                    <span className="text-slate-400 italic">NULL</span>
                                  ) : (
                                    String(cell)
                                  )}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: INDEXES & OPTIMIZATION */}
      {activeTab === 'indexes' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900">SQL Indexing Strategy</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            The database uses targeted B-tree indexes to optimize high-frequency filtering, foreign key lookups, and sorting operations.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
              <p className="font-mono font-bold text-indigo-600">idx_students_roll</p>
              <p className="text-slate-700">Index on <code className="bg-white px-1 py-0.5 rounded">students(roll_number)</code></p>
              <p className="text-[11px] text-slate-500">Accelerates student roll lookup during login & fee searches.</p>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
              <p className="font-mono font-bold text-indigo-600">idx_rooms_block</p>
              <p className="text-slate-700">Index on <code className="bg-white px-1 py-0.5 rounded">rooms(block_id, status)</code></p>
              <p className="text-[11px] text-slate-500">Optimizes block filtering & vacant room matrix generation.</p>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
              <p className="font-mono font-bold text-indigo-600">idx_fee_status</p>
              <p className="text-slate-700">Index on <code className="bg-white px-1 py-0.5 rounded">fee_records(status, due_date)</code></p>
              <p className="text-[11px] text-slate-500">Speeds up overdue fee calculations and invoice filtering.</p>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
              <p className="font-mono font-bold text-indigo-600">idx_attendance_student_date</p>
              <p className="text-slate-700">Index on <code className="bg-white px-1 py-0.5 rounded">attendance(student_id, date)</code></p>
              <p className="text-[11px] text-slate-500">Ensures O(1) night roll-call attendance checks and date range queries.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
