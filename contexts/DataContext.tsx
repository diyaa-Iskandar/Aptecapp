import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { Advance, Expense, Project, User, ExpenseStatus, AdvanceStatus, UserRole, AppNotification } from '../types';
import { supabase } from '../services/supabase';
import { useAuth } from './AuthContext';
import { useNotification } from './NotificationContext';

interface DataContextType {
  users: User[];
  projects: Project[];
  advances: Advance[];
  expenses: Expense[];
  notifications: AppNotification[];
  unreadNotificationsCount: number;
  
  redirectTarget: { page: string; itemId?: string; itemType?: 'ADVANCE' | 'EXPENSE' } | null;
  clearRedirectTarget: () => void;
  setRedirect: (page: string, itemId: string, itemType: 'ADVANCE' | 'EXPENSE') => void;

  addProject: (project: Omit<Project, 'id' | 'status'>) => Promise<void>;
  editProject: (id: string, updates: Partial<Project>) => Promise<void>; // Added
  archiveProject: (projectId: string) => Promise<boolean>; 
  addUser: (user: Omit<User, 'id'>) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;
  
  addAdvance: (advance: Omit<Advance, 'id' | 'status' | 'remainingAmount' | 'date'>) => Promise<void>;
  editAdvance: (id: string, updates: Partial<Advance>) => Promise<void>;
  
  addExpense: (expense: Omit<Expense, 'id' | 'status' | 'rejectionReason'>) => Promise<void>;
  editExpense: (id: string, updates: Partial<Expense>) => Promise<void>;
  
  updateExpenseStatus: (expenseId: string, status: ExpenseStatus, reason?: string) => Promise<void>;
  toggleExpenseEditability: (expenseId: string, isEditable: boolean) => Promise<void>;
  
  updateAdvanceStatus: (advanceId: string, status: AdvanceStatus, reason?: string) => Promise<void>;
  closeAdvance: (advanceId: string, settlementData: any) => Promise<void>;
  
  markNotificationAsRead: (id: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;

  getMyTeam: () => User[];
  getMyProjects: () => Project[];
  getStableAvatar: (name: string) => string; 
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user: currentUser } = useAuth();
  const { showNotification } = useNotification(); 
  
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [allAdvances, setAllAdvances] = useState<Advance[]>([]);
  const [allExpenses, setAllExpenses] = useState<Expense[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [redirectTarget, setRedirectTarget] = useState<{ page: string; itemId?: string; itemType?: 'ADVANCE' | 'EXPENSE' } | null>(null);
  
  const notificationSound = useRef(new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3'));

  const fetchData = useCallback(async () => {
    try {
        const { data: usersData } = await supabase.from('users').select('*');
        if (usersData) setAllUsers(usersData);

        const { data: projectsData } = await supabase.from('projects').select('*');
        if (projectsData) setAllProjects(projectsData);

        const { data: advancesData } = await supabase.from('advances').select('*');
        if (advancesData) setAllAdvances(advancesData);

        const { data: expensesData } = await supabase.from('expenses').select('*');
        if (expensesData) setAllExpenses(expensesData);

        if (currentUser) {
            const { data: notifData } = await supabase
                .from('notifications')
                .select('*')
                .eq('userId', currentUser.id)
                .order('createdAt', { ascending: false });
            if (notifData) setNotifications(notifData);
        }

    } catch (error) {
        console.error('Error fetching data:', error);
    }
  }, [currentUser?.id]);

  useEffect(() => {
      fetchData(); 
      if (!currentUser) return;

      const channel = supabase.channel('global-changes')
      .on('postgres_changes', { event: '*', schema: 'public' }, async (payload) => {
          if (payload.table === 'advances' || payload.table === 'expenses' || payload.table === 'projects') {
             await fetchData();
          }
          
          if (payload.table === 'notifications' && payload.eventType === 'INSERT') {
              const newNotif = payload.new as AppNotification;
              if (newNotif.userId === currentUser.id) {
                  playNotificationSound();
                  showNotification(newNotif.message, newNotif.type as any);
                  await fetchData(); 
              }
          }
      })
      .subscribe();

      return () => { supabase.removeChannel(channel); };
  }, [currentUser?.id, fetchData]); 

  const playNotificationSound = () => {
    if (currentUser?.preferences?.soundEnabled !== false) {
      notificationSound.current.currentTime = 0;
      notificationSound.current.play().catch(e => console.log('Audio play blocked', e));
    }
  };

  const clearRedirectTarget = () => setRedirectTarget(null);
  const setRedirect = (page: string, itemId: string, itemType: 'ADVANCE' | 'EXPENSE') => {
      setRedirectTarget({ page, itemId, itemType });
  };

  // --- Strict ISOLATION & Visibility Logic ---
  const filteredProjects = allProjects.filter(p => {
    if (!currentUser) return false;
    if (currentUser.role === UserRole.ADMIN) {
        return p.managerId === currentUser.id;
    }
    if (currentUser.role === UserRole.ENGINEER) {
        return (p.assignedEngineers && p.assignedEngineers.includes(currentUser.id)) || p.managerId === currentUser.rootAdminId;
    }
    if (currentUser.role === UserRole.TECHNICIAN) {
        const hasAdvanceInProject = allAdvances.some(a => a.userId === currentUser.id && a.projectId === p.id);
        return hasAdvanceInProject;
    }
    return false;
  });

  const filteredUsers = allUsers.filter(u => {
      if (!currentUser) return false;
      if (u.isDeleted) return false; 
      if (u.id === currentUser.id) return true; 
      if (currentUser.role === UserRole.ADMIN) return u.rootAdminId === currentUser.id;
      if (currentUser.role === UserRole.ENGINEER) return u.managerId === currentUser.id && u.role === UserRole.TECHNICIAN;
      return false; 
  });

  const filteredAdvances = allAdvances.filter(a => {
      if (!currentUser) return false;
      
      // Admin: ONLY sees Main Advances (where parentAdvanceId is NULL) within their org
      if (currentUser.role === UserRole.ADMIN) {
          const advanceOwner = allUsers.find(u => u.id === a.userId);
          // NEW LOGIC: Must be root admin AND it must be a MAIN advance (no parent)
          return advanceOwner?.rootAdminId === currentUser.id && !a.parentAdvanceId;
      }
      
      // Engineer: Sees their OWN Main Advances AND Sub-Advances they created
      if (currentUser.role === UserRole.ENGINEER) {
          if (a.userId === currentUser.id) return true; 
          if (a.parentAdvanceId) {
              const parentAdv = allAdvances.find(p => p.id === a.parentAdvanceId);
              if (parentAdv && parentAdv.userId === currentUser.id) return true;
          }
          return false;
      }
      
      if (currentUser.role === UserRole.TECHNICIAN) return a.userId === currentUser.id;
      return false;
  });
  
  // NOTE: For expenses, we might need to see expenses of sub-advances even if advance isn't in main list for Admin (via Reports)
  // But for the main "Expenses" list, we usually filter by visible advances.
  // We'll keep this loose here, UI will filter strictness.
  const visibleAdvanceIds = allAdvances.map(a => a.id); // Load all to handle relationships in reports
  const filteredExpenses = allExpenses; // Load all expenses, UI filters by visibility

  const getStableAvatar = (name: string) => {
    if (!name) return `https://ui-avatars.com/api/?name=NA&background=000&color=fff`;
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
    const color = "00000".substring(0, 6 - c.length) + c;
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${color}&color=fff&bold=true&size=128`;
  };

  const addProject = async (data: Omit<Project, 'id' | 'status'>) => {
    const managerId = currentUser?.id;
    const { error } = await supabase.from('projects').insert([{ 
        ...data, 
        managerId, 
        status: 'ACTIVE', 
        assignedEngineers: data.assignedEngineers || [] 
    }]);
    if (error) { showNotification('فشل إضافة المشروع', 'error'); } 
    else { showNotification('تم إضافة المشروع وتعيين المهندسين', 'success'); }
  };

  const editProject = async (id: string, updates: Partial<Project>) => {
      const { error } = await supabase.from('projects').update(updates).eq('id', id);
      if (error) showNotification('فشل تعديل المشروع', 'error');
      else showNotification('تم تحديث بيانات المشروع', 'success');
  };

  const archiveProject = async (projectId: string): Promise<boolean> => { const { error } = await supabase.from('projects').update({ status: 'ARCHIVED' }).eq('id', projectId); if (error) { showNotification('فشل أرشفة المشروع', 'error'); return false; } showNotification('تم نقل المشروع للأرشيف', 'success'); return true; };
  const addUser = async (data: Omit<User, 'id'>) => { const avatarUrl = getStableAvatar(data.name); let managerId = data.managerId; let rootAdminId = currentUser?.rootAdminId || currentUser?.id; if (currentUser?.role === UserRole.ENGINEER) { managerId = currentUser.id; } else if (currentUser?.role === UserRole.ADMIN) { if (!managerId) managerId = currentUser.id; rootAdminId = currentUser.id; } const { error } = await supabase.from('users').insert([{ ...data, avatarUrl, managerId, rootAdminId }]); if (error) { showNotification('فشل إضافة المستخدم', 'error'); } else { showNotification('تم إضافة المستخدم بنجاح', 'success'); } };
  const deleteUser = async (userId: string) => { const { error } = await supabase.from('users').update({ isDeleted: true }).eq('id', userId); if (error) showNotification('فشل الحذف', 'error'); else { showNotification('تم حذف المستخدم بنجاح', 'success'); } };

  const addAdvance = async (data: Omit<Advance, 'id' | 'status' | 'remainingAmount' | 'date'>) => {
    let currentParentRemaining = 0;
    if (data.parentAdvanceId) {
        const parentAdv = allAdvances.find(a => a.id === data.parentAdvanceId);
        if (!parentAdv) { showNotification('خطأ: العهدة الأم غير موجودة', 'error'); return; }
        if (parentAdv.remainingAmount < data.amount) { showNotification('خطأ: رصيد العهدة الأم غير كافٍ', 'error'); return; }
        currentParentRemaining = Number(parentAdv.remainingAmount) - Number(data.amount);
        setAllAdvances(prev => prev.map(a => a.id === parentAdv.id ? { ...a, remainingAmount: currentParentRemaining } : a));
        const { error: parentUpdateError } = await supabase.from('advances').update({ remainingAmount: currentParentRemaining }).eq('id', parentAdv.id);
        if (parentUpdateError) { fetchData(); showNotification('فشل تحديث العهدة الأم', 'error'); return; }
    }
    let initialStatus = AdvanceStatus.PENDING;
    if (currentUser?.role === UserRole.ADMIN) { initialStatus = AdvanceStatus.OPEN; } 
    else if (currentUser?.role === UserRole.ENGINEER) {
        if (data.parentAdvanceId) { initialStatus = AdvanceStatus.OPEN; } else { initialStatus = AdvanceStatus.PENDING; }
    }
    const { data: newAdvData, error } = await supabase.from('advances').insert([{ ...data, status: initialStatus, remainingAmount: Number(data.amount), date: new Date().toISOString().split('T')[0] }]).select().single();
    if (error) { showNotification('فشل العملية', 'error'); fetchData(); } else { setAllAdvances(prev => [...prev, newAdvData]); showNotification('تمت العملية بنجاح', 'success'); }
  };

  const editAdvance = async (id: string, updates: Partial<Advance>) => { const { error } = await supabase.from('advances').update(updates).eq('id', id); if (error) showNotification('فشل التعديل', 'error'); else { showNotification('تم التعديل بنجاح', 'success'); } };
  const addExpense = async (data: Omit<Expense, 'id' | 'status' | 'rejectionReason'>) => { const { error } = await supabase.from('expenses').insert([{ ...data, date: new Date().toISOString().split('T')[0], status: ExpenseStatus.PENDING }]); if (error) showNotification('فشل التسجيل', 'error'); else { showNotification('تم التسجيل بنجاح', 'success'); } };
  const editExpense = async (id: string, updates: Partial<Expense>) => { const { error } = await supabase.from('expenses').update(updates).eq('id', id); if (error) showNotification('فشل التعديل', 'error'); else { showNotification('تم التعديل بنجاح', 'success'); } };
  const updateExpenseStatus = async (expenseId: string, status: ExpenseStatus, reason?: string) => { const { error } = await supabase.from('expenses').update({ status, rejectionReason: reason, isEditable: false }).eq('id', expenseId); if (!error && status === ExpenseStatus.APPROVED) { const expense = allExpenses.find(e => e.id === expenseId); const advance = allAdvances.find(a => a.id === expense?.advanceId); if (expense && advance) { const newRemaining = Number(advance.remainingAmount) - Number(expense.amount); setAllAdvances(prev => prev.map(a => a.id === advance.id ? { ...a, remainingAmount: newRemaining } : a)); await supabase.from('advances').update({ remainingAmount: newRemaining }).eq('id', advance.id); } } };
  const toggleExpenseEditability = async (expenseId: string, isEditable: boolean) => { await supabase.from('expenses').update({ isEditable }).eq('id', expenseId); showNotification(isEditable ? 'تم فتح التعديل' : 'تم قفل التعديل', 'info'); };
  const updateAdvanceStatus = async (advanceId: string, status: AdvanceStatus, reason?: string) => { await supabase.from('advances').update({ status, rejectionReason: reason }).eq('id', advanceId); };
  const closeAdvance = async (advanceId: string, settlementData: any) => { const { error } = await supabase.from('advances').update({ status: AdvanceStatus.CLOSED, settlementData }).eq('id', advanceId); if (!error) { const oldAdvance = allAdvances.find(a => a.id === advanceId); if (oldAdvance && settlementData.deficitAmount > 0) { const newDeficitAdvance = { projectId: oldAdvance.projectId, userId: oldAdvance.userId, amount: Number(settlementData.deficitAmount), remainingAmount: Number(settlementData.deficitAmount), description: `تسوية عجز: ${oldAdvance.description}`, status: AdvanceStatus.OPEN, date: new Date().toISOString().split('T')[0], parentAdvanceId: oldAdvance.parentAdvanceId }; await supabase.from('advances').insert([newDeficitAdvance]); showNotification('تم ترحيل العجز لعهدة جديدة', 'warning'); } } };
  const markNotificationAsRead = async (id: string) => { setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n)); await supabase.from('notifications').update({ isRead: true }).eq('id', id); };
  const markAllNotificationsAsRead = async () => { setNotifications(prev => prev.map(n => ({ ...n, isRead: true }))); if (currentUser) { await supabase.from('notifications').update({ isRead: true }).eq('userId', currentUser.id); } };

  // Calculate unread notifications
  const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;

  return (
    <DataContext.Provider value={{ users: filteredUsers.filter(u => u.id !== currentUser?.id), projects: filteredProjects, advances: filteredAdvances, expenses: filteredExpenses, notifications, unreadNotificationsCount, redirectTarget, clearRedirectTarget, setRedirect, addProject, editProject, archiveProject, addUser, deleteUser, addAdvance, editAdvance, addExpense, editExpense, updateExpenseStatus, toggleExpenseEditability, updateAdvanceStatus, closeAdvance, markNotificationAsRead, markAllNotificationsAsRead, getMyTeam: () => filteredUsers.filter(u => u.id !== currentUser?.id), getMyProjects: () => filteredProjects, getStableAvatar }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => { const context = useContext(DataContext); if (context === undefined) throw new Error('useData must be used within a DataProvider'); return context; };