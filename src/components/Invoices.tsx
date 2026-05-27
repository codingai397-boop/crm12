import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { Invoice } from '../types';
import { UploadCloud, FileSpreadsheet, Trash2, Loader2, Filter, FileText, ChevronDown, ChevronRight, Save, AlertCircle, LayoutGrid, List } from 'lucide-react';
import { resizeImage } from '../utils/imageResizer';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import gsap from 'gsap';
import Lenis from 'lenis';

export default function Invoices() {
  const { invoices, projects, addInvoice, updateInvoice, deleteInvoice } = useAppContext();
  const [isProcessing, setIsProcessing] = useState(false);
  const [filterMonth, setFilterMonth] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  
  const [expandedInvId, setExpandedInvId] = useState<string | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editTaxFiled, setEditTaxFiled] = useState(false);
  const [editAmountPaid, setEditAmountPaid] = useState<number>(0);
  const [editBaseAmount, setEditBaseAmount] = useState<number>(0);
  const [editGstRate, setEditGstRate] = useState<number>(18);
  const [isCustomGst, setIsCustomGst] = useState<boolean>(false);

  const calculateBaseFromTotal = (total: number, rate: number): number => {
    return Number((total / (1 + rate / 100)).toFixed(2));
  };

  const calculateTotalFromBase = (base: number, rate: number): number => {
    return Number((base * (1 + rate / 100)).toFixed(2));
  };

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
    });

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    if (containerRef.current) {
      gsap.fromTo(containerRef.current.children, 
        { y: 30, opacity: 0, rotateX: 5, transformPerspective: 1000 }, 
        { y: 0, opacity: 1, rotateX: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out' }
      );
    }

    return () => {
      lenis.destroy();
    };
  }, []);

  const filteredInvoices = invoices.filter(inv => {
    if (filterMonth && !inv.date.startsWith(filterMonth)) return false;
    if (filterProject && inv.projectId !== filterProject) return false;
    return true;
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!filterProject) {
      alert("Please select a Project first to assign this invoice to.");
      return;
    }

    setIsProcessing(true);
    try {
      let finalBase64 = "";
      if (file.type.startsWith('image/')) {
         finalBase64 = await resizeImage(file, 800, 800, 0.6);
      } else {
         finalBase64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
         });
      }
      
      const res = await fetch('/api/extract-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: finalBase64,
          mimeType: file.type
        })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to extract invoice');
      }

      const data = await res.json();
      
      // Append to state
      addInvoice({
        id: 'inv_' + Date.now(),
        projectId: filterProject,
        payee: data.payee || 'Unknown',
        amountPaid: Number(data.amountPaid) || 0,
        date: data.date || new Date().toISOString().split('T')[0],
        description: data.description || 'Processed invoice',
        category: data.category || 'Other',
        status: 'Pending',
        documentUrl: finalBase64,
        rawText: data.rawText || ''
      });
    } catch (err: any) {
       alert("Error processing invoice: " + err.message);
    } finally {
       setIsProcessing(false);
       if (e.target) e.target.value = '';
    }
  };

  const exportToCSV = () => {
    if (filteredInvoices.length === 0) return;
    
    const headers = ['Payee', 'Date', 'Description', 'Category', 'Status', 'Project', 'Amount (Rs)', 'Raw Text'];
    const rows = filteredInvoices.map(inv => {
      const proj = projects.find(p => p.id === inv.projectId);
      return [
        inv.payee, 
        inv.date, 
        inv.description, 
        inv.category,
        inv.status,
        proj ? proj.name : 'Unknown',
        inv.amountPaid.toString(),
        inv.rawText ? inv.rawText.replace(/"/g, '""').replace(/\n/g, ' ') : ''
      ].map(field => `"${field}"`).join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookkeeping_${filterMonth || 'all'}.csv`;
    a.click();
  };

  const exportToPDF = () => {
    if (filteredInvoices.length === 0) return;
    
    const doc = new jsPDF();
    doc.text('Bookkeeping Report', 14, 15);
    
    const tableColumn = ["Date", "Payee", "Category", "Status", "Project", "Amount (Rs)"];
    const tableRows = filteredInvoices.map(inv => {
      const proj = projects.find(p => p.id === inv.projectId);
      return [
        inv.date,
        inv.payee,
        inv.category,
        inv.status,
        proj ? proj.name : 'Unknown',
        inv.amountPaid.toString()
      ];
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 20,
    });

    doc.save(`bookkeeping_${filterMonth || 'all'}.pdf`);
  };

  const handleSaveNotes = (id: string) => {
    updateInvoice(id, { 
      description: editDesc, 
      detailedNotes: editNotes, 
      taxFiled: editTaxFiled,
      amountPaid: editAmountPaid 
    });
    setExpandedInvId(null);
  };

  const handleExpand = (inv: Invoice) => {
    if (expandedInvId === inv.id) {
      setExpandedInvId(null);
    } else {
      setExpandedInvId(inv.id);
      setEditDesc(inv.description || '');
      setEditNotes(inv.detailedNotes || '');
      setEditTaxFiled(!!inv.taxFiled);
      
      const total = inv.amountPaid || 0;
      const rate = 18; // Default initial assumed GST rate (18%)
      const base = calculateBaseFromTotal(total, rate);
      setEditAmountPaid(total);
      setEditBaseAmount(base);
      setEditGstRate(rate);
      setIsCustomGst(false);
    }
  };

  return (
    <div ref={containerRef} className="space-y-8 pb-10" style={{ perspective: '1000px' }}>
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl heavy-text uppercase tracking-widest mb-2">Bookkeeping</h1>
          <div className="h-2 w-32 bg-[#E63946] border-2 border-black"></div>
        </div>
        
        <div className="flex gap-4 flex-col sm:flex-row w-full md:w-auto">
          <div className="flex items-center bg-white border-2 border-black p-1">
             <button onClick={() => setViewMode('grid')} className={`p-1.5 transition-colors ${viewMode === 'grid' ? 'bg-[#FFB703] border-2 border-black shadow-[2px_2px_0_0_#000]' : 'hover:bg-gray-100'}`}>
               <LayoutGrid size={18} className="text-black" />
             </button>
             <button onClick={() => setViewMode('list')} className={`p-1.5 transition-colors ${viewMode === 'list' ? 'bg-[#FFB703] border-2 border-black shadow-[2px_2px_0_0_#000]' : 'hover:bg-gray-100'}`}>
               <List size={18} className="text-black" />
             </button>
          </div>
          <div className="flex gap-4">
            <button onClick={exportToCSV} className="px-4 py-2 bg-[#FFB703] text-black bauhaus-button flex items-center gap-2">
               <FileSpreadsheet size={18} /> Export CSV
            </button>
            <button onClick={exportToPDF} className="px-4 py-2 bg-[#1D3557] text-white bauhaus-button flex items-center gap-2">
               <FileText size={18} /> Export PDF
            </button>
          </div>
        </div>
      </header>

      <div className="bauhaus-card flex flex-col md:flex-row gap-6 p-6">
         <div className="flex-1 space-y-4">
             <h2 className="heavy-text uppercase flex items-center gap-2"><Filter size={18}/> Filters & Routing</h2>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                   <label className="text-xs font-light uppercase block mb-1">Target Project</label>
                   <select value={filterProject} onChange={e=>setFilterProject(e.target.value)} className="bauhaus-input py-2">
                     <option value="">-- View All / Select to Upload --</option>
                     {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                   </select>
                </div>
                <div>
                   <label className="text-xs font-light uppercase block mb-1">Month (YYYY-MM)</label>
                   <input type="month" value={filterMonth} onChange={e=>setFilterMonth(e.target.value)} className="bauhaus-input py-2" />
                </div>
             </div>
         </div>
         
         <div className="md:border-l-4 border-black md:pl-6 flex flex-col justify-center">
             <h2 className="heavy-text uppercase mb-2">Upload Invoice / Budget Entry</h2>
             <label className="cursor-pointer relative z-10 block w-full max-w-sm">
                <div 
                  className={`px-6 py-4 w-full border-3 border-black heavy-text uppercase tracking-widest flex justify-center items-center gap-2 transition-all rounded-[16px] ${isProcessing ? 'bg-gray-200 text-gray-500' : 'bg-[#1D3557] text-white active:translate-[2px_2px]'}`}
                  style={{
                    boxShadow: isProcessing 
                      ? 'none' 
                      : '4px 4px 0px 0px #000000, inset 4px 4px 6px rgba(255, 255, 255, 0.35), inset -4px -4px 6px rgba(0, 0, 0, 0.2)'
                  }}
                >
                  {isProcessing ? <div className="w-4 h-4 animate-bauhaus"></div> : <UploadCloud size={20} />}
                  {isProcessing ? 'Processing AI...' : 'One-Click Scan'}
                </div>
                <input 
                  type="file" 
                  accept="image/*,application/pdf"
                  className="hidden" 
                  onChange={handleFileUpload} 
                  disabled={isProcessing}
                />
             </label>
             <p className="text-[10px] uppercase font-light mt-2 font-mono max-w-[200px]">Select a project first to tie the incoming receipt to its budget.</p>
         </div>
      </div>

      {viewMode === 'list' ? (
        <div className="bauhaus-card overflow-hidden p-0 relative animate-fade-in">
          <div className="overflow-x-auto relative z-10">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-4 border-black bg-[#E0E5EC]">
                  <th className="p-4 w-10 border-r-4 border-black text-center"></th>
                  <th className="p-4 heavy-text uppercase text-sm border-r-4 border-black">Date</th>
                  <th className="p-4 heavy-text uppercase text-sm border-r-4 border-black">Payee</th>
                  <th className="p-4 heavy-text uppercase text-sm hidden md:table-cell border-r-4 border-black">Desc</th>
                  <th className="p-4 heavy-text uppercase text-sm border-r-4 border-black">Category</th>
                  <th className="p-4 heavy-text uppercase text-sm text-center border-r-4 border-black">Status</th>
                  <th className="p-4 heavy-text uppercase text-sm text-center border-r-4 border-black">Tax Filed</th>
                  <th className="p-4 heavy-text uppercase text-sm text-right border-r-4 border-black">GST</th>
                  <th className="p-4 heavy-text uppercase text-sm text-right border-r-4 border-black">Amount</th>
                  <th className="p-4 heavy-text uppercase text-sm text-center border-r-4 border-black">Doc</th>
                  <th className="p-4 heavy-text uppercase text-sm bg-black w-12 text-white text-center">Act</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.length === 0 ? (
                   <tr><td colSpan={10} className="p-8 text-center heavy-text uppercase text-gray-400">No invoices found for current filters</td></tr>
                ) : filteredInvoices.map((inv) => {
                  const isExpanded = expandedInvId === inv.id;
                  return (
                   <React.Fragment key={inv.id}>
                    <tr className={`border-b-4 border-black bg-white hover:bg-[#F4F4F0] transition-colors ${isExpanded ? 'bg-[#FFB703]' : ''}`}>
                      <td className="p-4 border-r-4 border-black text-center cursor-pointer hover:bg-black/10 transition-colors" onClick={() => handleExpand(inv)}>
                        {isExpanded ? <ChevronDown size={18} className="mx-auto" /> : <ChevronRight size={18} className="mx-auto" />}
                      </td>
                      <td className="p-4 font-mono text-sm whitespace-nowrap border-r-4 border-black">{inv.date}</td>
                      <td className="p-4 heavy-text border-r-4 border-black">
                        <div className="flex items-center gap-2">
                          <span>{inv.payee}</span>
                          {(() => {
                            let isUnpaidOrRecent = false;
                            if (!inv.taxFiled) {
                              if (inv.status !== 'Paid') {
                                isUnpaidOrRecent = true;
                              } else {
                                try {
                                  const invDate = new Date(inv.date);
                                  const currentDate = new Date('2026-05-26T02:25:13Z');
                                  const diffDays = Math.abs(currentDate.getTime() - invDate.getTime()) / (1000 * 60 * 60 * 24);
                                  isUnpaidOrRecent = diffDays <= 1000;
                                } catch {
                                  isUnpaidOrRecent = true;
                                }
                              }
                            }
                            return isUnpaidOrRecent ? (
                              <span 
                                className="text-orange-600 hover:text-orange-700 cursor-help inline-flex items-center shrink-0" 
                                title="Warning: Tax Not Filed for unpaid or recently processed invoice!"
                              >
                                <AlertCircle size={15} className="fill-amber-100 animate-pulse text-orange-500" />
                              </span>
                            ) : null;
                          })()}
                        </div>
                      </td>
                      <td className="p-4 text-sm hidden md:table-cell max-w-xs truncate border-r-4 border-black" title={inv.description}>{inv.description}</td>
                      <td className="p-4 text-sm heavy-text uppercase opacity-75 border-r-4 border-black">{inv.category}</td>
                      <td className="p-4 text-center border-r-4 border-black">
                        <span className={`text-[10px] heavy-text uppercase px-2 py-1 border-2 border-black ${inv.status === 'Paid' ? 'bg-[#1D3557] text-white' : 'bg-white text-black'}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="p-4 text-center border-r-4 border-black" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-2">
                          <input
                            type="checkbox"
                            checked={!!inv.taxFiled}
                            onChange={(e) => {
                              updateInvoice(inv.id, { taxFiled: e.target.checked });
                            }}
                            className="w-5 h-5 accent-[#E63946] border-2 border-black rounded cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                            title="Instant Save Tax Filing Status"
                          />
                          {inv.taxFiled ? (
                            <span className="text-[8px] font-mono font-black text-[#1D3557] uppercase bg-[#1D3557]/10 px-1 border border-[#1D3557]/20 rounded leading-none py-0.5 pointer-events-none">
                              FILED
                            </span>
                          ) : (() => {
                            let isUnpaidOrRecent = false;
                            if (inv.status !== 'Paid') {
                              isUnpaidOrRecent = true;
                            } else {
                              try {
                                const invDate = new Date(inv.date);
                                const currentDate = new Date('2026-05-26T02:25:13Z');
                                const diffDays = Math.abs(currentDate.getTime() - invDate.getTime()) / (1000 * 60 * 60 * 24);
                                isUnpaidOrRecent = diffDays <= 1000;
                              } catch {
                                isUnpaidOrRecent = true;
                              }
                            }
                            return isUnpaidOrRecent ? (
                              <span 
                                className="text-[9px] font-mono font-bold text-orange-600 bg-amber-50 px-1.5 py-0.5 border-2 border-orange-400 rounded leading-none flex items-center gap-1.5 animate-pulse shrink-0" 
                                title="Warning: Tax Not Filed"
                              >
                                <AlertCircle size={12} className="text-orange-500" />
                                UNFILED
                              </span>
                            ) : null;
                          })()}
                        </div>
                      </td>
                      <td className="p-4 font-mono font-light text-right border-r-4 border-black text-xs">
                        <div className="text-gray-500 line-through decoration-black/30">{Number((inv.amountPaid / 1.18).toFixed(2)).toLocaleString()}</div>
                        <div className="text-orange-600 font-bold">{(inv.amountPaid - Number((inv.amountPaid / 1.18).toFixed(2))).toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
                      </td>
                      <td className="p-4 font-mono font-light text-right border-r-4 border-black">{inv.amountPaid.toLocaleString()}</td>
                      <td className="p-4 text-center border-r-4 border-black">
                        {inv.documentUrl ? (
                           <span className="text-[#E63946] font-light text-xs uppercase" title="Expand to view Document">
                             Attached
                           </span>
                        ) : (
                           <span className="text-gray-400 text-xs italic">-</span>
                        )}
                      </td>
                      <td className="p-2 text-center cursor-pointer transition-colors hover:bg-[#E63946] hover:text-white border-l-4 border-black" onClick={() => deleteInvoice(inv.id)}>
                        <Trash2 size={18} className="mx-auto" />
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="border-b-4 border-black relative">
                        <td colSpan={10} className="p-0 bg-[#F4F4F0] border-t-2 border-black border-dashed">
                          <div className="flex flex-col lg:flex-row divide-y-4 divide-black lg:divide-y-0 lg:divide-x-4 divide-black">
                            <div className="flex-1 p-6 space-y-6 bg-white min-h-[300px]">
                              <div className="flex justify-between items-center mb-6">
                                <h3 className="text-2xl heavy-text uppercase">Invoice Ledger Details</h3>
                                <button onClick={() => handleSaveNotes(inv.id)} className="bauhaus-button py-2 px-4 bg-[#1D3557] text-white flex items-center gap-2">
                                  <Save size={16} /> Save Notes
                                </button>
                              </div>
                              
                              <div className="space-y-4">
                                <div>
                                  <label className="block heavy-text text-xs uppercase mb-1">Ledger Description</label>
                                  <input 
                                    value={editDesc} 
                                    onChange={e => setEditDesc(e.target.value)} 
                                    className="bauhaus-input text-sm" 
                                    placeholder="Short description..."
                                  />
                                </div>
                                
                                <div>
                                  <label className="block heavy-text text-xs uppercase mb-1">Detailed Log Notes</label>
                                  <textarea 
                                    value={editNotes} 
                                    onChange={e => setEditNotes(e.target.value)} 
                                    className="bauhaus-input text-sm min-h-[100px] resize-y" 
                                    placeholder="Add extended context, approval notes, or tracking details here..."
                                  />
                                </div>
  
                                {/* GST Calculator */}
                                <div className="p-4 bg-[#EDF2F7] border-4 border-black rounded-[12px] shadow-[4px_4px_0_0_#000] space-y-3.5">
                                  <div className="flex justify-between items-center border-b-2 border-black pb-2 mb-2">
                                    <span className="text-xs heavy-text uppercase tracking-wider font-black text-black">
                                      GST Calculator
                                    </span>
                                  </div>
  
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    {/* GST Rate Preset Select */}
                                    <div>
                                      <label className="block text-[10px] heavy-text uppercase mb-1 font-extrabold text-black">
                                        GST Rate (%)
                                      </label>
                                      <div className="flex flex-col gap-2">
                                        <select
                                          value={isCustomGst ? 'custom' : editGstRate}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            if (val === 'custom') {
                                              setIsCustomGst(true);
                                            } else {
                                              setIsCustomGst(false);
                                              const rate = Number(val);
                                              setEditGstRate(rate);
                                              const total = calculateTotalFromBase(editBaseAmount, rate);
                                              setEditAmountPaid(total);
                                            }
                                          }}
                                          className="bauhaus-input text-xs py-1.5 font-mono"
                                        >
                                          <option value="0">0%</option>
                                          <option value="5">5%</option>
                                          <option value="12">12%</option>
                                          <option value="18">18%</option>
                                          <option value="28">28%</option>
                                          <option value="custom">Custom...</option>
                                        </select>
  
                                        {isCustomGst && (
                                          <div className="relative animate-fade-in mt-1">
                                            <input
                                              type="number"
                                              min="0"
                                              max="100"
                                              step="0.1"
                                              value={editGstRate}
                                              onChange={(e) => {
                                                const rate = Number(e.target.value) || 0;
                                                setEditGstRate(rate);
                                                const total = calculateTotalFromBase(editBaseAmount, rate);
                                                setEditAmountPaid(total);
                                              }}
                                              className="bauhaus-input text-xs py-1.5 pr-6 font-mono"
                                              placeholder="Enter %"
                                            />
                                            <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-gray-400">%</span>
                                          </div>
                                        )}
                                      </div>
                                    </div>
  
                                    {/* Base Amount Input */}
                                    <div>
                                      <label className="block text-[10px] heavy-text uppercase mb-1 font-extrabold text-black">
                                        Base Amount
                                      </label>
                                      <div className="relative">
                                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold"></span>
                                        <input
                                          type="number"
                                          min="0"
                                          step="0.01"
                                          value={editBaseAmount || ''}
                                          onChange={(e) => {
                                            const val = Number(e.target.value) || 0;
                                            setEditBaseAmount(val);
                                            const total = calculateTotalFromBase(val, editGstRate);
                                            setEditAmountPaid(total);
                                          }}
                                          className="bauhaus-input text-xs pl-6 py-1.5 font-mono"
                                          placeholder="0.00"
                                        />
                                      </div>
                                    </div>
  
                                    {/* Total Amount */}
                                    <div>
                                      <label className="block text-[10px] heavy-text uppercase mb-1 font-extrabold text-black">
                                        Total Amount (Incl. GST)
                                      </label>
                                      <div className="relative">
                                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold"></span>
                                        <input
                                          type="number"
                                          min="0"
                                          step="0.01"
                                          value={editAmountPaid || ''}
                                          onChange={(e) => {
                                            const val = Number(e.target.value) || 0;
                                            setEditAmountPaid(val);
                                            const base = calculateBaseFromTotal(val, editGstRate);
                                            setEditBaseAmount(base);
                                          }}
                                          className="bauhaus-input text-xs pl-6 py-1.5 font-mono bg-[#FFFBEB] font-bold"
                                          placeholder="0.00"
                                        />
                                      </div>
                                    </div>
                                  </div>
  
                                  {/* GST Math Breakdown */}
                                  <div className="bg-black/5 p-2 rounded border border-black/10 flex justify-between text-[11px] font-mono leading-none font-semibold">
                                    <div className="text-gray-600">
                                      Base: <span className="font-bold text-black font-mono">{editBaseAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="text-orange-600">
                                      GST ({editGstRate}%): <span className="font-bold font-mono">{(editAmountPaid - editBaseAmount >= 0 ? editAmountPaid - editBaseAmount : 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>
                                    <div className="text-emerald-700 font-bold">
                                      Total: <span className="font-bold font-mono text-black">{editAmountPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                    </div>
                                  </div>
                                </div>
  
                                <div className="flex flex-col gap-3 p-3 bg-[#FAF9F5] border-2 border-black rounded-[8px] shadow-[2px_2px_0_0_#000]">
                                  <div className="flex items-center gap-3">
                                    <input 
                                      type="checkbox" 
                                      id={`edit-tax-${inv.id}`}
                                      checked={editTaxFiled} 
                                      onChange={e => setEditTaxFiled(e.target.checked)} 
                                      className="w-5 h-5 accent-[#E63946] border-2 border-black rounded cursor-pointer"
                                    />
                                    <label htmlFor={`edit-tax-${inv.id}`} className="heavy-text text-xs uppercase cursor-pointer select-none font-bold">
                                      Tax Filing Complete & Logged
                                    </label>
                                  </div>
                                  <button onClick={() => handleSaveNotes(inv.id)} className="bauhaus-button py-2 px-4 bg-[#FFB703] text-black text-xs self-start flex items-center gap-2 mt-2">
                                    <Save size={14} /> Tax Save / Save All Changes
                                  </button>
                                  <div className="border-t-2 border-black/10 pt-2 mt-1">
                                    <label className="block text-[10px] heavy-text uppercase mb-1 font-extrabold text-[#E63946]">Explicit Tax Amount Column</label>
                                    <input type="number" readOnly value={(editAmountPaid - editBaseAmount).toFixed(2)} className="bauhaus-input text-xs py-1.5 font-mono opacity-70 bg-gray-100" />
                                    <p className="text-[9px] uppercase font-bold text-gray-500 mt-1">Calculated from GST math above.</p>
                                  </div>
                                </div>
  
                                {inv.rawText && (
                                  <div className="mt-8 pt-4 border-t-4 border-black border-dashed">
                                    <label className="block heavy-text text-xs uppercase mb-2">Raw Data Dump from AI Lens</label>
                                    <div className="bg-[#2D3436] text-white p-4 font-mono text-xs max-h-40 overflow-y-auto border-4 border-black">
                                      <pre className="whitespace-pre-wrap">{inv.rawText}</pre>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            <div className="w-full lg:w-1/3 p-6 bg-[#E0E5EC] flex flex-col pt-6 lg:pt-6">
                               <h4 className="heavy-text uppercase text-xs mb-4">Attached Document</h4>
                               {inv.documentUrl ? (
                                 <div className="bg-white border-4 border-black p-2 flex-1 flex items-center justify-center min-h-[250px] shadow-[4px_4px_0_0_#000]">
                                   <img src={inv.documentUrl} alt="Invoice Document" className="max-w-full max-h-[300px] object-contain" />
                                 </div>
                               ) : (
                                 <div className="flex-1 flex items-center justify-center border-4 border-dashed border-black/20 opacity-50 heavy-text uppercase text-center p-4">
                                    No Document Attached
                                 </div>
                               )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                   </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-fade-in">
          {filteredInvoices.length === 0 ? (
            <div className="col-span-full bauhaus-card p-10 flex items-center justify-center border-dashed border-4 border-black/20 bg-white">
               <span className="heavy-text uppercase text-xl opacity-50">No invoices found</span>
            </div>
          ) : filteredInvoices.map((inv) => {
             return (
               <div key={inv.id} className="bauhaus-card p-0 flex flex-col bg-white hover:-translate-y-2 transition-transform hover:shadow-[8px_8px_0_0_#000]">
                 <div className="p-4 border-b-4 border-black flex justify-between items-center bg-[#F4F4F0]">
                   <span className="heavy-text text-[10px] sm:text-xs uppercase pointer-events-none font-bold bg-[#E63946] text-white px-2 py-1 rounded shadow-[2px_2px_0_0_#000]">
                     {inv.category || 'Other'}
                   </span>
                   <div className="flex items-center gap-3">
                     <span className="heavy-text text-[10px] uppercase pointer-events-none opacity-60">
                       {inv.date}
                     </span>
                     <button onClick={() => deleteInvoice(inv.id)} className="text-[#E63946] hover:scale-110 transition-transform">
                       <Trash2 size={16} />
                     </button>
                   </div>
                 </div>
                 
                 <div className="p-5 flex-1 flex flex-col">
                    <h3 className="text-xl heavy-text uppercase mb-1 leading-snug">{inv.payee}</h3>
                    <p className="font-mono text-xs font-light opacity-80 uppercase tracking-widest text-[#1D3557] max-w-full truncate">{inv.description || 'No description'}</p>
                    
                    <div className="my-6 space-y-1">
                      <div className="font-mono text-2xl font-black bg-[#FFB703] text-black px-3 py-1 inline-block border-2 border-black shadow-[4px_4px_0_0_#000]">
                        {inv.amountPaid.toLocaleString()}
                      </div>
                      <div className="text-[10px] heavy-text uppercase text-gray-500 font-bold ml-1">
                        incl. GST: {(inv.amountPaid - Number((inv.amountPaid / 1.18).toFixed(2))).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </div>
                    </div>

                    <div className="mt-auto space-y-3 pt-4 border-t-2 border-black border-dashed">
                      <div className="flex justify-between items-center">
                        <span className={`text-[10px] heavy-text uppercase px-2 py-1 border-2 border-black ${inv.status === 'Paid' ? 'bg-[#1D3557] text-white' : 'bg-[#FFB703] text-black'}`}>
                          {inv.status}
                        </span>
                        
                        <div className="flex items-center gap-2">
                           {inv.taxFiled ? (
                              <span className="text-[10px] font-mono font-black text-[#1D3557] uppercase bg-[#1D3557]/10 px-1.5 py-0.5 border-2 border-[#1D3557]/20 rounded leading-none">FILED</span>
                           ) : (
                              <span className="text-[10px] font-mono font-bold text-orange-600 bg-amber-50 px-1.5 py-0.5 border-2 border-orange-400 rounded leading-none flex items-center gap-1 shrink-0">
                                <AlertCircle size={10} className="text-orange-500" /> UNFILED
                              </span>
                           )}
                           <input
                            type="checkbox"
                            checked={!!inv.taxFiled}
                            onChange={(e) => updateInvoice(inv.id, { taxFiled: e.target.checked })}
                            className="w-4 h-4 accent-[#E63946] border-2 border-black rounded cursor-pointer"
                            title="Instant Save Tax Filing Status"
                          />
                        </div>
                      </div>
                      
                      <button 
                        onClick={() => {
                          setViewMode('list'); 
                          setExpandedInvId(inv.id);
                        }}
                        className="w-full mt-2 py-2 bg-black text-white hover:bg-gray-800 transition-colors uppercase text-[10px] tracking-widest font-bold border-2 border-black shadow-[2px_2px_0_0_#FFB703]"
                      >
                        Edit Details / GST
                      </button>
                    </div>
                 </div>
               </div>
             )
          })}
        </div>
      )}
    </div>
  );
}
