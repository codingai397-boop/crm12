import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { Trash2, Link as LinkIcon, Download, Filter, IndianRupee, LayoutGrid, List } from 'lucide-react';
import { resizeImage } from '../utils/imageResizer';

export default function Expenditures() {
  const { expenditures, projects, vendors, addExpenditure, deleteExpenditure, currentUser } = useAppContext();
  const [showAddForm, setShowAddForm] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filterProject, setFilterProject] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterMonth, setFilterMonth] = useState<string>('all');
  const [sortKey, setSortKey] = useState<'paidTo' | 'category' | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [formData, setFormData] = useState({
    amount: '', purpose: '', paidTo: '', projectId: '', personName: '', attachmentData: '', category: 'Material' as 'Material' | 'Labour' | 'Others', taxFiled: false
  });

  useEffect(() => {
    const hashData = window.location.hash;
    const match = hashData.match(/[?&]id=([^&]+)/) || hashData.match(/[?&]projectId=([^&]+)/);
    if (match && match[1]) {
      const pId = match[1];
      const foundProj = projects.find(p => p.id === pId);
      if (foundProj) {
        setFormData(prev => ({
          ...prev,
          projectId: foundProj.id,
          personName: currentUser?.name || ''
        }));
        setFilterProject(foundProj.id);
        setShowAddForm(true);
      }
    }
  }, [projects, currentUser]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        try {
          const compressedBase64 = await resizeImage(file, 800, 800, 0.6);
          setFormData({ ...formData, attachmentData: compressedBase64 });
        } catch (err) {
          console.error("Image resize failed", err);
        }
      } else {
        const reader = new FileReader();
        reader.onloadend = () => {
          setFormData({ ...formData, attachmentData: reader.result as string });
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addExpenditure({
      id: 'exp_' + Date.now(),
      amount: Number(formData.amount),
      purpose: formData.purpose,
      paidTo: formData.paidTo,
      projectId: formData.projectId,
      personName: formData.personName,
      attachmentData: formData.attachmentData,
      category: formData.category,
      taxFiled: formData.taxFiled,
      date: new Date().toISOString()
    });
    setFormData({ amount: '', purpose: '', paidTo: '', projectId: '', personName: '', attachmentData: '', category: 'Material', taxFiled: false });
    setShowAddForm(false);
  };

  const filteredExpenditures = expenditures.filter(exp => {
    if (filterProject !== 'all' && exp.projectId !== filterProject) return false;
    if (filterCategory !== 'all' && exp.category !== filterCategory) return false;
    
    if (filterMonth !== 'all') {
      const expDate = new Date(exp.date);
      const m = (expDate.getMonth() + 1).toString().padStart(2, '0');
      if (m !== filterMonth) return false;
    }
    
    return true;
  });

  const sortedExpenditures = [...filteredExpenditures].sort((a, b) => {
    if (!sortKey) return 0;
    const aVal = String(a[sortKey] || '').toLowerCase();
    const bVal = String(b[sortKey] || '').toLowerCase();
    
    if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
    return 0;
  });

  const handleSort = (key: 'paidTo' | 'category') => {
    if (sortKey === key) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDirection('asc');
    }
  };

  const totalCalculated = filteredExpenditures.reduce((sum, exp) => sum + exp.amount, 0);
  const grandTotal = expenditures.reduce((sum, exp) => sum + exp.amount, 0);

  return (
    <div className="space-y-8 pb-10 animate-fade-in" style={{ animationFillMode: 'both' }}>
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-4xl heavy-text uppercase tracking-widest mb-2">Expenditure Ledger</h1>
          <div className="h-2 w-32 bg-[#E63946] border-2 border-black"></div>
        </div>
        
        <div className="flex gap-4">
          <div className="flex flex-col bg-[#F4F4F0] border-2 border-black px-4 py-2 shadow-[2px_2px_0_0_#000]">
             <span className="heavy-text text-[10px] uppercase opacity-70">Filtered Total</span>
             <span className="font-mono text-xl font-bold text-[#E63946] -mt-1">{totalCalculated.toLocaleString()}</span>
          </div>
          <div className="flex flex-col bg-[#F4F4F0] border-2 border-black px-4 py-2 shadow-[2px_2px_0_0_#000]">
             <span className="heavy-text text-[10px] uppercase opacity-70">Grand Total</span>
             <span className="font-mono text-xl font-bold bg-[#FFB703] border-2 border-black px-1 -mt-1 shadow-[2px_2px_0_0_#000]">{grandTotal.toLocaleString()}</span>
          </div>
        </div>
        
        <div className="flex gap-4 flex-col sm:flex-row w-full md:w-auto">
          <div className="flex items-center bg-white border-2 border-black p-1">
             <button onClick={() => setViewMode('grid')} className={`p-1.5 transition-colors ${viewMode === 'grid' ? 'bg-[#E63946] text-white border-2 border-black shadow-[2px_2px_0_0_#000]' : 'hover:bg-gray-100 text-black'}`}>
               <LayoutGrid size={18} />
             </button>
             <button onClick={() => setViewMode('list')} className={`p-1.5 transition-colors ${viewMode === 'list' ? 'bg-[#E63946] text-white border-2 border-black shadow-[2px_2px_0_0_#000]' : 'hover:bg-gray-100 text-black'}`}>
               <List size={18} />
             </button>
          </div>
          
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className={`bauhaus-button py-2 px-4 whitespace-nowrap ${showAddForm ? 'bg-[#FFB703] text-black' : 'bg-[#1D3557] text-white'}`}
          >
            {showAddForm ? 'Close Entry' : 'Add New Expense'}
          </button>
        </div>
      </header>

      {/* FILTER & TALLY HUD */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 p-4 bauhaus-card bg-[#FAF9F5] shadow-[4px_4px_0_0_#000]">
         <div className="col-span-1 md:col-span-3 flex flex-col md:flex-row gap-4 items-center">
            <div className="w-full flex items-center gap-2 bg-white border-2 border-black px-2 py-1 relative">
              <Filter size={16} className="text-gray-500 absolute left-3" />
              <select 
                value={filterProject} 
                onChange={e => setFilterProject(e.target.value)} 
                className="w-full pl-8 py-1 uppercase heavy-text text-[10px] outline-none cursor-pointer bg-transparent"
              >
                <option value="all">ALL PROJECTS</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="w-full flex items-center gap-2 bg-white border-2 border-black px-2 py-1 relative">
              <Filter size={16} className="text-gray-500 absolute left-3" />
              <select 
                value={filterCategory} 
                onChange={e => setFilterCategory(e.target.value)} 
                className="w-full pl-8 py-1 uppercase heavy-text text-[10px] outline-none cursor-pointer bg-transparent"
              >
                <option value="all">ALL CATEGORIES</option>
                <option value="Material">MATERIALS</option>
                <option value="Labour">LABOUR</option>
                <option value="Others">OTHERS</option>
              </select>
            </div>
            <div className="w-full flex items-center gap-2 bg-white border-2 border-black px-2 py-1 relative">
              <Filter size={16} className="text-gray-500 absolute left-3" />
              <select 
                value={filterMonth} 
                onChange={e => setFilterMonth(e.target.value)} 
                className="w-full pl-8 py-1 uppercase heavy-text text-[10px] outline-none cursor-pointer bg-transparent"
              >
                <option value="all">ALL MONTHS</option>
                <option value="01">JANUARY</option>
                <option value="02">FEBRUARY</option>
                <option value="03">MARCH</option>
                <option value="04">APRIL</option>
                <option value="05">MAY</option>
                <option value="06">JUNE</option>
                <option value="07">JULY</option>
                <option value="08">AUGUST</option>
                <option value="09">SEPTEMBER</option>
                <option value="10">OCTOBER</option>
                <option value="11">NOVEMBER</option>
                <option value="12">DECEMBER</option>
              </select>
            </div>
         </div>
         <div className="col-span-1 md:col-span-2 flex items-center justify-end">
            <div className="text-right">
              <div className="text-[10px] font-black uppercase tracking-widest text-[#1D3557]">Calculated Amount</div>
              <div className="text-2xl font-mono font-bold text-[#E63946] flex items-center gap-1 justify-end">
                <IndianRupee size={22} className="stroke-[3]" />
                {totalCalculated.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
            </div>
         </div>
      </div>

      {showAddForm && (
        <div className="bauhaus-card mb-8 animate-slide-up relative bg-white overflow-hidden shadow-[6px_6px_0_0_#000]">
           <div className="border-b-4 border-black pb-4 mb-6">
             <h2 className="text-xl heavy-text uppercase tracking-widest">Post New Expenditure</h2>
           </div>
           <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
              <div>
                <label className="block heavy-text text-xs uppercase mb-2">Category *</label>
                <select required value={formData.category} onChange={e=>setFormData({...formData, category: e.target.value as any})} className="bauhaus-input font-bold bg-[#FAF9F5]">
                   <option value="Material">Material</option>
                   <option value="Labour">Labour</option>
                   <option value="Others">Others</option>
                </select>
              </div>
              <div>
                <label className="block heavy-text text-xs uppercase mb-2">Related Project *</label>
                <select required value={formData.projectId} onChange={e=>setFormData({...formData, projectId: e.target.value})} className="bauhaus-input">
                   <option value="">-- Select Project --</option>
                   {projects.map(p => (
                     <option key={p.id} value={p.id}>{p.name}</option>
                   ))}
                </select>
              </div>
              <div>
                <label className="block heavy-text text-xs uppercase mb-2">Amount () *</label>
                <input type="number" step="0.01" required value={formData.amount} onChange={e=>setFormData({...formData, amount: e.target.value})} className="bauhaus-input font-mono" placeholder="e.g. 15000" />
              </div>
              <div>
                <label className="block heavy-text text-xs uppercase mb-2">Purpose *</label>
                <input required value={formData.purpose} onChange={e=>setFormData({...formData, purpose: e.target.value})} className="bauhaus-input" placeholder="What was it for?" />
              </div>
              <div>
                <label className="block heavy-text text-xs uppercase mb-2">Paid To (Vendor) *</label>
                <select 
                  required 
                  value={formData.paidTo} 
                  onChange={e => setFormData({...formData, paidTo: e.target.value})} 
                  className="bauhaus-input"
                >
                  <option value="">-- Select Vendor --</option>
                  {vendors.map(v => (
                    <option key={v.id} value={v.name}>{v.name} ({v.category})</option>
                  ))}
                  <option value="Other">Other / Manual</option>
                </select>
                {formData.paidTo === 'Other' && (
                  <input 
                    type="text" 
                    className="bauhaus-input mt-2" 
                    placeholder="Enter manual vendor name"
                    onChange={e => setFormData({...formData, paidTo: e.target.value})} 
                  />
                )}
              </div>
              <div>
                <label className="block heavy-text text-xs uppercase mb-2">Responsible Person *</label>
                <input required value={formData.personName} onChange={e=>setFormData({...formData, personName: e.target.value})} className="bauhaus-input" placeholder="Admin/Manager signing off" />
              </div>
              <div className="md:col-span-2">
                <label className="block heavy-text text-xs uppercase mb-2">Attachment (Bill/Receipt Optional)</label>
                <input type="file" onChange={handleFileChange} className="bauhaus-input p-1" accept="image/*,.pdf" />
              </div>
              <div className="md:col-span-2 flex items-center gap-3 p-3 bg-[#FAF9F5] border-2 border-black rounded-[8px] shadow-[2px_2px_0_0_#000]">
                <input 
                  type="checkbox" 
                  id="exp-tax-filed"
                  checked={formData.taxFiled} 
                  onChange={e => setFormData({...formData, taxFiled: e.target.checked})} 
                  className="w-5 h-5 accent-[#E63946] border-2 border-black rounded cursor-pointer"
                />
                <label htmlFor="exp-tax-filed" className="heavy-text text-xs uppercase cursor-pointer select-none font-bold">
                  Tax Filing Complete & Logged
                </label>
              </div>
              <button type="submit" className="md:col-span-2 py-4 bg-[#1D3557] text-white bauhaus-button mt-4 border-l-8 border-[#FFB703]">
                Save & Update Records
              </button>
           </form>
           <div className="absolute top-0 right-0 w-48 h-48 bg-[#E63946] rounded-full translate-x-1/3 -translate-y-1/3 border-4 border-black z-0 pointer-events-none opacity-20"></div>
        </div>
      )}

      {viewMode === 'list' && sortedExpenditures.length > 0 && (
        <div className="hidden md:flex bg-[#1D3557] text-white p-3 uppercase heavy-text text-sm border-2 border-black shadow-[2px_2px_0_0_#000]">
          <div className="w-48 flex items-center justify-center gap-2 cursor-pointer hover:text-[#FFB703] transition-colors" onClick={() => handleSort('category')}>
            Category {sortKey === 'category' && <span className="text-[#FFB703]">{sortDirection === 'asc' ? '↑' : '↓'}</span>}
          </div>
          <div className="flex-1 px-6">Details</div>
          <div className="w-48 flex items-center justify-end gap-2 cursor-pointer border-l-4 border-black/20 pl-6 hover:text-[#FFB703] transition-colors" onClick={() => handleSort('paidTo')}>
            <span className="text-[#FFB703]">{sortKey === 'paidTo' && (sortDirection === 'asc' ? '↑' : '↓')}</span> Vendor
          </div>
        </div>
      )}
      <div className={`${viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" : "flex flex-col gap-4"} animate-fade-in`} style={{ animationDelay: '0.1s', animationFillMode: 'both' }}>
        {sortedExpenditures.length === 0 ? (
          <div className="col-span-full bauhaus-card p-10 flex items-center justify-center border-dashed border-4 border-black/20 bg-white">
             <span className="heavy-text uppercase text-xl opacity-50">No expenditures found</span>
          </div>
        ) : (
          sortedExpenditures.map((exp) => {
            const relatedProject = projects.find(p => p.id === exp.projectId);
            return (
              <div key={exp.id} className={`bauhaus-card p-0 flex flex-col bg-white ${viewMode === 'list' ? 'md:flex-row' : ''}`}>
                <div className={`p-4 border-black flex justify-between items-center bg-[#F4F4F0] ${viewMode === 'list' ? 'md:border-r-4 md:border-b-0 border-b-4 md:w-48 md:flex-col justify-between md:justify-center' : 'border-b-4'}`}>
                  <span className={`heavy-text text-[10px] sm:text-xs uppercase pointer-events-none font-bold bg-[#E63946] text-white px-2 py-1 rounded shadow-[2px_2px_0_0_#000] ${viewMode === 'list' ? 'md:mb-4' : ''}`}>
                    {exp.category || 'Others'}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="heavy-text text-[10px] uppercase pointer-events-none opacity-60">
                      {new Date(exp.date).toLocaleDateString()}
                    </span>
                    {currentUser?.role === 'ADMIN' && (
                      <button onClick={() => deleteExpenditure(exp.id)} className="text-[#E63946] hover:scale-110 transition-transform">
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
                <div className={`p-6 relative overflow-hidden flex flex-1 ${viewMode === 'list' ? 'flex-col md:flex-row items-start md:items-center gap-6' : 'flex-col'}`}>
                  <div className={`${viewMode === 'list' ? 'flex-1 mb-0' : 'mb-2'}`}>
                    <h3 className="text-lg heavy-text uppercase mb-1 leading-snug">{exp.purpose}</h3>
                    <p className="font-mono text-xs font-light opacity-80 uppercase tracking-widest text-[#1D3557]">Inv: {exp.paidTo}</p>
                    {viewMode === 'list' && (
                      <div className="mt-2 text-[10px] heavy-text uppercase text-gray-500">Signatory: <span className="text-black">{exp.personName}</span></div>
                    )}
                  </div>
                  
                  <div className={`${viewMode === 'list' ? 'my-0 shrink-0 border-l-4 border-black pl-6 flex flex-col items-end gap-3 w-48' : 'flex-1 my-4 flex items-center'}`}>
                    <div className="font-mono text-2xl font-black bg-[#FFB703] text-black px-3 py-1 inline-block border-2 border-black shadow-[4px_4px_0_0_#000]">
                      {exp.amount.toLocaleString()}
                    </div>
                    
                    {viewMode === 'list' && exp.attachmentData && (
                      <a href={exp.attachmentData} download={`receipt_${exp.id}`} className="text-[10px] heavy-text flex items-center gap-1 uppercase bg-[#10B981] text-white px-2 py-1 border-2 border-black shadow-[2px_2px_0_0_#000]">
                         <Download size={12} /> Receipt
                      </a>
                    )}
                    {viewMode === 'list' && relatedProject && (
                      <div className="bg-[#1D3557] text-white p-1 px-2 border-2 border-black flex items-center gap-1 cursor-pointer hover:bg-[#E63946] shadow-[2px_2px_0_0_#000]" onClick={() => window.location.hash = `#projects?id=${relatedProject.id}`}>
                        <span className="heavy-text uppercase text-[8px] truncate max-w-[100px]">{relatedProject.name}</span>
                      </div>
                    )}
                  </div>

                  {viewMode === 'grid' && (
                    <div className="mt-4 pt-4 border-t-2 border-black border-dashed flex items-center justify-between">
                      <div>
                        <div className="text-[9px] heavy-text uppercase mb-0.5 text-gray-500">Signatory</div>
                        <div className="text-[11px] heavy-text uppercase truncate max-w-[120px]">{exp.personName}</div>
                      </div>
                      {exp.attachmentData && (
                        <a href={exp.attachmentData} download={`receipt_${exp.id}`} className="p-1.5 border-2 border-black bg-white hover:bg-[#FFB703] transition-colors" title="Download Receipt">
                          <Download size={14} />
                        </a>
                      )}
                    </div>
                  )}
                  
                  {viewMode === 'grid' && relatedProject && (
                    <div className="mt-4 bg-[#1D3557] text-white p-2 border-2 border-black flex items-center gap-2 cursor-pointer hover:bg-[#E63946] shadow-[2px_2px_0_0_#000]" onClick={() => window.location.hash = `#projects?id=${relatedProject.id}`}>
                      <LinkIcon size={14} />
                      <span className="heavy-text uppercase text-[10px] truncate">{relatedProject.name}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
