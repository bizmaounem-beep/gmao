import React, { useState } from 'react';
import { translations, Language } from '../utils/translations';
import { User, SystemNotification, UserRole } from '../types';
import { 
  Menu, X, Bell, LogOut, Cpu, HardHat, Hammer, Warehouse, 
  LayoutDashboard, FolderTree, FileSpreadsheet, CalendarDays, 
  Settings, ZapOff, CheckCircle2, Languages, RefreshCcw
} from 'lucide-react';

interface NavBarProps {
  user: User;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  lang: Language;
  setLang: (lang: Language) => void;
  onLogout: () => void;
  notifications: SystemNotification[];
  onMarkNotificationsRead: () => void;
  lowStockCount: number;
  machinesDownCount: number;
  triggerSync: () => void;
  syncing: boolean;
}

export default function NavBar({
  user,
  activeTab,
  setActiveTab,
  lang,
  setLang,
  onLogout,
  notifications,
  onMarkNotificationsRead,
  lowStockCount,
  machinesDownCount,
  triggerSync,
  syncing
}: NavBarProps) {
  const t = translations[lang];
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const getRoleIcon = (role: UserRole) => {
    switch (role) {
      case 'ADMINISTRATOR': return <Cpu className="w-5 h-5 text-rose-400" />;
      case 'MAINTENANCE_MANAGER': return <HardHat className="w-5 h-5 text-sky-400" />;
      case 'MAINTENANCE_SUPERVISOR': return <CheckCircle2 className="w-5 h-5 text-violet-400" />;
      case 'MAINTENANCE_TECHNICIAN': return <Hammer className="w-5 h-5 text-emerald-400" />;
      case 'STORE_MANAGER': return <Warehouse className="w-5 h-5 text-amber-400" />;
    }
  };

  const getRoleLabel = (role: UserRole) => {
    switch (role) {
      case 'ADMINISTRATOR': return 'Admin';
      case 'MAINTENANCE_MANAGER': return 'Manager';
      case 'MAINTENANCE_SUPERVISOR': return 'Supervisor';
      case 'MAINTENANCE_TECHNICIAN': return 'Technician';
      case 'STORE_MANAGER': return 'Store';
    }
  };

  // Statefully filter sidebar tabs depending on RBAC permissions
  const menuItems = [
    { id: 'dashboard', label: t.dashboard, icon: <LayoutDashboard className="w-5 h-5" />, show: user.role !== 'STORE_MANAGER' },
    { id: 'assets', label: t.assets, icon: <FolderTree className="w-5 h-5" />, show: true },
    { id: 'workOrders', label: t.workOrders, icon: <FileSpreadsheet className="w-5 h-5" />, show: user.permissions.workOrders !== 'NONE' },
    { id: 'preventive', label: t.preventive, icon: <CalendarDays className="w-5 h-5" />, show: user.permissions.preventive !== 'NONE' },
    { id: 'breakdowns', label: t.breakdowns, icon: <ZapOff className="w-5 h-5" />, show: user.permissions.failures !== 'NONE' },
    { id: 'inventory', label: t.inventory, icon: <Warehouse className="w-5 h-5" />, show: user.permissions.inventory !== 'NONE' },
    { id: 'admin', label: t.admin, icon: <Settings className="w-5 h-5" />, show: user.permissions.admin }
  ];

  const unreadNotifs = notifications.filter(n => n.status === 'UNREAD');

  return (
    <>
      {/* TOP HEADER BAR */}
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-800 bg-slate-900 px-4 md:px-6 shadow-md" id="header">
        
        {/* Toggle Mobile Menu */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
            id="mobile-menu-toggle"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Core Steel Brand Logo */}
          <div className="flex items-center gap-2">
            <Cpu className="w-6 h-6 text-blue-500 shrink-0" />
            <span className="font-bold tracking-tight text-white font-mono text-sm sm:text-base">
              GMAO CMMS <span className="text-blue-500 text-xs hidden sm:inline ml-1 font-normal">v2.1 [LAN-Only]</span>
            </span>
          </div>

          {/* Local network live connection badge */}
          <div className="hidden lg:flex items-center gap-1.5 px-2 py-0.5 bg-emerald-950/80 border border-emerald-800 text-emerald-400 text-[10px] uppercase font-mono rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Local DB Server Connected</span>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-2 sm:gap-4">
          
          {/* Synchronize Data button */}
          <button
            onClick={triggerSync}
            title="Poll local db server synchronizations"
            className={`p-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white transition-all flex items-center justify-center`}
          >
            <RefreshCcw className={`w-4 h-4 ${syncing ? 'animate-spin text-blue-400' : ''}`} />
          </button>

          {/* Quick stock warning indicator */}
          {lowStockCount > 0 && user.role !== 'MAINTENANCE_TECHNICIAN' && (
            <div className="hidden sm:flex items-center gap-1 bg-amber-950 border border-amber-800 px-2 py-1 text-amber-200 text-xs rounded-lg font-mono">
              <span className="font-bold">{lowStockCount}</span>
              <span className="opacity-90">Stock Alert(s)</span>
            </div>
          )}

          {/* Machine breakdown alert */}
          {machinesDownCount > 0 && (
            <div className="bg-rose-950/80 border border-rose-800/80 text-rose-200 px-2 py-1 text-xs rounded-lg font-mono flex items-center gap-1 animate-pulse">
              <span className="w-1.5 h-1.5 bg-rose-500 rounded-full"></span>
              <span><strong className="font-semibold">{machinesDownCount}</strong> down</span>
            </div>
          )}

          {/* Language Switch Dock */}
          <div className="relative group flex items-center gap-1">
            <Languages className="w-4 h-4 text-slate-400" />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="bg-slate-950 border border-slate-800 text-slate-300 rounded p-1 text-xs focus:outline-none focus:border-blue-500 font-mono transition-colors"
            >
              <option value="en">EN</option>
              <option value="fr">FR</option>
              <option value="ar">AR</option>
            </select>
          </div>

          {/* NOTIFICATION DOCK BELL */}
          <div className="relative">
            <button
              onClick={() => {
                setNotifOpen(!notifOpen);
                if (!notifOpen && unreadNotifs.length > 0) {
                  onMarkNotificationsRead();
                }
              }}
              className="relative rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-all focus:outline-none"
              id="notifications-bell"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifs.length > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-slate-900" />
              )}
            </button>

            {/* Notification Dropdown Drawer */}
            {notifOpen && (
              <div 
                className={`absolute ${lang === 'ar' ? 'left-0' : 'right-0'} mt-2 w-80 max-h-96 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900 p-4 shadow-2xl z-50`}
                id="notifications-drawer"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300 font-mono">Alarms & Messages</h4>
                  <button 
                    onClick={() => setNotifOpen(false)}
                    className="text-slate-500 hover:text-white text-xs"
                  >
                    Close
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-6">All industrial equipment operating normal.</p>
                ) : (
                  <div className="space-y-2.5">
                    {notifications.slice(0, 8).map((n) => (
                      <div 
                        key={n.id} 
                        className={`p-2.5 rounded-lg border text-xs leading-relaxed transition-all ${
                          n.status === 'UNREAD' ? 'bg-slate-950/80 border-blue-900/50' : 'bg-slate-900/40 border-slate-800/80'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-1 mb-1">
                          <span className={`font-semibold font-mono uppercase text-[9px] px-1 py-0.5 rounded ${
                            n.type === 'BREAKDOWN' ? 'bg-rose-950 text-rose-300 border border-rose-800/20' :
                            n.type === 'LOW_STOCK' ? 'bg-amber-950 text-amber-300 border border-amber-800/20' :
                            'bg-blue-950 text-blue-300 border border-blue-800/20'
                          }`}>
                            {n.type}
                          </span>
                          <span className="text-[9px] text-slate-500 font-mono">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <div className="font-medium text-slate-200 mb-0.5">{n.title}</div>
                        <div className="text-slate-400 text-[11px]">{n.description}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="h-6 w-px bg-slate-800 hidden sm:block" />

          {/* ACTIVE ACCOUNT STATE */}
          <div className="hidden sm:flex items-center gap-3 px-1 py-0.5 bg-slate-950/40 rounded-xl border border-slate-800/60 pr-3">
            <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 shadow-sm border border-slate-700">
              {getRoleIcon(user.role)}
            </div>
            <div className="text-left">
              <div className="text-xs font-semibold text-slate-200 tracking-tight font-mono truncate max-w-28">{user.name}</div>
              <div className="text-[10px] text-slate-400 font-mono tracking-wider">{getRoleLabel(user.role)}</div>
            </div>
          </div>

          {/* SIGN OUT */}
          <button
            onClick={onLogout}
            title={t.logout}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-rose-400 transition-all focus:outline-none"
            id="logout-button"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* PERSISTENT SIDEBAR - DESKTOP VIEW */}
      <aside 
        className={`fixed top-16 ${lang === 'ar' ? 'right-0' : 'left-0'} bottom-0 z-20 hidden w-64 border-r ${
          lang === 'ar' ? 'border-l border-r-0' : 'border-r'
        } border-slate-800 bg-slate-900/90 py-6 md:flex md:flex-col justify-between`}
        id="desktop-sidebar"
      >
        <div className="space-y-6 px-4">
          <div className="px-3">
            <span className="text-xs uppercase tracking-wider font-mono text-slate-500 font-medium">Operations Modules</span>
          </div>

          <nav className="space-y-1">
            {menuItems
              .filter(m => m.show)
              .map((item) => (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                    activeTab === item.id
                      ? 'bg-blue-600 text-white shadow-md'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
          </nav>
        </div>

        {/* Local Network Signpost Info */}
        <div className="px-6 py-4 border-t border-slate-850">
          <div className="rounded-lg bg-slate-950 p-3 border border-slate-800">
            <div className="text-[10px] font-mono font-semibold text-slate-400 uppercase tracking-widest mb-1">Network Deployment</div>
            <div className="text-slate-300 text-xs font-mono truncate">WI-FI CLIENTS</div>
            <div className="text-[10px] text-slate-500 font-mono mt-2">Server uptime: 100% (No Cloud dep)</div>
          </div>
        </div>
      </aside>

      {/* MOBILE NAV DRAWER */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 top-16 z-40 bg-slate-950/80 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <div 
            className={`w-64 h-full bg-slate-900 border-r border-slate-800 py-6 px-4 flex flex-col justify-between transition-transform duration-200 transform`}
            onClick={(e) => e.stopPropagation()}
            id="mobile-navigation-pane"
          >
            <div className="space-y-4">
              <span className="text-xs uppercase tracking-wider font-mono text-slate-500 px-3">Operations Modules</span>
              <nav className="space-y-1">
                {menuItems
                  .filter(m => m.show)
                  .map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                        activeTab === item.id
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  ))}
              </nav>
            </div>

            <div className="bg-slate-950 p-3 rounded-lg border border-slate-855 text-slate-500 font-mono text-[10px] uppercase text-center mt-auto">
              LAN-ONLY CMMS SYSTEM
            </div>
          </div>
        </div>
      )}
    </>
  );
}
