import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { Shield, ShieldAlert, UserPlus, Users, Activity } from 'lucide-react';

export default function AdminControl() {
  const { logs, users, currentUser, registerUser } = useAppContext();
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', role: 'USER' as 'ADMIN'|'USER' });

  if (currentUser?.role !== 'ADMIN') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
        <ShieldAlert size={64} className="text-[#E63946] mb-6 opacity-80 animate-pulse" />
        <h2 className="text-3xl heavy-text uppercase mb-2">Access Restricted</h2>
        <p className="text-sm font-mono tracking-wide bg-black/10 px-4 py-2 border-2 border-black inline-block">
          Administrator privileges required to view system logs and manage access.
        </p>
      </div>
    );
  }

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if(formData.name && formData.email) {
      registerUser(formData.name, formData.email, formData.role);
      setFormData({ name: '', email: '', role: 'USER' });
      setShowInviteForm(false);
    }
  };

  return (
    <div className="space-y-10 pb-10 max-w-7xl mx-auto animate-fade-in" style={{ animationFillMode: 'both' }}>
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b-4 border-black pb-4">
        <div>
          <h1 className="text-4xl heavy-text uppercase tracking-widest mb-2 flex items-center gap-3">
             <Shield className="text-[#1D3557]" size={36} /> Admin Control Center
          </h1>
          <div className="h-2 w-32 bg-[#E63946] border-2 border-black"></div>
        </div>
        <button 
          onClick={() => setShowInviteForm(!showInviteForm)}
          className={`bauhaus-button py-2 px-4 shadow-[4px_4px_0_0_#000] flex items-center gap-2 ${showInviteForm ? 'bg-[#FFB703] text-black' : 'bg-[#1D3557] text-white'}`}
        >
          {showInviteForm ? 'Close Panel' : <><UserPlus size={18} /> Invite New User</>}
        </button>
      </header>

      {showInviteForm && (
        <div className="bauhaus-card mb-8 animate-slide-up relative bg-white overflow-hidden shadow-[6px_6px_0_0_#000]">
           <div className="border-b-4 border-black pb-4 mb-6">
             <h2 className="text-xl heavy-text uppercase tracking-widest flex items-center gap-2">
                <UserPlus className="text-[#E63946]" size={24} /> Generate User Access
             </h2>
           </div>
           <form onSubmit={handleInvite} className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
              <div>
                <label className="block heavy-text text-xs uppercase mb-2">Full Name *</label>
                <input required value={formData.name} onChange={e=>setFormData({...formData, name: e.target.value})} className="bauhaus-input font-bold bg-[#FAF9F5]" placeholder="Enter name" />
              </div>
              <div>
                <label className="block heavy-text text-xs uppercase mb-2">Email Address *</label>
                <input type="email" required value={formData.email} onChange={e=>setFormData({...formData, email: e.target.value})} className="bauhaus-input font-mono" placeholder="user@example.com" />
              </div>
              <div>
                <label className="block heavy-text text-xs uppercase mb-2">System Role *</label>
                <select required value={formData.role} onChange={e=>setFormData({...formData, role: e.target.value as 'ADMIN'|'USER'})} className="bauhaus-input">
                   <option value="USER">Standard User</option>
                   <option value="ADMIN">Master Admin</option>
                </select>
              </div>
              
              <button type="submit" className="md:col-span-3 py-4 bg-[#1D3557] text-white bauhaus-button mt-4 border-l-8 border-[#FFB703] flex justify-center items-center gap-2">
                <UserPlus size={20} /> Provision User Account
              </button>
           </form>
        </div>
      )}

      {/* Analytics & Users Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         <div className="lg:col-span-1 space-y-6">
             <div className="bauhaus-card p-0 shadow-[6px_6px_0_0_#000] bg-white">
                <div className="p-4 border-b-4 border-black flex items-center justify-between bg-[#F4F4F0]">
                  <h2 className="heavy-text uppercase flex items-center gap-2">
                    <Users size={20} className="text-[#1D3557]" /> User Directory
                  </h2>
                  <span className="font-mono text-sm font-black bg-black text-white px-2 py-0.5">{users.length}</span>
                </div>
                <div className="p-4 flex flex-col gap-3">
                   {users.map(u => (
                      <div key={u.id} className="border-2 border-black p-3 hover:bg-[#FAF9F5] transition-colors flex items-center justify-between">
                         <div>
                            <div className="heavy-text uppercase text-sm truncate">{u.name}</div>
                            <div className="font-mono text-[10px] text-gray-500 truncate">{u.email}</div>
                         </div>
                         <div className={`text-[10px] heavy-text uppercase px-2 py-1 border-2 border-black shadow-[2px_2px_0_0_#000] ${u.role === 'ADMIN' ? 'bg-[#E63946] text-white' : 'bg-white'}`}>
                            {u.role}
                         </div>
                      </div>
                   ))}
                </div>
             </div>
         </div>

         {/* Logs Panel */}
         <div className="lg:col-span-2">
            <div className="bauhaus-card p-0 overflow-hidden shadow-[6px_6px_0_0_#000] bg-white">
              <div className="p-4 border-b-4 border-black flex justify-between items-center bg-[#F4F4F0]">
                <h2 className="heavy-text uppercase flex items-center gap-2">
                  <Activity size={20} className="text-[#E63946]" /> System Audit Logs
                </h2>
              </div>
              
              {logs.length === 0 ? (
                <div className="p-10 text-center uppercase tracking-widest font-mono text-sm border-t-2 border-dashed border-gray-300">
                  No system activity recorded
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[600px] overflow-y-auto relative">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-white outline outline-4 outline-black">
                      <tr className="border-b-4 border-black bg-[#E63946] text-white">
                        <th className="p-4 text-[10px] font-black uppercase tracking-widest border-r-4 border-black w-40 whitespace-nowrap">Timestamp</th>
                        <th className="p-4 text-[10px] font-black uppercase tracking-widest border-r-4 border-black w-40">User</th>
                        <th className="p-4 text-[10px] font-black uppercase tracking-widest border-r-4 border-black w-40">Action</th>
                        <th className="p-4 text-[10px] font-black uppercase tracking-widest">Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logs.map((log, idx) => (
                        <tr key={log.id} className={`border-b-2 border-black last:border-b-0 hover:bg-[#FAF9F5] transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-[#f8f9fa]'}`}>
                          <td className="p-4 border-r-2 border-black font-mono text-[10px] text-black">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="p-4 border-r-2 border-black">
                            <span className="font-bold text-sm flex items-center gap-2 heavy-text uppercase truncate max-w-[120px]">
                              <div className="w-6 h-6 rounded-full bg-[#1D3557] border-2 border-black flex shrink-0 items-center justify-center text-[10px] text-white">
                                {log.userName.charAt(0)}
                              </div>
                              {log.userName}
                            </span>
                          </td>
                          <td className="p-4 border-r-2 border-black">
                            <span className="text-[9px] font-black tracking-widest bg-[#FFB703] border-2 border-black text-black px-2 py-1 uppercase shrink-0 inline-block shadow-[2px_2px_0_0_#000]">
                              {log.action}
                            </span>
                          </td>
                          <td className="p-4 text-xs font-mono max-w-[300px] text-black font-bold truncate" title={log.details}>
                            {log.details}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
         </div>
      </div>
    </div>
  );
}
