import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { FeeRecord } from '../types';
import {
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  Search,
  Filter,
  Printer,
  Plus,
  Receipt,
  FileCheck,
} from 'lucide-react';

export const FeeManagementView: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const [fees, setFees] = useState<FeeRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // Payment Modal State
  const [selectedFee, setSelectedFee] = useState<FeeRecord | null>(null);
  const [payAmount, setPayAmount] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Receipt Modal State
  const [receiptFee, setReceiptFee] = useState<FeeRecord | null>(null);

  const fetchFees = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/fees');
      if (res.ok) {
        const data = await res.json();
        setFees(data);
      }
    } catch (e) {
      console.error('Failed to fetch fee records:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFees();
  }, []);

  const handlePay = async () => {
    if (!selectedFee || !payAmount) return;

    try {
      setIsSubmitting(true);
      const res = await apiFetch('/api/fees/pay', {
        method: 'POST',
        body: JSON.stringify({
          feeId: selectedFee.id,
          amount: Number(payAmount),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || 'Payment failed');
        return;
      }

      alert('Payment processed successfully!');
      setSelectedFee(null);
      setPayAmount('');
      fetchFees();
    } catch (e: any) {
      alert('Error logging payment: ' + e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredFees = fees.filter((f) => {
    if (statusFilter !== 'all' && f.status !== statusFilter) return false;
    if (
      searchTerm &&
      !f.student_name?.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !f.roll_number?.toLowerCase().includes(searchTerm.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const totalDueSum = fees.reduce((acc, curr) => acc + curr.amount_due, 0);
  const totalPaidSum = fees.reduce((acc, curr) => acc + curr.amount_paid, 0);
  const totalPendingSum = totalDueSum - totalPaidSum;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Title Bar */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Hostel Fee & Financial Management</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track hostel accommodation fees, mess charges, invoice statuses, and transaction logs.
          </p>
        </div>
      </div>

      {/* Financial Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Invoiced</p>
            <p className="text-xl font-extrabold text-slate-900 mt-1">₹{totalDueSum.toLocaleString()}</p>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Total Collected</p>
            <p className="text-xl font-extrabold text-emerald-600 mt-1">₹{totalPaidSum.toLocaleString()}</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">Outstanding Dues</p>
            <p className="text-xl font-extrabold text-rose-600 mt-1">₹{totalPendingSum.toLocaleString()}</p>
          </div>
          <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search student or roll number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none"
          >
            <option value="all">All Invoices</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading fee records...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="p-3.5 pl-5">Student</th>
                  <th className="p-3.5">Fee Category</th>
                  <th className="p-3.5">Due Date</th>
                  <th className="p-3.5">Amount Due</th>
                  <th className="p-3.5">Amount Paid</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Transaction Ref</th>
                  <th className="p-3.5 text-right pr-5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredFees.map((fee) => {
                  const isPaid = fee.status === 'paid';
                  const isOverdue = fee.status === 'overdue';

                  return (
                    <tr key={fee.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="p-3.5 pl-5">
                        <p className="font-semibold text-slate-900">{fee.student_name || 'Student'}</p>
                        <p className="text-[11px] text-slate-500">{fee.roll_number}</p>
                      </td>
                      <td className="p-3.5 capitalize font-medium text-slate-700">
                        {fee.fee_type.replace('_', ' ')}
                      </td>
                      <td className="p-3.5 font-medium text-slate-600">{fee.due_date}</td>
                      <td className="p-3.5 font-bold text-slate-900">₹{fee.amount_due.toLocaleString()}</td>
                      <td className="p-3.5 font-bold text-emerald-600">₹{fee.amount_paid.toLocaleString()}</td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                            isPaid
                              ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                              : isOverdue
                              ? 'bg-rose-50 text-rose-600 border-rose-200'
                              : 'bg-amber-50 text-amber-600 border-amber-200'
                          }`}
                        >
                          {isPaid && <CheckCircle2 className="w-3 h-3" />}
                          {isOverdue && <AlertCircle className="w-3 h-3" />}
                          <span>{fee.status.toUpperCase()}</span>
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-500 font-mono text-[11px]">
                        {fee.transaction_ref || '—'}
                      </td>
                      <td className="p-3.5 text-right pr-5 space-x-2">
                        {!isPaid && (
                          <button
                            onClick={() => {
                              setSelectedFee(fee);
                              setPayAmount(String(fee.amount_due - fee.amount_paid));
                            }}
                            className="px-3 py-1.5 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 shadow-sm"
                          >
                            Pay / Log Fee
                          </button>
                        )}
                        {isPaid && (
                          <button
                            onClick={() => setReceiptFee(fee)}
                            className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl font-semibold flex items-center space-x-1 inline-flex"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Receipt</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pay Modal */}
      {selectedFee && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
            <h3 className="text-lg font-bold text-slate-900">Process Fee Payment</h3>
            <p className="text-xs text-slate-500 mt-1">
              Invoice for {selectedFee.student_name} ({selectedFee.roll_number})
            </p>

            <div className="my-4 bg-slate-50 p-3 rounded-2xl border border-slate-200/80 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Amount Due:</span>
                <span className="font-semibold text-slate-900">₹{selectedFee.amount_due}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Already Paid:</span>
                <span className="font-semibold text-emerald-600">₹{selectedFee.amount_paid}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-slate-200">
                <span className="font-bold text-slate-700">Remaining Balance:</span>
                <span className="font-bold text-rose-600">
                  ₹{selectedFee.amount_due - selectedFee.amount_paid}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">Payment Amount (₹):</label>
              <input
                type="number"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="mt-6 flex items-center justify-end space-x-2">
              <button
                onClick={() => setSelectedFee(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handlePay}
                disabled={isSubmitting || !payAmount}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
              >
                {isSubmitting ? 'Processing...' : 'Confirm Payment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal */}
      {receiptFee && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150 text-slate-800">
            <div className="border-b border-slate-200 pb-4 mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Hostel Management Official Receipt</h2>
                <p className="text-[11px] text-slate-500">Transaction Ref: {receiptFee.transaction_ref}</p>
              </div>
              <FileCheck className="w-8 h-8 text-emerald-600" />
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Student Name:</span>
                <span className="font-semibold text-slate-900">{receiptFee.student_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Roll Number:</span>
                <span className="font-mono text-slate-900">{receiptFee.roll_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fee Description:</span>
                <span className="font-semibold capitalize">{receiptFee.fee_type.replace('_', ' ')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Date:</span>
                <span className="font-semibold text-slate-900">{receiptFee.payment_date}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-100 font-bold text-sm">
                <span>Total Amount Paid:</span>
                <span className="text-emerald-600">₹{receiptFee.amount_paid.toLocaleString()}</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end space-x-2">
              <button
                onClick={() => setReceiptFee(null)}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800"
              >
                Close Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
