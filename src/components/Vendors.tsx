import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Plus, Trash2, Phone, Briefcase } from 'lucide-react';
import { Vendor } from '../types';

export default function Vendors() {
  const { vendors, addVendor, deleteVendor, currentUser } = useAppContext();
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !contactNumber || !category) return;
    addVendor({
      id: 'vendor_' + Date.now(),
      name,
      contactNumber,
      category,
      notes
    });
    setName('');
    setContactNumber('');
    setCategory('');
    setNotes('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl heavy-text uppercase tracking-widest mb-2">Vendor Directory</h1>
          <div className="h-2 w-32 bg-[#FFB703] border-2 border-black"></div>
        </div>
        
        {currentUser?.role === 'ADMIN' && (
          <button 
            onClick={() => setShowAddForm(!showAddForm)}
            className={`bauhaus-button py-2 px-4 whitespace-nowrap ${showAddForm ? 'bg-[#E63946] text-white' : 'bg-[#1D3557] text-white'}`}
          >
            {showAddForm ? 'Cancel' : 'Add New Vendor'}
          </button>
        )}
      </header>

      {showAddForm && currentUser?.role === 'ADMIN' && (
        <form onSubmit={handleAdd} className="bauhaus-card flex flex-col p-6 animate-fade-in bg-[#F4F4F0] border-dashed">
          <h3 className="text-xl heavy-text uppercase mb-4">Add Vendor</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block heavy-text text-sm uppercase mb-1">Company/Vendor Name *</label>
              <input required value={name} onChange={e => setName(e.target.value)} className="bauhaus-input" placeholder="e.g. ABC Trading" />
            </div>
            <div>
              <label className="block heavy-text text-sm uppercase mb-1">Category / Trade *</label>
              <input required value={category} onChange={e => setCategory(e.target.value)} className="bauhaus-input" placeholder="e.g. Concrete, Plumber, Electricity" />
            </div>
            <div>
              <label className="block heavy-text text-sm uppercase mb-1">Contact Number *</label>
              <input required value={contactNumber} onChange={e => setContactNumber(e.target.value)} className="bauhaus-input font-mono" placeholder="+91 XXXXX XXXXX" />
            </div>
            <div>
              <label className="block heavy-text text-sm uppercase mb-1">Notes / Address</label>
              <input value={notes} onChange={e => setNotes(e.target.value)} className="bauhaus-input" placeholder="Area, specific terms..." />
            </div>
          </div>
          <button type="submit" className="bauhaus-button bg-[#FFB703] text-black py-3 self-start flex items-center gap-2">
             <Plus size={18} /> Save Vendor Complete
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vendors.length === 0 ? (
          <div className="col-span-full bauhaus-card p-10 flex items-center justify-center border-dashed border-4 border-black/20 bg-white">
             <span className="heavy-text uppercase text-xl opacity-50">No vendors saved</span>
          </div>
        ) : vendors.map(v => (
           <div key={v.id} className="bauhaus-card p-0 flex flex-col bg-white">
             <div className="p-4 border-b-4 border-black bg-[#FFB703] flex justify-between items-center">
               <span className="heavy-text text-xs uppercase px-2 py-1 bg-white border-2 border-black pointer-events-none">{v.category}</span>
               {currentUser?.role === 'ADMIN' && (
                 <button type="button" onClick={() => deleteVendor(v.id)} className="text-black hover:text-red-700 transition-colors">
                   <Trash2 size={16} />
                 </button>
               )}
             </div>
             <div className="p-5">
                <h3 className="text-2xl heavy-text uppercase mb-2 leading-none text-balance">{v.name}</h3>
                
                <div className="mt-6 space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="bg-[#1D3557] text-white p-1.5 border-2 border-black shadow-[2px_2px_0_0_#000]">
                      <Briefcase size={14} />
                    </div>
                    <div>
                       <div className="text-[10px] heavy-text uppercase text-gray-500">Service</div>
                       <div className="text-xs heavy-text uppercase bg-gray-100 px-1 inline-block">{v.category}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="bg-[#E63946] text-white p-1.5 border-2 border-black shadow-[2px_2px_0_0_#000]">
                      <Phone size={14} />
                    </div>
                    <div>
                       <div className="text-[10px] heavy-text uppercase text-gray-500">Contact</div>
                       <div className="font-mono font-bold">{v.contactNumber}</div>
                    </div>
                  </div>
                </div>

                {v.notes && (
                  <div className="mt-4 pt-4 border-t-2 border-black border-dashed">
                    <div className="text-[10px] heavy-text uppercase text-gray-500 mb-1">Notes</div>
                    <p className="text-sm font-light text-[#1D3557] italic">{v.notes}</p>
                  </div>
                )}
             </div>
           </div>
        ))}
      </div>
    </div>
  );
}
