import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { IndianRupee, Filter } from 'lucide-react';

export default function Taxes() {
  const { invoices } = useAppContext();
  const [filterMonth, setFilterMonth] = useState('all');

  const uniqueMonths = Array.from(new Set(invoices.map(i => i.date.substring(0, 7)))).sort().reverse();
  const filteredInvoices = invoices.filter(inv => filterMonth === 'all' || inv.date.startsWith(filterMonth));

  // Taxes are 18% GST built into the total paid amount (inclusive GST)
  // Base = Total / 1.18, GST = Total - Base
  let totalBase = 0;
  let totalGst = 0;
  let totalFiledGst = 0;
  let totalUnfiledGst = 0;

  filteredInvoices.forEach(inv => {
    const base = Number((inv.amountPaid / 1.18).toFixed(2));
    const gst = inv.amountPaid - base;
    
    totalBase += base;
    totalGst += gst;
    if (inv.taxFiled) {
      totalFiledGst += gst;
    } else {
      totalUnfiledGst += gst;
    }
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl heavy-text uppercase tracking-widest mb-2">Tax Ledger</h1>
          <div className="h-2 w-32 bg-[#FFB703] border-2 border-black"></div>
        </div>
        
        <div className="flex items-center gap-2 bg-white border-2 border-black px-3 py-2 shadow-[2px_2px_0_0_#000]">
          <Filter size={16} />
          <select value={filterMonth} onChange={e => setFilterMonth(e.target.value)} className="bg-transparent text-sm heavy-text uppercase outline-none cursor-pointer">
            <option value="all">Total Cumulative</option>
            {uniqueMonths.map(m => (
              <option key={m} value={m}>{new Date(m + '-01').toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</option>
            ))}
          </select>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 animate-fade-in">
        <div className="bauhaus-card flex flex-col p-6 animate-fade-in transition-transform hover:-translate-y-1" style={{ animationDelay: '0.1s' }}>
          <span className="heavy-text text-sm uppercase opacity-60 mb-2">Total Subject Base</span>
          <div className="flex items-center gap-2">
            <div className="text-3xl font-mono font-black break-all">{totalBase.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
          </div>
        </div>
        <div className="bauhaus-card flex flex-col p-6 animate-fade-in transition-transform hover:-translate-y-1 bg-[#F4F4F0]" style={{ animationDelay: '0.2s' }}>
          <span className="heavy-text text-sm uppercase opacity-90 mb-2">Total GST (18%)</span>
          <div className="flex items-center gap-2">
            <div className="text-3xl font-mono font-black text-[#1D3557] break-all">{totalGst.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
          </div>
        </div>
        <div className="bauhaus-card flex flex-col p-6 animate-fade-in transition-transform hover:-translate-y-1 bg-green-50 border-green-800 border-b-8" style={{ animationDelay: '0.3s' }}>
          <span className="heavy-text text-sm uppercase opacity-80 mb-2 text-green-900">Total Tax Filed</span>
          <div className="flex items-center gap-2">
            <div className="text-3xl font-mono font-black text-green-700 break-all">{totalFiledGst.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
          </div>
        </div>
        <div className="bauhaus-card flex flex-col p-6 animate-fade-in transition-transform hover:-translate-y-1 bg-red-50 border-red-800 border-b-8" style={{ animationDelay: '0.4s' }}>
          <span className="heavy-text text-sm uppercase opacity-80 mb-2 text-red-900">Pending Tax Filing</span>
          <div className="flex items-center gap-2">
            <div className="text-3xl font-mono font-black text-red-700 break-all">{totalUnfiledGst.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
          </div>
        </div>
      </div>

      <div className="bauhaus-card p-0 overflow-hidden relative">
        <div className="bg-[#1D3557] text-white p-4 heavy-text uppercase">
          Month-over-Month Tax Breakdown
        </div>
        <div className="p-6">
          <table className="w-full text-left border-collapse font-mono text-sm">
            <thead>
              <tr className="border-b-2 border-black/20 text-gray-500">
                <th className="pb-3 pr-4">Month</th>
                <th className="pb-3 px-4 text-right">Invoices</th>
                <th className="pb-3 px-4 text-right">Base Total</th>
                <th className="pb-3 px-4 text-right">Filed GST</th>
                <th className="pb-3 pl-4 text-right">Unfiled GST</th>
              </tr>
            </thead>
            <tbody>
              {uniqueMonths.map(m => {
                const monthInvs = filteredInvoices.filter(i => i.date.startsWith(m));
                if (monthInvs.length === 0) return null;
                
                let b = 0, filed = 0, unfiled = 0;
                monthInvs.forEach(i => {
                  const base = Number((i.amountPaid / 1.18).toFixed(2));
                  const gst = i.amountPaid - base;
                  b += base;
                  if (i.taxFiled) filed += gst;
                  else unfiled += gst;
                });

                return (
                  <tr key={m} className="border-b border-black/10 hover:bg-black/5">
                    <td className="py-4 pr-4 heavy-text uppercase">{new Date(m + '-01').toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</td>
                    <td className="py-4 px-4 text-right">{monthInvs.length}</td>
                    <td className="py-4 px-4 text-right">{b.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                    <td className="py-4 px-4 text-right text-green-700 font-bold">{filed.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                    <td className="py-4 pl-4 text-right text-red-700 font-bold">{unfiled.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                  </tr>
                );
              })}
              {uniqueMonths.length === 0 && (
                <tr>
                   <td colSpan={5} className="text-center py-6 text-gray-400 italic">No invoices found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
