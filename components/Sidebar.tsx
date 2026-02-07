
import React from 'react';
import { LayoutDashboard, FileText, Settings, LogOut, Wallet, X, Briefcase, Users, Scale, Moon, Sun, ChevronLeft, Archive, Zap } from 'lucide-react';
import { UserRole } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useData } from '../contexts/DataContext';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isMobileOpen: boolean;
  closeMobileMenu: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, isMobileOpen, closeMobileMenu }) => {
  const { t, dir } = useLanguage();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { getStableAvatar } = useData();

  if (!user) return null;

  const menuItems = [
    { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard },
    { id: 'projects', label: t('projects'), icon: Zap }, // Changed icon to Zap for Energy
    { id: 'team', label: t('team'), icon: Users },
    { id: 'advances', label: t('advances'), icon: Wallet },
    { id: 'settlements', label: t('settlements'), icon: Scale }, 
    { id: 'reports', label: t('reports'), icon: FileText },
    { id: 'archive', label: t('archive'), icon: Archive },
  ];

  const translateClass = dir === 'rtl' 
    ? (isMobileOpen ? 'translate-x-0' : 'translate-x-full') 
    : (isMobileOpen ? 'translate-x-0' : '-translate-x-full');

  return (
    <>
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-zinc-900/60 z-40 md:hidden backdrop-blur-sm transition-opacity duration-300"
          onClick={closeMobileMenu}
        />
      )}

      <aside 
        className={`
          fixed inset-y-4 z-50 w-72 
          bg-white/95 dark:bg-zinc-900/95 backdrop-blur-2xl
          border border-zinc-100 dark:border-zinc-800
          shadow-2xl shadow-emerald-900/5 dark:shadow-black/50
          rounded-2xl transition-transform duration-500 cubic-bezier(0.34, 1.56, 0.64, 1)
          flex flex-col
          ${translateClass}
          md:translate-x-0 
          ${dir === 'rtl' ? 'right-4 md:right-6' : 'left-4 md:left-6'}
        `}
      >
        {/* Header - Aptec Rebrand */}
        <div className="p-6 pb-4 flex justify-between items-center">
          <div className="flex items-center gap-3 group">
            <div className="relative">
                <div className="absolute inset-0 bg-emerald-400 blur-xl opacity-30 group-hover:opacity-50 transition-opacity rounded-full"></div>
                {/* Updated Logo Placeholder for Green Energy */}
                <img src="https://cdn-icons-png.flaticon.com/512/3135/3135715.png" alt="Aptec" className="w-10 h-10 object-contain relative z-10 drop-shadow-sm transition-transform group-hover:rotate-12 duration-500" />
            </div>
            <div>
                <h1 className="text-2xl font-black text-zinc-800 dark:text-white tracking-tighter leading-none">Aptec</h1>
                <p className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mt-0.5">Renewable Energy</p>
            </div>
          </div>
          <button onClick={closeMobileMenu} className="md:hidden p-2 text-zinc-400 hover:text-red-500 transition-colors bg-zinc-50 dark:bg-zinc-800 rounded-full">
            <X size={18} />
          </button>
        </div>

        {/* User Profile Snippet */}
        <div className="mx-4 mt-4 mb-6 p-1 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-zinc-800 dark:to-zinc-800/50 border border-emerald-100 dark:border-zinc-700">
          <div className="bg-white/60 dark:bg-zinc-900/60 backdrop-blur-sm p-3 rounded-xl flex items-center gap-3">
            <div className="relative">
               <img src={user.avatarUrl || getStableAvatar(user.name)} alt={user.name} className="w-10 h-10 rounded-full object-cover border-2 border-white dark:border-zinc-600 shadow-sm" />
               <div className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-white dark:border-zinc-900 rounded-full animate-pulse"></div>
            </div>
            <div className="overflow-hidden">
              <p className="font-bold text-sm text-zinc-800 dark:text-white truncate">{user.name}</p>
              <p className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 truncate uppercase tracking-wider">
                {user.role === UserRole.ADMIN ? t('roleAdmin') : (user.role === UserRole.ENGINEER ? t('roleEngineer') : t('roleTechnician'))}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto py-2 custom-scrollbar">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => { setActiveTab(item.id); closeMobileMenu(); }}
              className={`
                relative w-full flex items-center gap-3.5 px-4 py-3.5 rounded-xl font-medium transition-all duration-300 group overflow-hidden
                ${activeTab === item.id 
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-500/25 translate-x-1' 
                  : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-emerald-700 dark:hover:text-emerald-400 hover:translate-x-1'}
              `}
            >
              <item.icon size={20} className={`${activeTab === item.id ? 'text-white' : 'text-zinc-400 dark:text-zinc-500 group-hover:text-emerald-500'} transition-colors relative z-10`} />
              <span className="flex-1 text-start relative z-10">{item.label}</span>
              {activeTab === item.id && (
                  <div className="absolute right-0 top-0 bottom-0 w-1 bg-white/20"></div>
              )}
            </button>
          ))}
        </nav>

        {/* Footer Actions */}
        <div className="p-4 mx-4 mb-4 mt-2 bg-zinc-50/80 dark:bg-zinc-900/80 rounded-2xl border border-zinc-100 dark:border-zinc-800 backdrop-blur-md space-y-2">
            <button
                onClick={toggleTheme}
                className="w-full flex items-center justify-between px-3 py-2.5 text-xs font-bold text-zinc-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-800 rounded-lg transition-all shadow-sm group"
            >
                <div className="flex items-center gap-2">
                    {theme === 'dark' ? <Moon size={16} className="text-indigo-400" /> : <Sun size={16} className="text-amber-500 group-hover:rotate-45 transition-transform duration-500" />}
                    <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
                </div>
                <div className={`w-8 h-4 rounded-full relative transition-colors ${theme === 'dark' ? 'bg-zinc-700' : 'bg-zinc-300'}`}>
                    <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all shadow-sm ${theme === 'dark' ? 'left-4' : 'left-0.5'}`}></div>
                </div>
            </button>
            
            <div className="grid grid-cols-2 gap-2">
                <button
                    onClick={() => { setActiveTab('settings'); closeMobileMenu(); }}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'settings' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-white dark:bg-zinc-800 text-zinc-500 hover:text-emerald-600 shadow-sm'}`}
                >
                    <Settings size={16} />
                    <span>{t('settings')}</span>
                </button>
                <button 
                    onClick={logout}
                    className="flex items-center justify-center gap-2 px-3 py-2.5 bg-white dark:bg-zinc-800 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 rounded-lg text-xs font-bold transition-all shadow-sm"
                >
                    <LogOut size={16} />
                    <span>{t('logout')}</span>
                </button>
            </div>
        </div>
      </aside>
    </>
  );
};
