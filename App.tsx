
import React, { useState, useEffect, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Advances } from './pages/Advances';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { Projects } from './pages/Projects';
import { Archive } from './pages/Archive'; 
import { Team } from './pages/Team';
import { Settlements } from './pages/Settlements';
import { Button } from './components/Button';
import { useLanguage } from './contexts/LanguageContext';
import { useAuth } from './contexts/AuthContext';
import { useData } from './contexts/DataContext';
import { useNotification } from './contexts/NotificationContext';
import { useTheme } from './contexts/ThemeContext';
import { Menu, Eye, EyeOff, Moon, Sun, Lock, Mail, ArrowRight, Bell, Check, Trash2, Zap, Leaf } from 'lucide-react';
import { AppNotification } from './types';

const LoginPage: React.FC = () => {
  const { t, language, setLanguage } = useLanguage();
  const { login } = useAuth();
  const { showNotification } = useNotification();
  const { theme, toggleTheme } = useTheme();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsLoading(true);
      const success = await login(email, password);
      if(!success) {
          showNotification(t('msgLoginFailed'), 'error');
          setIsLoading(false);
      }
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden flex items-center justify-center bg-zinc-900 transition-colors duration-500" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      
      {/* Background Visuals - Green Energy Theme */}
      <div className="absolute inset-0 z-0">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-emerald-950 via-zinc-950 to-black"></div>
          {/* Solar/Sun Glow */}
          <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-emerald-600/20 rounded-full blur-[120px] animate-pulse"></div>
          {/* Nature/Wind Glow */}
          <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-teal-600/10 rounded-full blur-[120px] animate-float"></div>
          {/* Solar Panel Grid Pattern */}
          <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'linear-gradient(rgba(16, 185, 129, 0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(16, 185, 129, 0.3) 1px, transparent 1px)', backgroundSize: '50px 50px' }}></div>
      </div>

      <div className="container mx-auto px-4 relative z-10 flex flex-col lg:flex-row h-full items-center justify-center lg:justify-between min-h-screen gap-10 lg:gap-0">
          {/* Left Side: Branding */}
          <div className="w-full lg:w-1/2 text-center lg:text-start lg:pl-20 mt-10 lg:mt-0">
              <div className="w-24 h-24 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl flex items-center justify-center mx-auto lg:mx-0 mb-8 lg:mb-10 animate-scale-in group">
                  <img src="https://cdn-icons-png.flaticon.com/512/3135/3135715.png" alt="Aptec Logo" className="w-16 h-16 object-contain drop-shadow-lg group-hover:scale-110 transition-transform duration-500" />
              </div>
              <h1 className="text-5xl lg:text-7xl font-black text-white mb-6 tracking-tight drop-shadow-lg animate-slide-up">
                  Aptec <br/>
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300 font-bold text-4xl lg:text-6xl">Renewable Energy</span>
              </h1>
              <div className="flex flex-col gap-4 max-w-md mx-auto lg:mx-0 opacity-90 animate-slide-up" style={{ animationDelay: '0.1s' }}>
                  <p className="text-zinc-300 text-lg lg:text-xl leading-relaxed">
                     نظام متكامل لإدارة المحطات، العهد المالية، ومتابعة فرق التركيبات بكفاءة عالية.
                  </p>
                  <div className="flex gap-4 mt-2 justify-center lg:justify-start">
                      <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold bg-emerald-900/30 px-4 py-2 rounded-full border border-emerald-500/20"><Zap size={16}/> طاقة شمسية</div>
                      <div className="flex items-center gap-2 text-teal-400 text-sm font-bold bg-teal-900/30 px-4 py-2 rounded-full border border-teal-500/20"><Leaf size={16}/> استدامة</div>
                  </div>
              </div>
          </div>

          {/* Right Side: Login Card */}
          <div className="w-full lg:w-[480px] lg:mr-20 mb-10 lg:mb-0">
              <div className="bg-white/80 dark:bg-zinc-900/80 backdrop-blur-2xl p-8 rounded-[2.5rem] shadow-2xl border border-white/40 dark:border-zinc-700 animate-slide-up relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-emerald-500 to-teal-500"></div>

                  <div className="flex justify-between items-center mb-8">
                      <div>
                          <h2 className="text-3xl font-black text-zinc-800 dark:text-white">{t('welcome')}</h2>
                          <p className="text-emerald-600 dark:text-emerald-400 text-sm font-bold mt-1">بوابة الموظفين</p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={toggleTheme} className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-emerald-600 transition-colors">
                            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                        </button>
                        <button 
                            onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
                            className="w-10 h-10 flex items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-bold text-zinc-600 dark:text-zinc-300 hover:text-emerald-600 transition-colors"
                        >
                            {language === 'ar' ? 'EN' : 'ع'}
                        </button>
                      </div>
                  </div>

                  <form onSubmit={handleLogin} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">{t('userEmail')}</label>
                        <div className="relative group">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-emerald-500 transition-colors pointer-events-none z-10">
                                <Mail size={20} />
                            </div>
                            <input 
                                type="email" 
                                value={email} 
                                onChange={e => setEmail(e.target.value)} 
                                required 
                                className="w-full pl-12 pr-4 py-4 bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200 dark:border-zinc-700 rounded-2xl text-zinc-900 dark:text-white font-bold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all placeholder:text-zinc-400 text-sm shadow-sm" 
                                dir="ltr" 
                                placeholder="name@aptec-energy.com"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">{t('userPassword')}</label>
                        <div className="relative group">
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-emerald-500 transition-colors pointer-events-none z-10">
                                <Lock size={20} />
                            </div>
                            <input 
                                type={showPassword ? "text" : "password"} 
                                value={password} 
                                onChange={e => setPassword(e.target.value)} 
                                required 
                                className="w-full pl-12 pr-12 py-4 bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200 dark:border-zinc-700 rounded-2xl text-zinc-900 dark:text-white font-bold outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all placeholder:text-zinc-400 text-sm shadow-sm" 
                                dir="ltr" 
                                placeholder="••••••••"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors z-20"
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                        </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                        <label className="flex items-center gap-2.5 cursor-pointer group">
                            <div className="relative flex items-center">
                                <input type="checkbox" className="peer w-5 h-5 rounded-lg border-2 border-zinc-300 dark:border-zinc-600 checked:bg-emerald-500 checked:border-emerald-500 appearance-none transition-all cursor-pointer" />
                                <Check size={14} className="absolute left-0.5 text-white opacity-0 peer-checked:opacity-100 pointer-events-none" />
                            </div>
                            <span className="text-sm text-zinc-600 dark:text-zinc-400 font-bold group-hover:text-emerald-600 transition-colors">حفظ الدخول</span>
                        </label>
                        <a href="#" className="text-sm font-bold text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors">استعادة كلمة المرور؟</a>
                    </div>

                    <Button 
                        type="submit" 
                        className="w-full py-4 text-lg font-bold rounded-2xl shadow-xl shadow-emerald-500/20 hover:shadow-emerald-500/30 group relative overflow-hidden mt-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 border-0" 
                        variant="primary"
                        isLoading={isLoading}
                    >
                        <span className="relative z-10 flex items-center justify-center gap-2">
                            تسجيل الدخول <ArrowRight size={20} className={`transform transition-transform ${language === 'ar' ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'}`} />
                        </span>
                    </Button>
                  </form>
              </div>
          </div>
      </div>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const { t, dir } = useLanguage();
  const { user } = useAuth();
  const { notifications, unreadNotificationsCount, markNotificationAsRead, markAllNotificationsAsRead, setRedirect, redirectTarget, clearRedirectTarget } = useData();
  const notificationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
      if (user) {
          setActiveTab('dashboard');
      }
  }, [user?.id]); 

  // Watch for global redirect requests
  useEffect(() => {
      if (redirectTarget) {
          setActiveTab(redirectTarget.page);
      }
  }, [redirectTarget]);

  useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
          if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
              setIsNotificationsOpen(false);
          }
      };
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (notif: AppNotification) => {
      markNotificationAsRead(notif.id);
      setIsNotificationsOpen(false);
      
      if (notif.targetPage && notif.targetId) {
          let itemType: 'ADVANCE' | 'EXPENSE' = 'ADVANCE'; 
          if (notif.targetPage === 'dashboard') {
              itemType = 'EXPENSE';
          } else if (notif.targetPage === 'advances') {
              itemType = 'ADVANCE';
          }
          setRedirect(notif.targetPage, notif.targetId, itemType);
      }
  };

  if (!user) {
    return <LoginPage />;
  }

  const headerFlexClass = `flex items-center w-full justify-between relative`;

  return (
    <div className="min-h-screen bg-dot-pattern flex transition-colors duration-300" dir={dir}>
      <Sidebar 
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isMobileOpen={isMobileMenuOpen}
        closeMobileMenu={() => setIsMobileMenuOpen(false)}
      />
      
      <main className={`
        flex-1 p-4 md:p-8 transition-all duration-300 w-full overflow-x-hidden
        ${dir === 'rtl' ? 'md:mr-72' : 'md:ml-72'}
      `}>
        {/* HEADER */}
        <header className="mb-8 relative z-20">
          <div className={headerFlexClass}>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="p-2.5 bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 md:hidden hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors"
                >
                  <Menu size={24} />
                </button>
                <div>
                  <h1 className="text-xl md:text-3xl font-black text-zinc-800 dark:text-white transition-colors tracking-tight">
                    {activeTab === 'dashboard' && t('dashboard')}
                    {activeTab === 'projects' && t('projects')}
                    {activeTab === 'archive' && t('archive')} 
                    {activeTab === 'team' && t('team')}
                    {activeTab === 'advances' && t('advances')}
                    {activeTab === 'settlements' && t('settlements')}
                    {activeTab === 'reports' && t('reports')}
                    {activeTab === 'settings' && t('settings')}
                  </h1>
                </div>
              </div>

              <div 
                className="absolute left-0 top-1/2 -translate-y-1/2" 
                ref={notificationRef}
              >
                  <button 
                      onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                      className="p-3 bg-white dark:bg-zinc-800 rounded-xl shadow-sm border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-colors relative"
                  >
                      <Bell size={22} />
                      {unreadNotificationsCount > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold flex items-center justify-center rounded-full border-2 border-white dark:border-zinc-900 animate-pulse">
                              {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                          </span>
                      )}
                  </button>

                  {/* Notification Dropdown */}
                  {isNotificationsOpen && (
                      <div className={`
                          absolute top-16 left-0 w-80 md:w-96
                          bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-100 dark:border-zinc-800 overflow-hidden z-[60] animate-scale-in origin-top-left
                      `}>
                          <div className="p-5 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center bg-zinc-50/80 dark:bg-zinc-950/50 backdrop-blur-md">
                              <h3 className="font-bold text-zinc-800 dark:text-white text-lg">الإشعارات</h3>
                              {notifications.length > 0 && (
                                  <button onClick={markAllNotificationsAsRead} className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-1.5 rounded-full">
                                      <Check size={14} /> تحديد الكل كمقروء
                                  </button>
                              )}
                          </div>
                          <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
                              {notifications.length === 0 ? (
                                  <div className="py-12 text-center text-zinc-400 flex flex-col items-center">
                                      <div className="w-16 h-16 bg-zinc-100 dark:bg-zinc-800 rounded-full flex items-center justify-center mb-3">
                                        <Bell size={32} className="opacity-20" />
                                      </div>
                                      <p className="text-sm font-medium">لا توجد إشعارات جديدة</p>
                                  </div>
                              ) : (
                                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                                      {notifications.map(notif => (
                                          <div 
                                              key={notif.id} 
                                              className={`p-5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer relative ${!notif.isRead ? 'bg-emerald-50/40 dark:bg-emerald-900/10' : ''}`}
                                              onClick={() => handleNotificationClick(notif)}
                                          >
                                              {!notif.isRead && <div className="absolute top-5 right-5 w-2 h-2 bg-emerald-500 rounded-full shadow-sm shadow-emerald-500/50"></div>}
                                              <div className="flex gap-4">
                                                  <div className={`p-3 rounded-full h-fit shrink-0 ${notif.type === 'success' ? 'bg-green-100 text-green-600' : notif.type === 'error' ? 'bg-red-100 text-red-600' : notif.type === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'}`}>
                                                      {notif.type === 'success' ? <Check size={18}/> : <Bell size={18}/>}
                                                  </div>
                                                  <div>
                                                      <p className={`text-sm ${!notif.isRead ? 'font-black text-zinc-800 dark:text-white' : 'font-bold text-zinc-600 dark:text-zinc-300'}`}>
                                                          {notif.title}
                                                      </p>
                                                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed font-medium">
                                                          {notif.message}
                                                      </p>
                                                      <p className="text-[10px] text-zinc-400 mt-2 font-bold">
                                                          {new Date(notif.createdAt).toLocaleDateString()} • {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                      </p>
                                                  </div>
                                              </div>
                                          </div>
                                      ))}
                                  </div>
                              )}
                          </div>
                      </div>
                  )}
              </div>
          </div>
        </header>

        <div className="animate-fade-in">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'projects' && <Projects />}
          {activeTab === 'archive' && <Archive />} 
          {activeTab === 'team' && <Team />}
          {activeTab === 'advances' && <Advances />}
          {activeTab === 'settlements' && <Settlements />}
          {activeTab === 'reports' && <Reports />}
          {activeTab === 'settings' && <Settings />}
        </div>
      </main>
    </div>
  );
}
