import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { User, Project, Invoice, Lead, ActivityLog, Expenditure, ProjectDocument, Vendor } from '../types';
import { auth, db } from '../firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, where, getDocs } from 'firebase/firestore';

interface AppState {
  currentUser: User | null;
  users: User[];
  projects: Project[];
  invoices: Invoice[];
  leads: Lead[];
  logs: ActivityLog[];
  expenditures: Expenditure[];
  vendors: Vendor[];
}

interface AppContextType extends AppState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  toggleRole: () => void;
  registerUser: (name: string, email: string, role: 'ADMIN' | 'USER') => void;
  addProject: (p: Project) => void;
  updateProjectProgress: (id: string, progress: number) => void;
  assignProject: (projectId: string, userId: string) => void;
  addProjectLog: (id: string, text: string, amount: number) => void;
  addExpenditure: (e: Expenditure) => void;
  deleteExpenditure: (id: string) => void;
  addInvoice: (i: Invoice) => void;
  updateInvoice: (id: string, updates: Partial<Invoice>) => void;
  deleteInvoice: (id: string) => void;
  addLead: (l: Lead) => void;
  updateLead: (id: string, updates: Partial<Lead>) => void;
  addLeadComment: (id: string, text: string, relatedProjectId?: string) => void;
  deleteLead: (id: string) => void;
  assignLead: (leadId: string, userId: string) => void;
  logActivity: (action: string, details: string) => void;
  addProjectDocument: (projectId: string, doc: ProjectDocument) => void;
  deleteProjectDocument: (projectId: string, docId: string) => void;
  addVendor: (v: Vendor) => void;
  deleteVendor: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>({
    currentUser: null,
    users: [],
    projects: [],
    invoices: [],
    leads: [],
    logs: [],
    expenditures: [],
    vendors: [],
  });

  useEffect(() => {
    const cachedUser = localStorage.getItem('vms_current_user');
    if (cachedUser) {
      try {
        const user = JSON.parse(cachedUser) as User;
        setState((s) => ({ ...s, currentUser: user }));
      } catch (err) {
        localStorage.removeItem('vms_current_user');
      }
    }
  }, []);

  useEffect(() => {
    if (!state.currentUser) return;
    
    const usubs: any[] = [];
    
    usubs.push(onSnapshot(collection(db, 'users'), sn => setState(s => ({ ...s, users: sn.docs.map(d => d.data() as User) }))));
    usubs.push(onSnapshot(collection(db, 'projects'), sn => setState(s => ({ ...s, projects: sn.docs.map(d => d.data() as Project) }))));
    usubs.push(onSnapshot(collection(db, 'invoices'), sn => setState(s => ({ ...s, invoices: sn.docs.map(d => d.data() as Invoice) }))));
    usubs.push(onSnapshot(collection(db, 'leads'), sn => setState(s => ({ ...s, leads: sn.docs.map(d => d.data() as Lead) }))));
    usubs.push(onSnapshot(collection(db, 'logs'), sn => setState(s => ({ ...s, logs: sn.docs.map(d => d.data() as ActivityLog) }))));
    usubs.push(onSnapshot(collection(db, 'expenditures'), sn => setState(s => ({ ...s, expenditures: sn.docs.map(d => d.data() as Expenditure) }))));
    usubs.push(onSnapshot(collection(db, 'vendors'), sn => setState(s => ({ ...s, vendors: sn.docs.map(d => d.data() as Vendor) }))));

    return () => usubs.forEach(u => u());
  }, [state.currentUser]);

  const generateLog = (s: AppState, action: string, details: string): ActivityLog | null => {
    if (!s.currentUser) return null;
    return {
      id: 'log_' + Date.now() + Math.random().toString(36).substring(7),
      userId: s.currentUser.id,
      userName: s.currentUser.name,
      action,
      details,
      timestamp: new Date().toISOString()
    };
  };

  const withLog = (s: AppState, action: string, details: string) => {
    const log = generateLog(s, action, details);
    if (log) {
      setDoc(doc(db, 'logs', log.id), log);
    }
  };

  const login = async (email: string, password: string) => {
    const emailLower = email.trim().toLowerCase();
    const allowedEmails = ['ulfathai003@gmail.com', 'ulfathhh@gmail.com'];

    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('email', '==', emailLower));
    const querySnapshot = await getDocs(q);

    if (!allowedEmails.includes(emailLower) && querySnapshot.empty) {
      throw new Error("Access Denied. You must be invited by an Administrator to access this system.");
    }

    let appUser: User;

    if (querySnapshot.empty) {
      // First-time login: register the user with the entered password as the master password
      const newId = 'usr_' + Math.random().toString(36).substring(2, 11);
      appUser = {
        id: newId,
        email: emailLower,
        name: emailLower === 'ulfathai003@gmail.com' ? 'Ulfath (Admin)' : 'Ulfath',
        role: 'ADMIN',
      };
      
      // Save full profile including secret password field to Firestore users collection
      await setDoc(doc(db, 'users', newId), {
        ...appUser,
        password: password
      });
    } else {
      const existingUserDoc = querySnapshot.docs[0];
      const userData = existingUserDoc.data();
      
      if (userData.password && userData.password !== password) {
        throw new Error("Incorrect password for this private account.");
      }
      
      // If the document has no password set yet, set the entered password
      if (!userData.password) {
        await updateDoc(doc(db, 'users', existingUserDoc.id), { password: password });
      }

      appUser = {
        id: existingUserDoc.id,
        email: userData.email,
        name: userData.name || userData.email,
        role: userData.role || 'USER',
      };
    }

    localStorage.setItem('vms_current_user', JSON.stringify(appUser));
    setState((s) => ({ ...s, currentUser: appUser }));
    withLog(state, 'Login', `Private user ${appUser.name} logged in successfully.`);
  };

  const logout = async () => {
    localStorage.removeItem('vms_current_user');
    setState((s) => ({ ...s, currentUser: null }));
  };

  const toggleRole = async () => {
    if (!state.currentUser) return;
    const newRole = state.currentUser.role === 'ADMIN' ? 'USER' : 'ADMIN';
    await updateDoc(doc(db, 'users', state.currentUser.id), { role: newRole });
    withLog(state, 'Role Switch', `Role changed to ${newRole}`);
  };

  const registerUser = async (name: string, email: string, role: 'ADMIN' | 'USER') => {
    const newUser = {
      id: 'usr_' + Date.now(),
      email,
      name,
      role
    };
    await setDoc(doc(db, 'users', newUser.id), newUser);
    withLog(state, 'Registration', `New user "${name}" (Role: ${role}) registered successfully`);
  };

  const addProject = async (p: Project) => {
    await setDoc(doc(db, 'projects', p.id), p);
    withLog(state, 'Project Created', `Created new project: ${p.name}`);
  };

  const updateProjectProgress = async (id: string, progress: number) => {
    await updateDoc(doc(db, 'projects', id), { progress });
    withLog(state, 'Progress Updated', `Updated progress for project to ${progress}%`);
  };

  const assignProject = async (projectId: string, userId: string) => {
    await updateDoc(doc(db, 'projects', projectId), { assignedUserId: userId });
    withLog(state, 'Project Assigned', `Assigned project to ${userId}`);
  };

  const addProjectLog = async (id: string, text: string, amount: number) => {
      const proj = state.projects.find(p => p.id === id);
      if (!proj) return;
      const author = state.currentUser?.name || 'System';
      const newLog = {
        id: 'pl_' + Date.now(),
        text,
        author,
        timestamp: new Date().toISOString(),
        addedExpenditure: amount
      };
      await updateDoc(doc(db, 'projects', id), {
        logs: [...(proj.logs || []), newLog],
        spent: proj.spent + (amount || 0)
      });
      withLog(state, 'Project Log Added', `Added log to project ${proj.name}`);
  };

  const addExpenditure = async (e: Expenditure) => {
    await setDoc(doc(db, 'expenditures', e.id), e);
    const proj = state.projects.find(p => p.id === e.projectId);
    if (proj) {
      await updateDoc(doc(db, 'projects', e.projectId), { spent: proj.spent + e.amount });
    }
    withLog(state, 'Expenditure Added', `Logged ${e.amount} for ${e.purpose}`);
  };

  const deleteExpenditure = async (id: string) => {
    const exp = state.expenditures.find(e => e.id === id);
    await deleteDoc(doc(db, 'expenditures', id));
    if (exp) {
      const proj = state.projects.find(p => p.id === exp.projectId);
      if (proj) await updateDoc(doc(db, 'projects', exp.projectId), { spent: proj.spent - exp.amount });
    }
    withLog(state, 'Expenditure Deleted', `Deleted expenditure`);
  };

  const addInvoice = async (i: Invoice) => {
    await setDoc(doc(db, 'invoices', i.id), i);
    withLog(state, 'Invoice Added', `Added invoice for ${i.amountPaid}`);
  };

  const updateInvoice = async (id: string, updates: Partial<Invoice>) => {
    await updateDoc(doc(db, 'invoices', id), updates);
    withLog(state, 'Invoice Updated', `Updated invoice ${id}`);
  };

  const deleteInvoice = async (id: string) => {
    await deleteDoc(doc(db, 'invoices', id));
    withLog(state, 'Invoice Deleted', `Deleted invoice`);
  };

  const addLead = async (l: Lead) => {
    await setDoc(doc(db, 'leads', l.id), l);
    withLog(state, 'Lead Added', `Added new lead: ${l.name}`);
  };

  const assignLead = async (leadId: string, userId: string) => {
    await updateDoc(doc(db, 'leads', leadId), { assignedUserId: userId });
    withLog(state, 'Lead Assigned', `Assigned lead to user`);
  };

  const updateLead = async (id: string, updates: Partial<Lead>) => {
    await updateDoc(doc(db, 'leads', id), updates);
    withLog(state, 'Lead Updated', `Updated lead details`);
  };

  const addLeadComment = async (id: string, text: string, relatedProjectId?: string) => {
    const lead = state.leads.find(l => l.id === id);
    if (!lead) return;
    const author = state.currentUser?.name || 'System';
    const newComment = {
      id: 'lc_' + Date.now(),
      text,
      author,
      timestamp: new Date().toISOString(),
      relatedProjectId
    };
    await updateDoc(doc(db, 'leads', id), { comments: [...(lead.comments || []), newComment] });
    withLog(state, 'Lead Comment Added', `Added comment to lead ${lead.name}`);
  };

  const deleteLead = async (id: string) => {
    await deleteDoc(doc(db, 'leads', id));
    withLog(state, 'Lead Deleted', `Deleted lead`);
  };

  const logActivity = (action: string, details: string) => {
    withLog(state, action, details);
  };

  const addProjectDocument = async (projectId: string, docData: ProjectDocument) => {
    const proj = state.projects.find(p => p.id === projectId);
    if (!proj) return;
    await updateDoc(doc(db, 'projects', projectId), {
      documents: [...(proj.documents || []), docData]
    });
    withLog(state, 'Document Uploaded', `Uploaded document "${docData.name}"`);
  };

  const deleteProjectDocument = async (projectId: string, docId: string) => {
    const proj = state.projects.find(p => p.id === projectId);
    if (!proj) return;
    await updateDoc(doc(db, 'projects', projectId), {
      documents: (proj.documents || []).filter(d => d.id !== docId)
    });
    withLog(state, 'Document Deleted', `Deleted document from project`);
  };

  const addVendor = async (v: Vendor) => {
    await setDoc(doc(db, 'vendors', v.id), v);
    withLog(state, 'Vendor Added', `Added vendor: ${v.name}`);
  };

  const deleteVendor = async (id: string) => {
     await deleteDoc(doc(db, 'vendors', id));
     withLog(state, 'Vendor Deleted', `Deleted vendor`);
  };

  return (
    <AppContext.Provider value={{
      ...state,
      login, logout, toggleRole, registerUser,
      addProject, updateProjectProgress, assignProject, addProjectLog,
      addExpenditure, deleteExpenditure,
      addInvoice, updateInvoice, deleteInvoice, 
      addLead, updateLead, deleteLead, addLeadComment, assignLead,
      logActivity, addProjectDocument, deleteProjectDocument,
      addVendor, deleteVendor
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
