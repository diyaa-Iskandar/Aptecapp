
import React, { useState, useMemo, useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/Button';
import { Briefcase, MapPin, Plus, X, Archive, Wallet, FileText, ArrowDown, ChevronRight, CheckCircle, AlertCircle, Coins, Image as ImageIcon, AlertTriangle, ArrowRightCircle, Loader, Trash2, Users, Edit } from 'lucide-react';
import { UserRole, AdvanceStatus, ExpenseStatus } from '../types';
import { useNotification } from '../contexts/NotificationContext';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';

export const Projects: React.FC = () => {
  const { t } = useLanguage();
  const { projects, addProject, editProject, archiveProject, advances, expenses, users, addAdvance } = useData();
  const { user } = useAuth();
  const { showNotification } = useNotification();
  
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

  const [showArchiveWarning, setShowArchiveWarning] = useState(false); 
  const [projectToArchive, setProjectToArchive] = useState<string | null>(null);
  const [isArchivingId, setIsArchivingId] = useState<string | null>(null); 

  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [selectedEngineers, setSelectedEngineers] = useState<string[]>([]);

  const [selectedProjectForDetails, setSelectedProjectForDetails] = useState<string | null>(null);
  const [expandedAdvanceId, setExpandedAdvanceId] = useState<string | null>(null);

  const [showCarryOverModal, setShowCarryOverModal] = useState(false);
  const [carryOverData, setCarryOverData] = useState({ projectId: '', userId: '', amount: 0, description: '' });

  if (!user) return null;

  const activeProjects = projects.filter(p => p.status === 'ACTIVE' || !p.status);
  
  // Get all engineers available (Global list for Admin to assign)
  // Note: users from context are already filtered, so we filter by Role again to be safe
  const allEngineers = users.filter(u => u.role === UserRole.ENGINEER);

  const openAddModal = () => {
      setIsEditing(false);
      setEditingProjectId(null);
      setName('');
      setLocation('');
      setSelectedEngineers([]);
      setShowModal(true);
  };

  const openEditModal = (e: React.MouseEvent, project: any) => {
      e.stopPropagation();
      setIsEditing(true);
      setEditingProjectId(project.id);
      setName(project.name);
      setLocation(project.location);
      setSelectedEngineers(project.assignedEngineers || []);
      setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if(name && location) {
        if (isEditing && editingProjectId) {
            await editProject(editingProjectId, {
                name,
                location,
                assignedEngineers: selectedEngineers
            });
        } else {
            await addProject({
                name,
                location,
                managerId: user.id,
                assignedEngineers: selectedEngineers
            });
        }
        setShowModal(false);
        setName('');
        setLocation('');
        setSelectedEngineers([]);
    }
  };

  const toggleEngineerSelection = (engineerId: string) => {
      setSelectedEngineers(prev => 
          prev.includes(engineerId) 
              ? prev.filter(id => id !== engineerId) 
              : [...prev, engineerId]
      );
  };

  const handleArchiveClick = async (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      e.preventDefault();
      
      const projectAdvances = advances.filter(a => a.projectId === id);
      const hasActiveAdvances = projectAdvances.some(a => a.status === AdvanceStatus.OPEN || a.status === AdvanceStatus.PENDING);

      if (hasActiveAdvances) {
          setProjectToArchive(id);
          setShowArchiveWarning(true);
      } else {
          if(window.confirm('هل أنت متأكد من أرشفة هذا المشروع؟ سيتم نقله إلى الأعمال السابقة.')) {
              setIsArchivingId(id);
              await archiveProject(id);
              setIsArchivingId(null);
          }
      }
  };

  // --- Project Details Logic ---
  const projectDetails = useMemo(() => {
      if(!selectedProjectForDetails) return null;
      const project = projects.find(p => p.id === selectedProjectForDetails);
      if(!project) return null;

      // Filter only MAIN advances for the "Budget" Calculation
      // (Assuming Main advances don't have parentAdvanceId)
      // Actually, budget is sum of money entered into the project.
      // Usually, money enters via Accountant -> Engineer.
      const allProjectAdvances = advances.filter(a => a.projectId === project.id);
      const mainAdvances = allProjectAdvances.filter(a => !a.parentAdvanceId);
      
      const totalBudget = mainAdvances.reduce((sum, a) => sum + a.amount, 0);
      
      // Total Remaining in the system for this project = Sum of remaining of ALL advances (Main + Sub)
      // Why? because money moves from Main to Sub. The physical cash exists in pockets.
      const totalRemaining = allProjectAdvances.reduce((sum, a) => sum + a.remainingAmount, 0);
      
      // Total Spent = Budget - Remaining
      const totalSpent = totalBudget - totalRemaining;

      // Prepare list for display (Hierarchical or Flat? Requested: Main Advances details)
      // We will show Main Advances, and allow expanding to see Subs if needed, or just Main stats.
      const displayAdvances = mainAdvances.map(adv => {
          const advExpenses = expenses.filter(e => e.advanceId === adv.id); // Direct expenses
          
          // Check for sub-advances
          const subAdvances = allProjectAdvances.filter(sub => sub.parentAdvanceId === adv.id);
          
          let deficit = 0;
          let returned = 0;
          if (adv.settlementData) {
              deficit = (adv.settlementData as any).deficitAmount || 0;
              returned = adv.settlementData.returnedCashAmount || 0;
          }

          return { 
              ...adv, 
              expenses: advExpenses, 
              subAdvancesCount: subAdvances.length,
              deficit, 
              returned 
          };
      });

      const chartData = [
          { name: 'المصروف الفعلي', value: totalSpent, color: '#f59e0b' }, // Amber
          { name: 'الرصيد المتبقي', value: totalRemaining, color: '#10b981' }, // Emerald
      ];

      return { project, advances: displayAdvances, totalBudget, totalRemaining, totalSpent, chartData };
  }, [selectedProjectForDetails, projects, advances, expenses]);

  const handleCarryOverDeficit = (adv: any) => {
      setCarryOverData({ projectId: adv.projectId, userId: adv.userId, amount: adv.deficit, description: `ترحيل عجز عهدة: ${adv.description}` });
      setShowCarryOverModal(true);
  };

  const confirmCarryOver = async () => {
      await addAdvance({ projectId: carryOverData.projectId, userId: carryOverData.userId, amount: carryOverData.amount, description: carryOverData.description });
      setShowCarryOverModal(false);
      showNotification('تم إنشاء عهدة جديدة بقيمة العجز بنجاح', 'success');
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-black text-slate-800 dark:text-white flex items-center gap-3">
            <div className="p-2.5 bg-blue-100 dark:bg-blue-900/30 rounded-xl text-blue-600 dark:text-blue-400 shadow-sm"><Briefcase size={24} /></div>
            {t('projectsList')}
        </h2>
        {user.role === UserRole.ADMIN && (
            <Button onClick={openAddModal} className="shadow-lg shadow-blue-500/20">
                <Plus size={18} />
                <span>{t('addProject')}</span>
            </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeProjects.map(proj => (
            <div key={proj.id} onClick={() => setSelectedProjectForDetails(proj.id)} className="bg-white dark:bg-slate-800 rounded-3xl shadow-sm hover:shadow-xl border border-slate-100 dark:border-slate-700 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 cursor-pointer overflow-hidden group">
                <div className="p-6 pb-2">
                    <div className="flex items-start justify-between mb-4">
                        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-2xl shadow-sm"><Briefcase size={24} /></div>
                        {user.role === UserRole.ADMIN && (
                            <button onClick={(e) => openEditModal(e, proj)} className="p-2 bg-slate-50 dark:bg-slate-700 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-slate-400 hover:text-blue-600 rounded-full transition-colors">
                                <Edit size={16} />
                            </button>
                        )}
                    </div>
                    <div>
                        <h3 className="font-black text-xl text-slate-800 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{proj.name}</h3>
                        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-sm mt-2 font-medium"><MapPin size={16} /><span>{proj.location}</span></div>
                        {proj.assignedEngineers && proj.assignedEngineers.length > 0 && (
                            <div className="mt-3 flex items-center gap-1 text-xs font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 px-2 py-1 rounded w-fit">
                                <Users size={12}/> {proj.assignedEngineers.length} مهندسين
                            </div>
                        )}
                    </div>
                </div>
                <div className="p-4 pt-0 mt-4 flex justify-between items-center border-t border-slate-50 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-800/50">
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-wide">الإجراءات</div>
                    {user.role === UserRole.ADMIN && (
                        <button onClick={(e) => handleArchiveClick(e, proj.id)} disabled={isArchivingId === proj.id} className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-700 hover:bg-amber-50 dark:hover:bg-amber-900/30 text-slate-500 hover:text-amber-600 dark:text-slate-300 dark:hover:text-amber-400 rounded-xl border border-slate-200 dark:border-slate-600 transition-all shadow-sm active:scale-95 disabled:opacity-50" type="button">
                            {isArchivingId === proj.id ? <Loader size={16} className="animate-spin text-amber-500"/> : <Archive size={16} />} <span className="text-xs font-bold">أرشفة</span>
                        </button>
                    )}
                </div>
            </div>
        ))}
        {activeProjects.length === 0 && (<div className="col-span-full py-24 text-center text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-3xl bg-slate-50 dark:bg-slate-800/50 flex flex-col items-center justify-center"><Briefcase size={64} className="mb-4 opacity-20" /><p className="font-bold">{t('noProjects')}</p></div>)}
      </div>

      {/* ADD/EDIT MODAL with Engineers Selection */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-fade-in">
           <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-lg p-8 animate-scale-in border border-white/10 flex flex-col max-h-[90vh]">
             <div className="flex justify-between items-center mb-6">
               <h3 className="text-xl font-black text-slate-800 dark:text-white">{isEditing ? 'تعديل المشروع' : t('addProject')}</h3>
               <button onClick={() => setShowModal(false)} className="p-2 rounded-full bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-red-500 shadow-sm transition-colors border border-slate-100 dark:border-slate-700"><X size={20} /></button>
             </div>
             <form onSubmit={handleSubmit} className="space-y-5 flex-1 overflow-y-auto custom-scrollbar px-1">
                 <div>
                     <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">{t('projectName')}</label>
                     <input required type="text" value={name} onChange={e => setName(e.target.value)} className="input-modern w-full p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl outline-none text-slate-900 dark:text-white font-medium border border-slate-200 dark:border-slate-600 focus:ring-2 focus:ring-blue-500" placeholder="اسم المشروع..."/>
                 </div>
                 <div>
                     <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">{t('projectLocation')}</label>
                     <input required type="text" value={location} onChange={e => setLocation(e.target.value)} className="input-modern w-full p-3.5 bg-slate-50 dark:bg-slate-800 rounded-xl outline-none text-slate-900 dark:text-white font-medium border border-slate-200 dark:border-slate-600 focus:ring-2 focus:ring-blue-500" placeholder="موقع المشروع..."/>
                 </div>
                 
                 {/* Engineers Selection */}
                 <div>
                     <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide">تعيين مهندسين للمشروع</label>
                     <div className="border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 max-h-40 overflow-y-auto custom-scrollbar space-y-2">
                         {allEngineers.length > 0 ? allEngineers.map(eng => (
                             <div key={eng.id} onClick={() => toggleEngineerSelection(eng.id)} className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${selectedEngineers.includes(eng.id) ? 'bg-blue-100 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-800' : 'hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
                                 <div className={`w-5 h-5 rounded border flex items-center justify-center ${selectedEngineers.includes(eng.id) ? 'bg-blue-500 border-blue-500' : 'border-slate-300 dark:border-slate-500'}`}>
                                     {selectedEngineers.includes(eng.id) && <CheckCircle size={14} className="text-white"/>}
                                 </div>
                                 <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{eng.name}</span>
                             </div>
                         )) : <p className="text-xs text-slate-400 text-center">لا يوجد مهندسين مضافين للنظام</p>}
                     </div>
                 </div>

                 <div className="pt-4"><Button type="submit" className="w-full py-4 text-lg font-bold shadow-xl shadow-blue-500/20 rounded-xl">{t('save')}</Button></div>
             </form>
           </div>
        </div>
      )}

      {/* Archive & Carry Over Modals (Kept same) */}
      {showArchiveWarning && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4 animate-fade-in">
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md p-8 animate-scale-in border border-white/10 text-center">
                  <div className="w-16 h-16 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-4"><AlertTriangle size={32} /></div>
                  <h3 className="text-xl font-black text-slate-800 dark:text-white mb-2">لا يمكن أرشفة المشروع</h3>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">هناك عهد نشطة (سارية أو معلقة) مرتبطة بهذا المشروع. <br/>يجب تصفية وإغلاق جميع العهد أولاً.</p>
                  <Button onClick={() => setShowArchiveWarning(false)} className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white border-0 shadow-none">حسناً، فهمت</Button>
              </div>
          </div>
      )}
      {showCarryOverModal && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4 animate-fade-in">
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-md p-8 animate-scale-in border border-white/10">
                  <h3 className="text-xl font-black text-slate-800 dark:text-white mb-4">تأكيد ترحيل العجز</h3>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">سيتم إنشاء عهدة جديدة للموظف بقيمة العجز ({carryOverData.amount}) ليتم خصمها أو تسويتها لاحقاً.</p>
                  <div className="space-y-3">
                      <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700"><p className="text-xs text-slate-400 font-bold">الوصف</p><p className="font-bold text-slate-800 dark:text-white">{carryOverData.description}</p></div>
                      <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700"><p className="text-xs text-slate-400 font-bold">المبلغ</p><p className="font-bold text-red-600 dark:text-red-400">{carryOverData.amount}</p></div>
                  </div>
                  <div className="flex gap-3 mt-6">
                      <Button onClick={() => setShowCarryOverModal(false)} variant="secondary" className="flex-1">إلغاء</Button>
                      <Button onClick={confirmCarryOver} className="flex-1">تأكيد وإنشاء</Button>
                  </div>
              </div>
          </div>
      )}
      
      {/* Project Details Modal (Enhanced with Charts) */}
      {selectedProjectForDetails && projectDetails && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4 animate-fade-in" onClick={() => setSelectedProjectForDetails(null)}>
              <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl w-full max-w-6xl overflow-hidden animate-scale-in flex flex-col max-h-[90vh] border border-white/10" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-between items-center p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                      <div>
                          <h3 className="text-2xl font-black text-slate-800 dark:text-white flex items-center gap-3"><Briefcase size={24} className="text-blue-600" />{projectDetails.project.name}</h3>
                          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2"><MapPin size={14} /> {projectDetails.project.location}</p>
                      </div>
                      <button onClick={() => setSelectedProjectForDetails(null)} className="p-2 bg-white dark:bg-slate-800 rounded-full hover:text-red-500 shadow-sm"><X size={24} /></button>
                  </div>
                  
                  {/* Financial Overview (Charts & Stats) */}
                  <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 border-b border-slate-100 dark:border-slate-800">
                      {/* Stats */}
                      <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-blue-50 dark:bg-blue-900/20 p-5 rounded-2xl border border-blue-100 dark:border-blue-800 flex flex-col justify-center">
                              <p className="text-blue-600 dark:text-blue-400 text-xs font-bold uppercase tracking-wider mb-2">الميزانية الكلية</p>
                              <p className="text-3xl font-black text-slate-800 dark:text-white">{projectDetails.totalBudget.toLocaleString()} <span className="text-sm text-slate-400 font-medium">ج.م</span></p>
                              <p className="text-[10px] text-slate-500 mt-1">مجموع العهد الرئيسية</p>
                          </div>
                          <div className="bg-amber-50 dark:bg-amber-900/20 p-5 rounded-2xl border border-amber-100 dark:border-amber-800 flex flex-col justify-center">
                              <p className="text-amber-600 dark:text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">إجمالي المصروف</p>
                              <p className="text-3xl font-black text-slate-800 dark:text-white">{projectDetails.totalSpent.toLocaleString()} <span className="text-sm text-slate-400 font-medium">ج.م</span></p>
                              <p className="text-[10px] text-slate-500 mt-1">شامل الرئيسي والفرعي</p>
                          </div>
                          <div className="bg-emerald-50 dark:bg-emerald-900/20 p-5 rounded-2xl border border-emerald-100 dark:border-emerald-800 flex flex-col justify-center">
                              <p className="text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase tracking-wider mb-2">الرصيد الحالي</p>
                              <p className="text-3xl font-black text-slate-800 dark:text-white">{projectDetails.totalRemaining.toLocaleString()} <span className="text-sm text-slate-400 font-medium">ج.م</span></p>
                              <p className="text-[10px] text-slate-500 mt-1">سيولة في يد الفريق</p>
                          </div>
                      </div>
                      
                      {/* Visual Chart */}
                      <div className="h-40 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-2 relative">
                          <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                  <Pie data={projectDetails.chartData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5} dataKey="value">
                                      {projectDetails.chartData.map((entry, index) => (
                                          <Cell key={`cell-${index}`} fill={entry.color} />
                                      ))}
                                  </Pie>
                                  <Tooltip />
                              </PieChart>
                          </ResponsiveContainer>
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                              <p className="text-xs font-bold text-slate-400">الموقف المالي</p>
                          </div>
                      </div>
                  </div>

                  <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4">
                      <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2"><Wallet size={18}/> تفاصيل العهد الرئيسية</h4>
                      {projectDetails.advances.length === 0 ? (
                          <div className="text-center py-12 text-slate-400">لا توجد عهد أو معاملات مالية لهذا المشروع</div>
                      ) : (
                          projectDetails.advances.map(adv => (
                              <div key={adv.id} className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm">
                                  <div className="p-5 flex flex-col md:flex-row items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors" onClick={() => setExpandedAdvanceId(expandedAdvanceId === adv.id ? null : adv.id)}>
                                      <div className="flex items-center gap-4 w-full md:w-auto">
                                          <div className={`p-3 rounded-xl ${adv.status === AdvanceStatus.OPEN ? 'bg-green-100 text-green-600 dark:bg-green-900/30' : 'bg-slate-100 text-slate-500 dark:bg-slate-700'}`}><Wallet size={20} /></div>
                                          <div>
                                              <h4 className="font-bold text-slate-800 dark:text-white text-lg flex items-center gap-2">{adv.description} {adv.status === AdvanceStatus.CLOSED && <span className="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-600 px-2 py-0.5 rounded-full">تمت التصفية</span>}</h4>
                                              <div className="flex items-center gap-3 text-xs text-slate-500 mt-1"><span>{users.find(u => u.id === adv.userId)?.name}</span><span className="w-1 h-1 bg-slate-300 rounded-full"></span><span>{adv.date}</span></div>
                                          </div>
                                      </div>
                                      <div className="flex items-center gap-6 mt-4 md:mt-0 w-full md:w-auto justify-between md:justify-end">
                                          {adv.subAdvancesCount > 0 && <span className="text-xs bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400 px-2 py-1 rounded-md font-bold">{adv.subAdvancesCount} عهد فرعية</span>}
                                          <div className="text-end"><p className="text-[10px] text-slate-400 uppercase font-bold">قيمة العهدة</p><p className="font-bold text-slate-800 dark:text-white">{adv.amount.toLocaleString()} <span className="text-[10px] text-slate-400">ج.م</span></p></div>
                                          <div className="text-end"><p className="text-[10px] text-slate-400 uppercase font-bold">المتبقي</p><p className={`font-bold ${adv.remainingAmount < 500 ? 'text-red-500' : 'text-emerald-600'}`}>{adv.remainingAmount.toLocaleString()}</p></div>
                                          <div className="text-slate-300">{expandedAdvanceId === adv.id ? <ArrowDown size={20}/> : <ChevronRight size={20} className="rtl:rotate-180"/>}</div>
                                      </div>
                                  </div>
                                  {/* Expand for basic summary of closed/expenses */}
                                  {expandedAdvanceId === adv.id && (
                                      <div className="bg-slate-50 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-700 p-4 animate-slide-up text-sm">
                                          {adv.status === AdvanceStatus.CLOSED ? (
                                              <div className="grid grid-cols-3 gap-4">
                                                  <div><span className="text-slate-400">العجز:</span> <span className="font-bold text-red-500">{adv.deficit.toLocaleString()}</span></div>
                                                  <div><span className="text-slate-400">المورد:</span> <span className="font-bold text-green-500">{adv.returned.toLocaleString()}</span></div>
                                              </div>
                                          ) : <p className="text-slate-500">العهدة سارية. تفاصيل المصروفات الفرعية متاحة في تقارير المهندس.</p>}
                                      </div>
                                  )}
                              </div>
                          ))
                      )}
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
