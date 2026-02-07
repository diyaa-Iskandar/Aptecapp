
import React, { useMemo, useState, useEffect } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { useLanguage } from '../contexts/LanguageContext';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/Button';
import { Plus, X, Filter, Wallet, Calendar, User, FileText, Image as ImageIcon, Briefcase, StickyNote, Edit, FileSpreadsheet, FileCheck, DollarSign, AlertOctagon, CornerDownRight, ArrowRightCircle } from 'lucide-react';
import { useNotification } from '../contexts/NotificationContext';
import { AdvanceStatus, UserRole, Advance, Expense, ExpenseStatus } from '../types';
import * as XLSX from 'xlsx';

export const Advances: React.FC = () => {
  const { t } = useLanguage();
  const { advances, addAdvance, editAdvance, getMyTeam, projects, expenses, users, getStableAvatar, redirectTarget, clearRedirectTarget } = useData();
  const { user } = useAuth();
  const { showNotification } = useNotification();

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false); 
  
  // Sub-Advance Modal State
  const [showSubAdvanceModal, setShowSubAdvanceModal] = useState(false);
  const [sourceAdvanceForSub, setSourceAdvanceForSub] = useState<Advance | null>(null);
  
  const [selectedAdvance, setSelectedAdvance] = useState<Advance | null>(null);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const [editingAdvanceId, setEditingAdvanceId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [filterProject, setFilterProject] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | AdvanceStatus>(AdvanceStatus.OPEN);

  useEffect(() => {
    if (redirectTarget && redirectTarget.page === 'advances' && redirectTarget.itemId) {
        if (redirectTarget.itemType === 'ADVANCE') {
            const targetAdv = advances.find(a => a.id === redirectTarget.itemId);
            if (targetAdv) {
                setSelectedAdvance(targetAdv);
                clearRedirectTarget(); 
            }
        }
    }
  }, [redirectTarget, advances]);

  useEffect(() => {
    const isAnyModalOpen = showAddModal || showEditModal || !!selectedAdvance || !!selectedExpense || !!previewImage || showSubAdvanceModal;
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => { document.body.style.overflow = 'auto'; };
  }, [showAddModal, showEditModal, selectedAdvance, selectedExpense, previewImage, showSubAdvanceModal]);

  if (!user) return null;

  const myTeam = getMyTeam();
  const isAdmin = user.role === UserRole.ADMIN;
  // Accountant creates for engineers, Engineers create for themselves (request)
  const canCreate = isAdmin || user.role === UserRole.ENGINEER; 

  const filteredAdvances = useMemo(() => {
      let list = advances;
      // 'advances' from DataContext is ALREADY strictly filtered for Admin (Only Main) and Engineer (Main + Sub)
      // So we just apply local UI filters here
      
      if (filterProject !== 'ALL') list = list.filter(a => a.projectId === filterProject);
      if (filterStatus !== 'ALL') list = list.filter(a => a.status === filterStatus);
      return list;
  }, [advances, filterProject, filterStatus]);

  const selectedAdvanceDetails = useMemo(() => {
      if (!selectedAdvance) return null;
      const advExpenses = expenses.filter(e => e.advanceId === selectedAdvance.id);
      const project = projects.find(p => p.id === selectedAdvance.projectId);
      const advUser = users.find(u => u.id === selectedAdvance.userId);
      const totalSpent = advExpenses.filter(e => e.status === ExpenseStatus.APPROVED).reduce((sum, e) => sum + e.amount, 0);

      let deficit = 0;
      let returned = 0;
      let settlementNotes = '';
      if (selectedAdvance.settlementData) {
          deficit = (selectedAdvance.settlementData as any).deficitAmount || (selectedAdvance.settlementData as any).deficit || 0;
          returned = selectedAdvance.settlementData.returnedCashAmount || 0;
          settlementNotes = selectedAdvance.settlementData.notes || '';
      }

      // Check for Sub-Advances (Only relevant for Engineers viewing their Main Advance)
      // Note: Admin shouldn't see this list in the UI per requirement, but logic handles it safely
      const subAdvances = advances.filter(a => a.parentAdvanceId === selectedAdvance.id);

      return {
          expenses: advExpenses,
          project,
          user: advUser,
          totalSpent,
          deficit,
          returned,
          settlementNotes,
          subAdvances
      };
  }, [selectedAdvance, expenses, projects, users, advances]);

  // Sub-Advance Handler
  const openSubAdvanceModal = (e: React.MouseEvent, advance: Advance) => {
      e.stopPropagation();
      setSourceAdvanceForSub(advance);
      setSelectedProjectId(advance.projectId);
      setDescription(`عهدة فرعية من: ${advance.description}`);
      setShowSubAdvanceModal(true);
  };

  const handleSubAdvanceSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!sourceAdvanceForSub) return;
      setIsSubmitting(true);
      
      try {
          await addAdvance({
              projectId: sourceAdvanceForSub.projectId,
              userId: selectedUserId,
              amount: parseFloat(amount),
              description: description,
              parentAdvanceId: sourceAdvanceForSub.id
          });
          setShowSubAdvanceModal(false);
          setSourceAdvanceForSub(null);
          setSelectedUserId('');
          setAmount('');
          setDescription('');
      } catch (error) {
          console.error(error);
          showNotification('حدث خطأ أثناء إنشاء العهدة الفرعية', 'error');
      } finally {
          setIsSubmitting(false);
      }
  };

  const openAddModal = () => { setEditingAdvanceId(null); setSelectedProjectId(''); setSelectedUserId(''); setAmount(''); setDescription(''); setShowAddModal(true); };
  const openEditModal = (e: React.MouseEvent, advance: Advance) => { e.stopPropagation(); setEditingAdvanceId(advance.id); setSelectedProjectId(advance.projectId); setSelectedUserId(advance.userId); setAmount(advance.amount.toString()); setDescription(advance.description); setShowEditModal(true); };
  
  const handleSubmit = async (e: React.FormEvent) => { 
      e.preventDefault(); 
      setIsSubmitting(true); 
      try { 
          if (editingAdvanceId) { 
              await editAdvance(editingAdvanceId, { amount: parseFloat(amount), description: description }); 
              setShowEditModal(false); 
          } else { 
              if (selectedProjectId && (selectedUserId || user.id) && amount && description) { 
                  const targetUser = isAdmin ? selectedUserId : user.id;
                  await addAdvance({ projectId: selectedProjectId, userId: targetUser, amount: parseFloat(amount), description: description }); 
                  setShowAddModal(false); 
              } 
          } 
          setEditingAdvanceId(null); setSelectedProjectId(''); setSelectedUserId(''); setAmount(''); setDescription(''); 
      } catch (error) { 
          console.error("Error", error); 
          showNotification('حدث خطأ', 'error'); 
      } finally { 
          setIsSubmitting(false); 
      } 
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-700 p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
          <h2 className="text-2xl font-black text-slate-800 dark:text-white flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400"><Wallet size={24} /></div>
              {t('advancesList')}
          </h2>
          <div className="flex flex-wrap gap-3 w-full md:w-auto">
             {/* Filters */}
             <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <Filter size={18} className="text-slate-400" />
                <select value={filterProject} onChange={e => setFilterProject(e.target.value)} className="bg-transparent text-sm font-bold outline-none text-slate-700 dark:text-slate-200 cursor-pointer"><option value="ALL">{t('allProjects')}</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
             </div>
             <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as any)} className="bg-transparent text-sm font-bold outline-none text-slate-700 dark:text-slate-200 cursor-pointer">
                    <option value={AdvanceStatus.OPEN}>{t('statusOpen')}</option>
                    <option value={AdvanceStatus.CLOSED}>{t('statusClosed')}</option>
                    <option value="ALL">{t('filterAll')}</option>
                </select>
             </div>
             {canCreate && (<Button onClick={openAddModal} variant="primary" className="shadow-lg shadow-blue-500/20"><Plus size={18} /><span>{isAdmin ? 'صرف عهدة' : 'طلب عهدة'}</span></Button>)}
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
          {filteredAdvances.map((advance) => {
            const advUser = users.find(u => u.id === advance.userId) || { name: advance.userId, avatarUrl: undefined };
            const project = projects.find(p => p.id === advance.projectId);
            const spentRatio = ((advance.amount - advance.remainingAmount) / advance.amount) * 100;
            const barColor = spentRatio > 90 ? 'bg-red-500' : (spentRatio > 75 ? 'bg-amber-500' : 'bg-blue-500');
            const parentAdvance = advance.parentAdvanceId ? advances.find(a => a.id === advance.parentAdvanceId) : null;

            return (
                <div key={advance.id} onClick={() => setSelectedAdvance(advance)} className="group bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-xl dark:hover:shadow-blue-900/10 transition-all duration-300 relative flex flex-col justify-between h-full cursor-pointer overflow-hidden">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-slate-100 to-transparent dark:from-slate-700/30 rounded-bl-full opacity-50 pointer-events-none"></div>
                  {isAdmin && (<button onClick={(e) => openEditModal(e, advance)} className="absolute top-4 left-4 p-2 bg-slate-50 hover:bg-blue-100 text-slate-400 hover:text-blue-600 rounded-lg dark:bg-slate-700 dark:hover:bg-slate-600 transition-colors z-20 shadow-sm" title={t('edit')}><Edit size={16} /></button>)}
                  <div className="relative z-10">
                    <div className="flex justify-between items-start mb-5">
                        <div className="text-[10px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-full border border-blue-100 dark:border-blue-800 uppercase tracking-wide">{project?.name}</div>
                        <StatusBadge status={advance.status} />
                    </div>
                    {parentAdvance && (<div className="mb-2 flex items-center gap-1.5 text-[10px] text-slate-400 font-bold bg-slate-50 dark:bg-slate-900 px-2 py-1 rounded-md w-fit border border-slate-100 dark:border-slate-800"><CornerDownRight size={12} className="text-slate-400" /> من عهدة: {parentAdvance.description}</div>)}
                    <h3 className="font-black text-xl text-slate-800 dark:text-white mb-2 leading-tight group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{advance.description}</h3>
                    <p className="text-xs font-medium text-slate-400 mb-6 flex items-center gap-1"><Calendar size={12}/> {advance.date}</p>
                    <div className="flex items-center gap-3 mb-6 p-2.5 bg-slate-50 dark:bg-slate-700/50 rounded-xl border border-slate-100 dark:border-slate-700"><img src={advUser.avatarUrl || getStableAvatar(advUser.name)} alt={advUser.name} className="w-9 h-9 rounded-full border-2 border-white dark:border-slate-500 shadow-sm object-cover" /><span className="text-sm font-bold text-slate-700 dark:text-slate-200">{advUser.name}</span></div>
                  </div>
                  <div className="relative z-10 mt-auto">
                    <div className="flex justify-between items-end mb-2"><div><p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{t('totalValue')}</p><p className="font-black text-lg text-slate-800 dark:text-white">{advance.amount.toLocaleString()} <span className="text-xs font-medium text-slate-400">{t('currency')}</span></p></div><div className="text-end"><p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">{t('remaining')}</p><p className={`font-black text-lg ${advance.remainingAmount < 500 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}`}>{advance.remainingAmount.toLocaleString()} <span className="text-xs font-medium opacity-70">{t('currency')}</span></p></div></div>
                    <div className="w-full bg-slate-100 dark:bg-slate-700 h-3 rounded-full overflow-hidden mb-1 shadow-inner"><div className={`h-full rounded-full transition-all duration-700 ${barColor} shadow-sm`} style={{ width: `${Math.min(spentRatio, 100)}%` }}/></div>
                    <div className="flex justify-between text-[10px] font-bold text-slate-400 dark:text-slate-500 mt-1"><span>{t('spentPercentage')}</span><span>{spentRatio.toFixed(0)}%</span></div>
                  </div>
                </div>
            );
          })}
          {filteredAdvances.length === 0 && (<div className="col-span-full py-24 text-center text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl bg-slate-50 dark:bg-slate-800/50 flex flex-col items-center justify-center"><Wallet size={64} className="mb-4 opacity-30" /><p className="font-bold">لا توجد عهد تطابق الفلتر الحالي</p></div>)}
        </div>
      </div>

      {/* --- Sub-Advance Modal (High Z-Index) --- */}
      {showSubAdvanceModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/90 backdrop-blur-xl p-4 animate-fade-in">
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md animate-scale-in flex flex-col max-h-[90vh] border border-white/10">
                  <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="text-xl font-black text-slate-800 dark:text-white">صرف عهدة فرعية</h3>
                      <button onClick={() => setShowSubAdvanceModal(false)} className="p-2 rounded-full bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-red-500 transition-colors"><X size={20} /></button>
                  </div>
                  <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
                      <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-800">
                          <p className="text-xs text-blue-600 dark:text-blue-300 font-bold mb-1">العهدة المصدر</p>
                          <p className="font-bold text-slate-800 dark:text-white">{sourceAdvanceForSub?.description}</p>
                          <p className="text-xs text-slate-500 mt-1">المتبقي: {sourceAdvanceForSub?.remainingAmount.toLocaleString()}</p>
                      </div>
                      <form onSubmit={handleSubAdvanceSubmit} className="space-y-5">
                          <div>
                              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">الفني المستلم</label>
                              <div className="relative">
                                  <select required value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)} disabled={isSubmitting} className="input-modern w-full p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-800 dark:text-white font-medium outline-none appearance-none disabled:opacity-50">
                                      <option value="">اختر الفني...</option>
                                      {myTeam.filter(u => u.role === UserRole.TECHNICIAN).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                                  </select>
                                  <div className="absolute left-3 top-4 pointer-events-none text-slate-400"><User size={16}/></div>
                              </div>
                          </div>
                          <div><label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">{t('description')}</label><input required type="text" value={description} onChange={(e) => setDescription(e.target.value)} disabled={isSubmitting} className="input-modern w-full p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-800 dark:text-white font-medium outline-none" /></div>
                          <div><label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">{t('advanceValue')}</label><input required type="number" min="1" max={sourceAdvanceForSub?.remainingAmount} value={amount} onChange={(e) => setAmount(e.target.value)} disabled={isSubmitting} className="input-modern w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-900 dark:text-white text-2xl font-black outline-none font-mono" placeholder="0" /></div>
                          <div className="pt-4"><Button type="submit" isLoading={isSubmitting} className="w-full py-4 text-lg font-bold shadow-xl shadow-blue-500/20">{t('save')}</Button></div>
                      </form>
                  </div>
              </div>
          </div>
      )}

      {/* --- ADD MODAL (Standard) --- */}
      {(showAddModal || showEditModal) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md animate-scale-in flex flex-col max-h-[90vh] border border-white/10">
            <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <h3 className="text-xl font-black text-slate-800 dark:text-white">{showEditModal ? 'تعديل العهدة' : (isAdmin ? 'صرف عهدة' : 'طلب عهدة')}</h3>
                <button onClick={() => { setShowAddModal(false); setShowEditModal(false); }} className="p-2 rounded-full bg-white dark:bg-slate-800 text-slate-400 hover:text-red-500 shadow-sm transition-colors"><X size={20} /></button>
            </div>
            <div className="p-8 overflow-y-auto custom-scrollbar flex-1">
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div><label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">{t('selectProject')}</label><div className="relative"><select required value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)} disabled={showEditModal || isSubmitting} className="input-modern w-full p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-800 dark:text-white font-medium outline-none appearance-none disabled:opacity-50"><option value="">{t('selectProject')}</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select><div className="absolute left-3 top-4 pointer-events-none text-slate-400"><Briefcase size={16}/></div></div></div>
                  {isAdmin && (<div><label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">{t('selectUser')}</label><div className="relative"><select required value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)} disabled={showEditModal || isSubmitting} className="input-modern w-full p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-800 dark:text-white font-medium outline-none appearance-none disabled:opacity-50"><option value="">{t('selectUser')}</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select><div className="absolute left-3 top-4 pointer-events-none text-slate-400"><User size={16}/></div></div></div>)}
                  <div><label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">{t('description')}</label><input required type="text" value={description} onChange={(e) => setDescription(e.target.value)} disabled={isSubmitting} className="input-modern w-full p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-800 dark:text-white font-medium outline-none" placeholder="مثال: عهدة نقل ومواصلات" /></div>
                  <div><label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">{t('advanceValue')}</label><input required type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={isSubmitting} className="input-modern w-full p-4 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-900 dark:text-white text-2xl font-black outline-none font-mono" placeholder="0" /></div>
                  <div className="pt-4"><Button type="submit" isLoading={isSubmitting} className="w-full py-4 text-lg font-bold shadow-xl shadow-blue-500/20">{t('save')}</Button></div>
                </form>
            </div>
          </div>
        </div>
      )}

      {/* Main Details Modal (Z-50) */}
      {selectedAdvance && selectedAdvanceDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-md p-4 animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-5xl animate-scale-in flex flex-col max-h-[90vh] border border-white/10">
                <div className="flex justify-between items-center p-8 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                    <div><h3 className="text-2xl font-black text-slate-800 dark:text-white flex items-center gap-3"><div className="p-2 bg-blue-600 rounded-lg text-white shadow-lg shadow-blue-500/30"><Wallet size={24} /></div>{selectedAdvance.description}</h3><div className="flex flex-wrap items-center gap-4 mt-2 text-sm font-medium text-slate-500 dark:text-slate-400"><span className="flex items-center gap-1.5"><Briefcase size={16} className="text-blue-500" /> {selectedAdvanceDetails.project?.name}</span><span className="w-1 h-1 bg-slate-300 rounded-full"></span><span className="flex items-center gap-1.5"><User size={16} className="text-blue-500" /> {selectedAdvanceDetails.user?.name}</span></div></div>
                    <button onClick={() => setSelectedAdvance(null)} className="p-2.5 bg-white dark:bg-slate-800 rounded-full hover:text-red-500 text-slate-400 shadow-md transition-all hover:rotate-90"><X size={20} /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    {/* Advance Details Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                         <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-100 dark:border-blue-800/50 relative overflow-hidden"><div className="absolute right-0 top-0 w-24 h-24 bg-blue-500/10 rounded-bl-full -mr-4 -mt-4"></div><p className="text-xs text-blue-600 dark:text-blue-400 font-bold uppercase tracking-widest mb-2">قيمة العهدة</p><p className="text-3xl font-black text-slate-800 dark:text-white">{selectedAdvance.amount.toLocaleString()} <small className="text-sm font-bold text-slate-400">{t('currency')}</small></p></div>
                         <div className="bg-amber-50 dark:bg-amber-900/20 p-6 rounded-2xl border border-amber-100 dark:border-amber-800/50 relative overflow-hidden"><div className="absolute right-0 top-0 w-24 h-24 bg-amber-500/10 rounded-bl-full -mr-4 -mt-4"></div><p className="text-xs text-amber-600 dark:text-amber-400 font-bold uppercase tracking-widest mb-2">المصروف الفعلي</p><p className="text-3xl font-black text-slate-800 dark:text-white">{selectedAdvanceDetails.totalSpent.toLocaleString()} <small className="text-sm font-bold text-slate-400">{t('currency')}</small></p></div>
                         <div className="bg-emerald-50 dark:bg-emerald-900/20 p-6 rounded-2xl border border-emerald-100 dark:border-emerald-800/50 relative overflow-hidden"><div className="absolute right-0 top-0 w-24 h-24 bg-emerald-500/10 rounded-bl-full -mr-4 -mt-4"></div><p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-widest mb-2">الرصيد المتبقي</p><p className="text-3xl font-black text-slate-800 dark:text-white">{selectedAdvance.remainingAmount.toLocaleString()} <small className="text-sm font-bold text-slate-400">{t('currency')}</small></p></div>
                    </div>

                    {/* Sub-Advance Action (Engineer Only) */}
                    {user.role === UserRole.ENGINEER && selectedAdvance.status === AdvanceStatus.OPEN && selectedAdvance.remainingAmount > 0 && selectedAdvance.userId === user.id && (
                        <div className="mb-8 p-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl flex items-center justify-between shadow-sm">
                            <div><h4 className="font-bold text-slate-800 dark:text-white">إسناد عهدة فرعية</h4><p className="text-sm text-slate-500 dark:text-slate-400 mt-1">صرف مبلغ لفني من رصيد هذه العهدة</p></div>
                            <Button onClick={(e) => openSubAdvanceModal(e, selectedAdvance)} className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/20"><ArrowRightCircle size={18} /> صرف عهدة فرعية</Button>
                        </div>
                    )}

                    {/* Show Sub-Advances List IF User is Engineer */}
                    {user.role === UserRole.ENGINEER && selectedAdvanceDetails.subAdvances.length > 0 && (
                        <div className="mb-8">
                            <h4 className="text-sm font-bold text-indigo-600 dark:text-indigo-400 mb-3 uppercase tracking-wider flex items-center gap-2"><CornerDownRight size={16}/> العهد الفرعية المسندة</h4>
                            <div className="grid gap-3">
                                {selectedAdvanceDetails.subAdvances.map(sub => (
                                    <div key={sub.id} className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center">
                                        <div>
                                            <p className="font-bold text-slate-800 dark:text-white">{sub.description}</p>
                                            <p className="text-xs text-slate-500">إلى: {users.find(u => u.id === sub.userId)?.name}</p>
                                        </div>
                                        <div className="text-end">
                                            <p className="font-bold">{sub.amount.toLocaleString()} ج.م</p>
                                            <p className="text-xs text-emerald-600">متبقي: {sub.remainingAmount.toLocaleString()}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <h4 className="text-xl font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-3"><div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-lg"><FileText size={20} className="text-slate-600 dark:text-slate-300"/></div>تفاصيل المصروفات</h4>
                    <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                        <table className="w-full text-start">
                            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider"><tr><th className="py-4 px-6 text-start">الوصف</th><th className="py-4 px-6 text-start">التاريخ</th><th className="py-4 px-6 text-start">المبلغ</th><th className="py-4 px-6 text-start">الحالة</th></tr></thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50 text-sm bg-white dark:bg-slate-900">
                                {selectedAdvanceDetails.expenses.map(exp => (<tr key={exp.id} onClick={() => setSelectedExpense(exp)} className="hover:bg-blue-50/50 dark:hover:bg-slate-800 cursor-pointer transition-colors"><td className="py-4 px-6 font-bold text-slate-800 dark:text-white">{exp.description}</td><td className="py-4 px-6 text-slate-500 dark:text-slate-400 font-medium">{exp.date}</td><td className="py-4 px-6 font-black text-slate-700 dark:text-slate-200">{exp.amount.toLocaleString()}</td><td className="py-4 px-6"><StatusBadge status={exp.status} /></td></tr>))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};
