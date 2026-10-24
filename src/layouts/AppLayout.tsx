import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { 
  Home, 
  Users, 
  Briefcase, 
  Calendar, 
  CheckSquare, 
  Settings, 
  Phone, 
  ChevronLeft, 
  ChevronRight, 
  LogOut,
  Compass
} from 'lucide-react';

import ValorLogo from '../components/shared/ValorLogo';
import { useStore } from '../lib/store';

export default function AppLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const { currentUser, logout, leads, tasks, isCloudSynced, isLoadingCloud } = useStore();
  const location = useLocation();

  const isSuperadmin = currentUser?.role === 'superadmin';

  const NavItem = ({ to, icon: Icon, label, badge, badgeColor }: { to: string; icon: any; label: string; badge?: number | string; badgeColor?: string }) => {
    const isActive = location.pathname === to;
    return (
      <Link
        to={to}
        className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
          isActive 
            ? 'bg-[#FF2E23] text-white shadow-md shadow-[#FF2E23]/25' 
            : 'text-[#5C4E40] hover:text-[#1D1611] hover:bg-slate-100/80'
        }`}
        title={isSidebarCollapsed ? label : undefined}
      >
        <div className="flex items-center gap-3">
          <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#5C4E40]'}`} />
          {!isSidebarCollapsed && <span>{label}</span>}
        </div>
        {!isSidebarCollapsed && badge !== undefined && (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            isActive 
              ? 'bg-white/20 text-white' 
              : badgeColor || 'bg-slate-100 border border-slate-200 text-slate-600'
          }`}>
            {badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="flex h-screen bg-[#F7F1E5] text-[#1D1611] overflow-hidden font-sans relative">
      {/* Left Sidebar (Desktop) */}
      <aside className={`hidden md:flex flex-col transition-all duration-300 border-r border-[rgba(29,22,17,0.12)] bg-white p-4 relative z-20 ${isSidebarCollapsed ? 'w-[76px]' : 'w-64'}`}>
        <div className={`mb-6 flex items-center h-10 ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-1'}`}>
          {!isSidebarCollapsed ? (
            <ValorLogo className="scale-95 origin-left transition-all" />
          ) : (
            <span className="text-[#FF2E23] font-editorial italic font-bold text-2xl">V.</span>
          )}
          <button 
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className={`w-7 h-7 flex items-center justify-center text-[#5C4E40] hover:text-[#1D1611] hover:bg-[#FAF6ED] rounded-lg transition-all ${isSidebarCollapsed ? 'hidden' : 'flex'}`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
        
        {isSidebarCollapsed && (
          <button 
            onClick={() => setIsSidebarCollapsed(false)}
            className="w-full flex items-center justify-center mb-6 text-[#5C4E40] hover:text-[#1D1611] transition-all"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
        
        {/* Navigation Categories */}
        <nav className="flex-1 flex flex-col gap-1 overflow-y-auto no-scrollbar pr-0.5">
          <NavItem to="/" icon={Home} label="Today" />
          <NavItem to="/leads" icon={Users} label="Pipeline" badge={leads.length} />
          <NavItem to="/radar" icon={Compass} label="SMB Radar" />
        </nav>

        {/* Sidebar Footer */}
        <div className="pt-3 border-t border-[rgba(29,22,17,0.08)] mt-auto">
          <NavItem to="/settings" icon={Settings} label={isSuperadmin ? "Admin & Team" : "My Account"} />
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col overflow-hidden bg-[#F7F1E5]/40 relative">
        {/* Mobile Topbar (< 768px) */}
        <header className="h-12 border-b border-[rgba(29,22,17,0.12)] bg-white/95 backdrop-blur-md flex items-center justify-between px-4 z-10 md:hidden">
          <div className="flex items-center gap-2">
            <ValorLogo className="scale-75 origin-left" />
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-[11px] text-[#5C4E40] font-ui font-medium">
              <span className={`w-1.5 h-1.5 rounded-full ${isCloudSynced ? 'bg-emerald-500' : 'bg-[#FF2E23] animate-pulse'}`}></span>
              <span>{isCloudSynced ? 'Live' : 'Syncing'}</span>
            </div>
            <Link to="/settings" className="w-7 h-7 rounded-full bg-[#1D1611] text-white flex items-center justify-center font-bold text-xs font-ui">
              {((currentUser?.name || currentUser?.username || 'V').substring(0, 1)).toUpperCase()}
            </Link>
          </div>
        </header>

        {/* Desktop Topbar */}
        <header className="h-14 border-b border-[rgba(29,22,17,0.12)] bg-white/95 backdrop-blur-md flex items-center justify-between px-6 z-10 hidden md:flex">
          <div className="text-xs text-[#5C4E40] flex items-center gap-2 font-medium font-ui">
            <span className="font-badge uppercase tracking-[0.15em] font-bold text-[#1D1611]">VALOR</span>
            <span className="text-[#5C4E40]/30">/</span>
            <span className="capitalize text-[#1D1611] font-semibold">
              {location.pathname === '/' ? 'Today' : location.pathname === '/radar' ? 'SMB Radar' : location.pathname.substring(1).replace('-', ' ')}
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Supabase Cloud Live Status */}
            <div className="flex items-center gap-2 text-xs text-[#5C4E40] font-ui font-medium">
              <span className={`w-2 h-2 rounded-full ${isCloudSynced ? 'bg-emerald-500' : 'bg-[#FF2E23] animate-pulse'}`}></span>
              <span>{isCloudSynced ? 'Supabase Live' : isLoadingCloud ? 'Syncing...' : 'Cached'}</span>
            </div>

            <div className="h-4 w-px bg-[rgba(29,22,17,0.14)]" />

            <div className="flex items-center gap-2.5">
              <div className="flex flex-col items-end">
                <span className="text-xs font-bold text-[#1D1611] font-ui leading-none">
                  {currentUser?.name || currentUser?.username || 'Team User'}
                </span>
                <span className="text-[9px] font-bold text-[#5C4E40] uppercase font-badge tracking-[0.15em] mt-0.5">
                  {currentUser?.role || 'user'}
                </span>
              </div>

              <div className="w-8 h-8 rounded-full bg-[#1D1611] text-white flex items-center justify-center font-bold text-xs font-ui shadow-2xs">
                {((currentUser?.name || currentUser?.username || 'V').substring(0, 2)).toUpperCase()}
              </div>

              <button
                onClick={logout}
                title="Sign Out"
                className="p-1.5 rounded-lg text-[#5C4E40] hover:text-[#FF2E23] hover:bg-[#FAF6ED] transition-colors ml-0.5"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 md:pb-6">
          <Outlet />
        </div>
      </main>

      {/* Sleek Mobile Bottom Navigation Bar (< 768px) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-[rgba(29,22,17,0.12)] flex justify-around items-center px-4 py-2 z-40 pb-safe shadow-lg shadow-[#1D1611]/10">
        <Link 
          to="/" 
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition-colors font-ui ${
            location.pathname === '/' ? 'text-[#FF2E23] font-bold' : 'text-[#5C4E40]'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px]">Today</span>
        </Link>

        <Link 
          to="/leads" 
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition-colors font-ui ${
            location.pathname === '/leads' ? 'text-[#FF2E23] font-bold' : 'text-[#5C4E40]'
          }`}
        >
          <Users className="w-5 h-5" />
          <span className="text-[10px]">Pipeline</span>
        </Link>

        <Link 
          to="/radar" 
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition-colors font-ui ${
            location.pathname === '/radar' ? 'text-[#FF2E23] font-bold' : 'text-[#5C4E40]'
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px]">Radar</span>
        </Link>

        <Link 
          to="/settings" 
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition-colors font-ui ${
            location.pathname === '/settings' ? 'text-[#FF2E23] font-bold' : 'text-[#5C4E40]'
          }`}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[10px]">Settings</span>
        </Link>
      </nav>
    </div>
  );
}
