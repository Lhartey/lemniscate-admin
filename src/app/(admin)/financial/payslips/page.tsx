'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { payslipAPI, userAPI, CommissionPayslip, CommissionFee, Region, handleAPIError } from '@/lib/api';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const now = new Date();

function money(v: string | number | null | undefined) {
  const n = Number(v ?? 0);
  return `₵${n.toFixed(2)}`;
}

const statusStyle: Record<string, string> = {
  paid: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300',
  draft: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  processing: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  failed: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
};

export default function CommissionPayslipsPage() {
  const initial = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const [year, setYear] = useState(initial.getFullYear());
  const [month, setMonth] = useState(initial.getMonth() + 1);
  const [recipientType, setRecipientType] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [regionId, setRegionId] = useState<number | ''>('');
  const [negativesOnly, setNegativesOnly] = useState(false);

  const [regions, setRegions] = useState<Region[]>([]);
  const [payslips, setPayslips] = useState<CommissionPayslip[]>([]);
  const [fees, setFees] = useState<CommissionFee[]>([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    userAPI.getRegions().then(setRegions).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const region_id = regionId === '' ? undefined : Number(regionId);
      const listPromise = negativesOnly
        ? payslipAPI.negatives({ year, month, region_id })
        : payslipAPI.listPayslips({
            year,
            month,
            recipient_type: recipientType || undefined,
            status: statusFilter || undefined,
            region_id,
          });
      const [ps, fs] = await Promise.all([listPromise, payslipAPI.listFees()]);
      setPayslips(ps);
      setFees(fs);
    } catch (e) {
      toast.error(`Failed to load payslips: ${handleAPIError(e)}`);
    } finally {
      setLoading(false);
    }
  }, [year, month, recipientType, statusFilter, regionId, negativesOnly]);

  useEffect(() => { load(); }, [load]);

  const handleProcess = async () => {
    setProcessing(true);
    try {
      const r = await payslipAPI.processMonth(year, month);
      toast.success(`Processed ${MONTHS[month - 1]} ${year}: ${r.payslips_created} payslip(s), ${r.settled_to_wallet} wallet-settled, ${r.awaiting_momo_disbursement} awaiting momo.`);
      await load();
    } catch (e) {
      toast.error(handleAPIError(e));
    } finally {
      setProcessing(false);
    }
  };

  const handlePayMonth = async () => {
    try {
      const r = await payslipAPI.payMonth(year, month);
      toast.success(`Queued ${r.queued} momo disbursement(s) for ${MONTHS[month - 1]} ${year}.`);
      await load();
    } catch (e) {
      toast.error(handleAPIError(e));
    }
  };

  const handlePayOne = async (id: number) => {
    try {
      await payslipAPI.payPayslip(id);
      toast.success('Disbursement queued.');
      await load();
    } catch (e) {
      toast.error(handleAPIError(e));
    }
  };

  const totals = payslips.reduce(
    (acc, p) => {
      acc.gross += Number(p.gross_commission);
      acc.fees += Number(p.total_fees);
      acc.net += Number(p.net_payable);
      return acc;
    },
    { gross: 0, fees: 0, net: 0 }
  );

  const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - i);

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Commission Payslips</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Process a completed month into immutable monthly payslips. Wallet destinations settle instantly; momo
          destinations are disbursed via the payment gateway. GPRS &amp; other fees apply to momo payouts only.
        </p>
      </div>

      {/* Controls */}
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">Month</label>
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-700 dark:text-white text-sm">
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">Year</label>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-700 dark:text-white text-sm">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">Recipient</label>
          <select value={recipientType} onChange={(e) => setRecipientType(e.target.value)} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-700 dark:text-white text-sm">
            <option value="">All</option>
            <option value="lmc">LMC</option>
            <option value="retailer">Retailer</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">Status</label>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} disabled={negativesOnly} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-700 dark:text-white text-sm disabled:opacity-50">
            <option value="">All</option>
            <option value="draft">Draft</option>
            <option value="processing">Processing</option>
            <option value="paid">Paid</option>
            <option value="failed">Failed</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">Region</label>
          <select value={regionId} onChange={(e) => setRegionId(e.target.value === '' ? '' : Number(e.target.value))} className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-700 dark:text-white text-sm">
            <option value="">All regions</option>
            {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 pb-2">
          <input type="checkbox" checked={negativesOnly} onChange={(e) => setNegativesOnly(e.target.checked)} className="rounded" />
          Negatives only
        </label>
        <div className="flex-1" />
        <button onClick={handleProcess} disabled={processing} className="px-4 py-2 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50">
          {processing ? 'Processing…' : `Process ${MONTHS[month - 1]} ${year}`}
        </button>
        <button onClick={handlePayMonth} className="px-4 py-2 text-sm font-medium rounded-md text-white bg-emerald-600 hover:bg-emerald-700">
          Pay Month (momo)
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Payslips', value: String(payslips.length) },
          { label: 'Gross', value: money(totals.gross) },
          { label: 'Fees (momo)', value: money(totals.fees) },
          { label: 'Net Payable', value: money(totals.net) },
        ].map((c) => (
          <div key={c.label} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3">
            <div className="text-xs text-gray-500 dark:text-gray-400">{c.label}</div>
            <div className="text-lg font-semibold text-gray-900 dark:text-white">{c.value}</div>
          </div>
        ))}
      </div>

      {/* Payslips table */}
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 dark:bg-gray-900/40 text-gray-500 dark:text-gray-400">
            <tr>
              {['Recipient', 'Type', 'Dest', 'Gross', 'Fees', 'Carry-in', 'Net', 'Carry-out', 'Status', ''].map((h) => (
                <th key={h} className="px-3 py-2 text-left font-medium whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
            {loading ? (
              <tr><td colSpan={10} className="px-3 py-6 text-center text-gray-400">Loading…</td></tr>
            ) : payslips.length === 0 ? (
              <tr><td colSpan={10} className="px-3 py-6 text-center text-gray-400">No payslips for this month. Click “Process” to generate them.</td></tr>
            ) : payslips.map((p) => (
              <tr key={p.id} className="text-gray-800 dark:text-gray-200">
                <td className="px-3 py-2 whitespace-nowrap">#{p.recipient_user_id}</td>
                <td className="px-3 py-2 capitalize">{p.recipient_type}</td>
                <td className="px-3 py-2">{p.destination === 'wallet' ? 'Wallet' : 'Momo'}</td>
                <td className="px-3 py-2">{money(p.gross_commission)}</td>
                <td className="px-3 py-2">{money(p.total_fees)}</td>
                <td className="px-3 py-2">{money(p.carry_forward_in)}</td>
                <td className="px-3 py-2 font-medium">{money(p.net_payable)}</td>
                <td className={`px-3 py-2 ${Number(p.carry_forward_out) < 0 ? 'text-red-600' : ''}`}>{money(p.carry_forward_out)}</td>
                <td className="px-3 py-2"><span className={`px-2 py-0.5 rounded-full text-xs ${statusStyle[p.status] || ''}`}>{p.status}</span></td>
                <td className="px-3 py-2">
                  {p.destination === 'external_gateway' && p.status !== 'paid' && Number(p.net_payable) > 0 && (
                    <button onClick={() => handlePayOne(p.id)} className="px-2 py-1 text-xs rounded bg-emerald-600 text-white hover:bg-emerald-700">Pay</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Fees */}
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Commission Fees (applied to momo payouts)</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-gray-500 dark:text-gray-400">
              <tr>{['Name', 'Type', 'Value', 'Applies to', 'Active'].map((h) => <th key={h} className="px-3 py-1 text-left font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {fees.length === 0 ? (
                <tr><td colSpan={5} className="px-3 py-3 text-gray-400">No fees configured.</td></tr>
              ) : fees.map((f) => (
                <tr key={f.id} className="text-gray-800 dark:text-gray-200">
                  <td className="px-3 py-2">{f.name}</td>
                  <td className="px-3 py-2 capitalize">{f.fee_type}</td>
                  <td className="px-3 py-2">{f.fee_type === 'flat' ? money(f.value) : `${Number(f.value)}%`}</td>
                  <td className="px-3 py-2 capitalize">{f.applies_to}</td>
                  <td className="px-3 py-2">
                    <button
                      onClick={async () => { try { await payslipAPI.updateFee(f.id, { is_active: !f.is_active }); await load(); } catch (e) { toast.error(handleAPIError(e)); } }}
                      className={`px-2 py-0.5 rounded-full text-xs ${f.is_active ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'}`}
                    >
                      {f.is_active ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
