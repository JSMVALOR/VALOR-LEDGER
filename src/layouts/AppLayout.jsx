import { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Home, Users, Settings, ChevronLeft, ChevronRight, LogOut, Compass, Bot, Radio, } from 'lucide-react';
import ValorLogo from '../components/shared/ValorLogo';
import { useStore } from '../lib/store';
export default function AppLayout() {
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const { currentUser, logout, leads, isCloudSynced, isLoadingCloud } = useStore();
    const location = useLocation();
    const isSuperadmin = currentUser?.role === 'superadmin';
    const currentFull = `${location.pathname}${location.search}`;
    const getPageTitle = () => {
        if (location.pathname === '/')
            return 'Today';
        if (location.pathname === '/leads')
            return 'Pipeline';
        if (location.pathname === '/radar')
            return 'SMB Radar';
        if (location.pathname === '/outreach')
            return 'Auto-Outreach';
        if (location.pathname === '/comms')
            return 'Comms';
        if (location.pathname === '/settings') {
            return isSuperadmin ? 'Admin & Team' : 'My Account';
        }
        return location.pathname.substring(1).replace('-', ' ');
    };
    const NavItem = ({ to, icon: Icon, label, badge, }) => {
        const isActive = to.includes('?')
            ? currentFull === to
            : location.pathname === to && !location.search;
        return (<Link to={to} title={isSidebarCollapsed ? label : undefined} className={`group flex items-center justify-between px-3 py-2.5 rounded-2xl text-xs font-ui font-semibold transition-all ${isActive
                ? 'bg-[#1D1611] text-white shadow-sm'
                : 'text-[#5C4E40] hover:text-[#1D1611] hover:bg-white/55'}`}>
        <div className="flex items-center gap-3 min-w-0">
          <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-[#FF2E23]' : 'text-[#5C4E40] group-hover:text-[#1D1611]'}`}/>
          {!isSidebarCollapsed && <span className="truncate">{label}</span>}
        </div>

        {!isSidebarCollapsed && badge !== undefined && (<span className={`px-2 py-0.5 rounded-full text-[10px] font-bold font-numeric transition-colors ${isActive
                    ? 'bg-white/15 text-white'
                    : 'bg-white/70 border border-white/80 text-[#5C4E40]'}`}>
            {badge}
          </span>)}
      </Link>);
    };
    const userName = currentUser?.name || currentUser?.username || 'Team';
    const userInitials = userName.substring(0, 2).toUpperCase();
    return (<div className="flex h-screen text-[#1D1611] overflow-hidden font-sans relative md:p-3.5 md:gap-3.5" style={{
            background: 'linear-gradient(160deg, #F7F1E5 0%, #EFE5D3 52%, #E8DAC3 100%)',
        }}>
      {/* Subtle Dot-Grid Texture */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="absolute inset-0 opacity-[0.35]" style={{
            backgroundImage: 'radial-gradient(rgba(29, 22, 17, 0.065) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
        }}/>
      </div>

      {/* Floating Glass Sidebar (Desktop) */}
      <aside className={`hidden md:flex flex-col transition-all duration-300 glass-panel rounded-3xl p-3.5 relative z-20 shrink-0 ${isSidebarCollapsed ? 'w-[74px]' : 'w-60'}`}>
        {/* Brand Row */}
        <div className={`mb-5 flex items-center h-10 ${isSidebarCollapsed ? 'justify-center' : 'justify-between px-1.5'}`}>
          {!isSidebarCollapsed ? (<ValorLogo className="scale-90 origin-left transition-all"/>) : (<button onClick={() => setIsSidebarCollapsed(false)} title="Expand sidebar" className="w-9 h-9 rounded-2xl glass-subtle flex items-center justify-center text-[#FF2E23] font-editorial italic font-bold text-xl">
              V.
            </button>)}

          {!isSidebarCollapsed && (<button onClick={() => setIsSidebarCollapsed(true)} title="Collapse sidebar" className="w-7 h-7 flex items-center justify-center text-[#5C4E40] hover:text-[#1D1611] hover:bg-white/60 rounded-xl transition-all">
              <ChevronLeft className="w-4 h-4"/>
            </button>)}
        </div>

        {isSidebarCollapsed && (<button onClick={() => setIsSidebarCollapsed(false)} title="Expand sidebar" className="w-full flex items-center justify-center mb-4 py-1.5 rounded-xl text-[#5C4E40] hover:text-[#1D1611] hover:bg-white/50 transition-all">
            <ChevronRight className="w-4 h-4"/>
          </button>)}

        {/* Primary Navigation */}
        <nav className="flex-1 flex flex-col gap-1 overflow-y-auto no-scrollbar">
          <NavItem to="/" icon={Home} label="Today"/>
          <NavItem to="/leads" icon={Users} label="Pipeline" badge={leads.length}/>
          <NavItem to="/radar" icon={Compass} label="SMB Radar"/>
          <NavItem to="/outreach" icon={Bot} label="Auto-Outreach"/>
        </nav>

        {/* Footer Navigation */}
        <div className="pt-3 border-t border-[rgba(29,22,17,0.08)] mt-auto space-y-1">
          {isSuperadmin && <NavItem to="/comms" icon={Radio} label="Comms"/>}
          <NavItem to="/settings" icon={Settings} label={isSuperadmin ? 'Admin & Team' : 'My Account'}/>
        </div>
      </aside>

      {/* Main Column */}
      <main className="flex-1 flex flex-col overflow-hidden bg-transparent relative z-10 md:gap-3.5">
        {/* Mobile Floating Header (< 768px) */}
        <header className="md:hidden mx-3 mt-3 h-12 rounded-2xl glass-panel flex items-center justify-between px-4 z-10 shrink-0">
          <ValorLogo className="scale-75 origin-left"/>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full glass-subtle text-[11px] text-[#5C4E40] font-ui font-medium">
              <span className={`w-1.5 h-1.5 rounded-full ${isCloudSynced ? 'bg-emerald-500' : 'bg-[#FF2E23] animate-pulse'}`}/>
              {isCloudSynced ? 'Live' : 'Sync'}
            </span>
            <Link to="/settings" className="w-7 h-7 rounded-full bg-[#1D1611] text-white flex items-center justify-center font-bold text-[11px] font-ui">
              {userInitials.substring(0, 1)}
            </Link>
          </div>
        </header>

        {/* Desktop Floating Master Header */}
        <header className="hidden md:flex h-14 rounded-2xl glass-panel items-center justify-between px-5 z-10 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-1 h-4 rounded-full bg-[#FF2E23]"/>
            <span className="text-sm font-ui font-semibold text-[#1D1611] tracking-tight">
              {getPageTitle()}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Cloud Sync Pill */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full glass-subtle text-[11px] text-[#5C4E40] font-ui font-medium">
              <span className={`w-1.5 h-1.5 rounded-full ${isCloudSynced ? 'bg-emerald-500' : 'bg-[#FF2E23] animate-pulse'}`}/>
              <span>
                {isCloudSynced ? 'Live' : isLoadingCloud ? 'Syncing' : 'Cached'}
              </span>
            </div>

            {/* User Pill */}
            <div className="flex items-center gap-2 pl-1.5 pr-1 py-1 rounded-full glass-subtle">
              <div className="w-7 h-7 rounded-full bg-[#1D1611] text-white flex items-center justify-center font-bold text-[11px] font-ui">
                {userInitials}
              </div>
              <div className="flex flex-col pr-1 leading-tight">
                <span className="text-xs font-ui font-semibold text-[#1D1611]">{userName}</span>
                <span className="text-[9px] font-badge uppercase tracking-[0.12em] text-[#5C4E40]">
                  {currentUser?.role || 'user'}
                </span>
              </div>
              <button onClick={logout} title="Sign Out" className="w-7 h-7 rounded-full flex items-center justify-center text-[#5C4E40] hover:text-[#FF2E23] hover:bg-white/70 transition-colors">
                <LogOut className="w-3.5 h-3.5"/>
              </button>
            </div>
          </div>
        </header>

        {/* Page Content Scroll Area */}
        <div className="flex-1 overflow-y-auto px-3 pt-3 pb-24 md:px-0 md:pt-0 md:pb-2 no-scrollbar">
          <Outlet />
        </div>
      </main>

      {/* Mobile Floating Glass Dock (< 768px) */}
      <nav className="md:hidden fixed bottom-3 left-3 right-3 glass-panel rounded-2xl flex justify-around items-center px-2 py-2 z-40">
        {[
            { to: '/', icon: Home, label: 'Today' },
            { to: '/leads', icon: Users, label: 'Pipeline' },
            { to: '/radar', icon: Compass, label: 'Radar' },
            { to: '/outreach', icon: Bot, label: 'Outreach' },
            { to: '/settings', icon: Settings, label: 'Settings' },
        ].map(item => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (<Link key={item.to} to={item.to} className={`flex flex-col items-center gap-0.5 py-1 px-2.5 rounded-xl transition-colors font-ui ${active ? 'text-[#FF2E23] font-semibold' : 'text-[#5C4E40]'}`}>
              <Icon className="w-4 h-4"/>
              <span className="text-[10px]">{item.label}</span>
            </Link>);
        })}
      </nav>
    </div>);
}
