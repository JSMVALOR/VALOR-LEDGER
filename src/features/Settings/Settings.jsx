import { useState, useMemo } from 'react';
import { ShieldCheck, Save, UserPlus, KeyRound, CheckCircle2, AlertCircle, Users, History, ShieldAlert, Search, Trash2, Eye, EyeOff, RefreshCw, Database, Radio, } from 'lucide-react';
import { useStore } from '../../lib/store';
import { CommsTab } from './CommsTab';
export function Settings() {
    const { currentUser, users, createUser, updateUser, deleteUser, updateCredentials, activities, isSuperadmin, leads, isCloudSynced, refreshData, } = useStore();
    const [activeTab, setActiveTab] = useState(isSuperadmin ? 'users' : 'security');
    // Change My Credentials State
    const [newPassword, setNewPassword] = useState('');
    const [newPin, setNewPin] = useState('');
    const [credSuccess, setCredSuccess] = useState('');
    const [credError, setCredError] = useState('');
    // Superadmin Create User State
    const [newUserUsername, setNewUserUsername] = useState('');
    const [newUserName, setNewUserName] = useState('');
    const [newUserPassword, setNewUserPassword] = useState('');
    const [newUserPin, setNewUserPin] = useState('');
    const [newUserRole, setNewUserRole] = useState('user');
    const [createSuccess, setCreateSuccess] = useState('');
    const [createError, setCreateError] = useState('');
    const [revealedPins, setRevealedPins] = useState({});
    const [auditSearch, setAuditSearch] = useState('');
    const [isResyncing, setIsResyncing] = useState(false);
    const togglePinReveal = (userId) => {
        setRevealedPins(prev => ({ ...prev, [userId]: !prev[userId] }));
    };
    const handleUpdateMyCredentials = (e) => {
        e.preventDefault();
        setCredSuccess('');
        setCredError('');
        if (!currentUser)
            return;
        if (newPassword.length < 4) {
            setCredError('Password must contain at least 4 characters');
            return;
        }
        if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
            setCredError('Security PIN must be exactly 4 numeric digits');
            return;
        }
        updateCredentials(currentUser.id, newPassword, newPin);
        setCredSuccess('Password & 4-digit PIN updated.');
        setNewPassword('');
        setNewPin('');
        setTimeout(() => setCredSuccess(''), 4000);
    };
    const handleSuperadminCreateUser = (e) => {
        e.preventDefault();
        setCreateSuccess('');
        setCreateError('');
        const cleanUsername = newUserUsername.trim().toLowerCase();
        if (!cleanUsername) {
            setCreateError('Username is required');
            return;
        }
        if (users.some(u => u.username.toLowerCase() === cleanUsername)) {
            setCreateError(`Username "@${cleanUsername}" is already in use`);
            return;
        }
        if (newUserPassword.length < 4) {
            setCreateError('Initial password must be at least 4 characters');
            return;
        }
        if (newUserPin.length !== 4 || !/^\d{4}$/.test(newUserPin)) {
            setCreateError('Security PIN must be exactly 4 numeric digits');
            return;
        }
        createUser({
            username: cleanUsername,
            name: newUserName.trim() || cleanUsername,
            password: newUserPassword,
            pin: newUserPin,
            role: newUserRole,
            mustChangeCredentials: true,
        });
        setCreateSuccess(`Account "@${cleanUsername}" (${newUserRole}) created.`);
        setNewUserUsername('');
        setNewUserName('');
        setNewUserPassword('');
        setNewUserPin('');
        setTimeout(() => setCreateSuccess(''), 4000);
    };
    const handleToggleUserStatus = (u) => {
        if (!isSuperadmin)
            return;
        if (u.id === currentUser?.id) {
            alert('You cannot deactivate your own active session account.');
            return;
        }
        updateUser(u.id, { status: u.status === 'active' ? 'suspended' : 'active' });
    };
    const handleDeleteUserAccount = (u) => {
        if (!isSuperadmin)
            return;
        if (u.id === currentUser?.id) {
            alert('You cannot delete your own active session account.');
            return;
        }
        if (window.confirm(`Permanently delete account for "${u.name}" (@${u.username})?`)) {
            deleteUser(u.id);
        }
    };
    const handleCloudResync = async () => {
        setIsResyncing(true);
        try {
            await refreshData();
        }
        finally {
            setTimeout(() => setIsResyncing(false), 500);
        }
    };
    const filteredActivities = useMemo(() => {
        const q = auditSearch.toLowerCase();
        return activities.filter(act => (act.action || '').toLowerCase().includes(q) ||
            (act.target || '').toLowerCase().includes(q) ||
            (act.user || '').toLowerCase().includes(q));
    }, [activities, auditSearch]);
    const tabs = [
        { id: 'users', label: `Team (${users.length})`, icon: Users, adminOnly: true },
        { id: 'security', label: 'Security & PIN', icon: KeyRound },
        { id: 'audit', label: 'Audit Log', icon: History, adminOnly: true },
        { id: 'cloud', label: 'Cloud Sync', icon: Database },
        { id: 'engines', label: 'Engines', icon: Radio, adminOnly: true },
    ];
    return (<div className="space-y-4 max-w-6xl mx-auto w-full pb-24 md:pb-10 font-sans">
      {/* 1. Minimal Glass Header */}
      <div className="glass-panel rounded-3xl px-6 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1D1611] tracking-tight">
            {isSuperadmin ? 'Admin & Team' : 'My Account'}
          </h1>
          <p className="text-xs font-body text-[#5C4E40] mt-0.5 font-numeric">
            {users.length} team members · {isSuperadmin ? 'Superadmin' : 'Sales Rep'} · 2FA PIN active
          </p>
        </div>

        <div className="flex items-center bg-[#1D1611]/[0.05] p-1 rounded-2xl overflow-x-auto no-scrollbar shrink-0">
          {tabs
            .filter(t => !t.adminOnly || isSuperadmin)
            .map(t => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (<button key={t.id} onClick={() => setActiveTab(t.id)} className={`px-3.5 py-1.5 rounded-xl text-xs font-ui font-semibold transition-all flex items-center gap-1.5 shrink-0 ${active
                    ? 'bg-[#1D1611] text-white shadow-xs'
                    : 'text-[#5C4E40] hover:text-[#1D1611]'}`}>
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#FF2E23]' : ''}`}/>
                  <span>{t.label}</span>
                </button>);
        })}
        </div>
      </div>

      {/* Mandatory Credential Warning */}
      {currentUser?.mustChangeCredentials && (<div className="p-4 bg-amber-50/90 border border-amber-300 rounded-2xl flex items-start gap-3 text-xs">
          <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"/>
          <div>
            <span className="font-ui font-bold text-amber-950 block">
              Security Update Required
            </span>
            <span className="text-amber-800 font-body">
              Please set a custom password and 4-digit PIN under Security &amp; PIN.
            </span>
          </div>
        </div>)}

      {/* TAB 1: TEAM USERS */}
      {activeTab === 'users' && isSuperadmin && (<div className="space-y-4">
          {/* Provision Form */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
              <h2 className="text-base font-serif font-bold text-[#1D1611] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#FF2E23]"/>
                Provision Team Member
              </h2>
            </div>

            {createSuccess && (<div className="p-3 bg-emerald-50/90 border border-emerald-200 rounded-xl text-emerald-900 text-xs font-ui font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0"/>
                {createSuccess}
              </div>)}

            {createError && (<div className="p-3 bg-rose-50/90 border border-rose-200 rounded-xl text-rose-900 text-xs font-ui font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#FF2E23] shrink-0"/>
                {createError}
              </div>)}

            <form onSubmit={handleSuperadminCreateUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs font-ui">
              <div>
                <label className="block font-semibold text-[#1D1611] mb-1">Username</label>
                <input type="text" required placeholder="rohit" value={newUserUsername} onChange={e => setNewUserUsername(e.target.value)} className="w-full px-3 py-2 bg-white/70 border border-white/80 rounded-xl text-[#1D1611] focus:outline-none focus:bg-white focus:border-[#FF2E23]/60"/>
              </div>

              <div>
                <label className="block font-semibold text-[#1D1611] mb-1">Full Name</label>
                <input type="text" placeholder="Rohit Verma" value={newUserName} onChange={e => setNewUserName(e.target.value)} className="w-full px-3 py-2 bg-white/70 border border-white/80 rounded-xl text-[#1D1611] focus:outline-none focus:bg-white focus:border-[#FF2E23]/60"/>
              </div>

              <div>
                <label className="block font-semibold text-[#1D1611] mb-1">Password</label>
                <input type="text" required placeholder="Temp password" value={newUserPassword} onChange={e => setNewUserPassword(e.target.value)} className="w-full px-3 py-2 bg-white/70 border border-white/80 rounded-xl text-[#1D1611] focus:outline-none focus:bg-white focus:border-[#FF2E23]/60"/>
              </div>

              <div>
                <label className="block font-semibold text-[#1D1611] mb-1">4-Digit PIN</label>
                <input type="text" maxLength={4} required placeholder="1234" value={newUserPin} onChange={e => setNewUserPin(e.target.value)} className="w-full px-3 py-2 bg-white/70 border border-white/80 rounded-xl text-center tracking-widest font-numeric font-bold text-[#1D1611] focus:outline-none focus:bg-white focus:border-[#FF2E23]/60"/>
              </div>

              <div>
                <label className="block font-semibold text-[#1D1611] mb-1">Role</label>
                <select value={newUserRole} onChange={e => setNewUserRole(e.target.value)} className="w-full px-3 py-2 bg-white/70 border border-white/80 rounded-xl font-semibold text-[#1D1611] focus:outline-none">
                  <option value="user">Sales Rep</option>
                  <option value="superadmin">Superadmin</option>
                </select>
              </div>

              <div className="col-span-full flex justify-end pt-1">
                <button type="submit" className="px-5 py-2.5 bg-[#FF2E23] hover:bg-[#E02015] text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-[#FF2E23]/20 transition-all">
                  <UserPlus className="w-3.5 h-3.5"/>
                  Provision Account
                </button>
              </div>
            </form>
          </div>

          {/* Roster Table */}
          <div className="glass-panel rounded-3xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[rgba(29,22,17,0.08)] flex items-center justify-between">
              <h2 className="text-base font-serif font-bold text-[#1D1611]">
                Active Roster ({users.length})
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-white/40 border-b border-[rgba(29,22,17,0.08)] text-[#5C4E40] font-badge uppercase text-[10px] tracking-[0.12em]">
                    <th className="py-3 px-5 font-bold">Member</th>
                    <th className="py-3 px-4 font-bold">Role</th>
                    <th className="py-3 px-4 font-bold">PIN</th>
                    <th className="py-3 px-4 font-bold">Status</th>
                    <th className="py-3 px-5 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(29,22,17,0.06)]">
                  {users.map(u => {
                const isSelf = u.id === currentUser?.id;
                const isPinVisible = revealedPins[u.id];
                return (<tr key={u.id} className="hover:bg-white/45 transition-colors">
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-[#1D1611] text-white font-ui font-bold text-xs flex items-center justify-center shrink-0">
                              {u.avatar || u.name.charAt(0)}
                            </div>
                            <div>
                              <span className="font-ui font-semibold text-[#1D1611]">
                                {u.name}
                              </span>
                              {isSelf && (<span className="text-[10px] text-[#FF2E23] font-bold ml-1.5">
                                  You
                                </span>)}
                              <span className="text-[11px] text-[#5C4E40] font-body block">
                                @{u.username}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-ui font-semibold ${u.role === 'superadmin'
                        ? 'bg-rose-50 text-[#FF2E23] border border-rose-200'
                        : 'glass-subtle text-[#1D1611]'}`}>
                            {u.role === 'superadmin' ? 'Superadmin' : 'Sales Rep'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 font-numeric font-bold text-[#1D1611]">
                          <div className="inline-flex items-center gap-2">
                            <span>{isPinVisible ? u.pin : '••••'}</span>
                            <button type="button" onClick={() => togglePinReveal(u.id)} className="p-1 rounded text-[#5C4E40] hover:text-[#1D1611]">
                              {isPinVisible ? (<EyeOff className="w-3.5 h-3.5"/>) : (<Eye className="w-3.5 h-3.5"/>)}
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-ui font-semibold ${u.status === 'active'
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-rose-50 text-[#FF2E23]'}`}>
                            {u.status === 'active' ? 'Active' : 'Suspended'}
                          </span>
                        </td>

                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button onClick={() => handleToggleUserStatus(u)} disabled={isSelf} className="px-3 py-1 rounded-xl text-[11px] font-ui font-semibold glass-subtle text-[#1D1611] hover:bg-white/80 disabled:opacity-30">
                              {u.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>
                            <button onClick={() => handleDeleteUserAccount(u)} disabled={isSelf} className="p-1.5 rounded-xl text-[#5C4E40] hover:text-[#FF2E23] disabled:opacity-30">
                              <Trash2 className="w-3.5 h-3.5"/>
                            </button>
                          </div>
                        </td>
                      </tr>);
            })}
                </tbody>
              </table>
            </div>
          </div>
        </div>)}

      {/* TAB 2: SECURITY & PIN */}
      {activeTab === 'security' && (<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#1D1611] text-white font-serif font-bold text-lg flex items-center justify-center">
                {currentUser?.avatar || currentUser?.name.charAt(0) || 'U'}
              </div>
              <div className="min-w-0">
                <h2 className="font-serif font-bold text-[#1D1611] text-base truncate">
                  {currentUser?.name}
                </h2>
                <span className="text-[11px] font-ui font-semibold text-[#FF2E23] capitalize">
                  {currentUser?.role}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 text-xs pt-3 border-t border-[rgba(29,22,17,0.08)]">
              <div className="flex justify-between">
                <span className="text-[#5C4E40]">Username</span>
                <span className="font-ui font-semibold text-[#1D1611]">
                  @{currentUser?.username}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C4E40]">Status</span>
                <span className="font-ui font-semibold text-emerald-700 capitalize">
                  {currentUser?.status}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C4E40]">Sync</span>
                <span className="font-ui font-semibold text-[#1D1611]">
                  {isCloudSynced ? 'Supabase Live' : 'Cached'}
                </span>
              </div>
            </div>
          </div>

          <div className="md:col-span-2 glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-base font-serif font-bold text-[#1D1611] border-b border-[rgba(29,22,17,0.08)] pb-3">
              Update Password &amp; PIN
            </h2>

            {credSuccess && (<div className="p-3 bg-emerald-50/90 border border-emerald-200 rounded-xl text-emerald-900 text-xs font-ui font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0"/>
                {credSuccess}
              </div>)}

            {credError && (<div className="p-3 bg-rose-50/90 border border-rose-200 rounded-xl text-rose-900 text-xs font-ui font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#FF2E23] shrink-0"/>
                {credError}
              </div>)}

            <form onSubmit={handleUpdateMyCredentials} className="space-y-4 text-xs font-ui">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-semibold text-[#1D1611] mb-1">
                    New Password
                  </label>
                  <input type="password" required placeholder="Minimum 4 characters" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="w-full px-3.5 py-2.5 bg-white/70 border border-white/80 rounded-xl text-[#1D1611] focus:outline-none focus:bg-white focus:border-[#FF2E23]/60"/>
                </div>
                <div>
                  <label className="block font-semibold text-[#1D1611] mb-1">
                    New 4-Digit PIN
                  </label>
                  <input type="password" maxLength={4} required placeholder="••••" value={newPin} onChange={e => setNewPin(e.target.value)} className="w-full px-3.5 py-2.5 bg-white/70 border border-white/80 rounded-xl text-center tracking-widest font-numeric font-bold text-[#1D1611] focus:outline-none focus:bg-white focus:border-[#FF2E23]/60"/>
                </div>
              </div>

              <button type="submit" className="px-5 py-2.5 bg-[#FF2E23] hover:bg-[#E02015] text-white font-semibold text-xs rounded-xl flex items-center gap-1.5 shadow-md shadow-[#FF2E23]/20">
                <Save className="w-3.5 h-3.5"/>
                Save Credentials
              </button>
            </form>
          </div>
        </div>)}

      {/* TAB 3: AUDIT LOG */}
      {activeTab === 'audit' && isSuperadmin && (<div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[rgba(29,22,17,0.08)]">
            <h2 className="text-base font-serif font-bold text-[#1D1611]">
              Audit Ledger ({filteredActivities.length})
            </h2>
            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C4E40]"/>
              <input type="text" placeholder="Search action, rep, company..." value={auditSearch} onChange={e => setAuditSearch(e.target.value)} className="w-full pl-8 pr-3 py-2 bg-white/65 border border-white/80 rounded-xl text-xs text-[#1D1611] focus:outline-none focus:bg-white"/>
            </div>
          </div>

          <div className="divide-y divide-[rgba(29,22,17,0.06)] max-h-[520px] overflow-y-auto no-scrollbar">
            {filteredActivities.map(act => (<div key={act.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-body text-[#1D1611] truncate">
                    <span className="font-ui font-semibold text-[#FF2E23]">@{act.user}</span>{' '}
                    {act.action}
                  </p>
                  <p className="text-[11px] font-ui text-[#5C4E40] truncate">{act.target}</p>
                </div>
                <span className="text-[11px] font-ui font-numeric text-[#5C4E40] shrink-0">
                  {act.time}
                </span>
              </div>))}
            {filteredActivities.length === 0 && (<div className="py-12 text-center text-xs text-[#5C4E40] font-body">
                No matching audit events.
              </div>)}
          </div>
        </div>)}

      {/* TAB 4: CLOUD SYNC */}
      {activeTab === 'cloud' && (<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
              <h2 className="text-base font-serif font-bold text-[#1D1611] flex items-center gap-2">
                <Database className="w-4 h-4 text-[#FF2E23]"/>
                Supabase PostgreSQL
              </h2>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-ui font-semibold ${isCloudSynced
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-amber-50 text-amber-800'}`}>
                {isCloudSynced ? 'Live' : 'Syncing'}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1">
                <span className="text-[#5C4E40]">Leads in Registry</span>
                <span className="font-ui font-bold font-numeric text-[#1D1611]">
                  {leads.length}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#5C4E40]">Team Accounts</span>
                <span className="font-ui font-bold font-numeric text-[#1D1611]">
                  {users.length}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#5C4E40]">Realtime</span>
                <span className="font-ui font-semibold text-emerald-700">Active</span>
              </div>
            </div>

            <button onClick={handleCloudResync} disabled={isResyncing} className="w-full py-2.5 bg-[#1D1611] hover:bg-black text-white font-ui font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50">
              <RefreshCw className={`w-3.5 h-3.5 ${isResyncing ? 'animate-spin' : ''}`}/>
              {isResyncing ? 'Resyncing...' : 'Force Cloud Resync'}
            </button>
          </div>

          <div className="glass-panel rounded-3xl p-6 space-y-3">
            <h2 className="text-base font-serif font-bold text-[#1D1611] flex items-center gap-2 border-b border-[rgba(29,22,17,0.08)] pb-3">
              <ShieldCheck className="w-4 h-4 text-[#FF2E23]"/>
              Security &amp; Governance
            </h2>
            <div className="space-y-2.5 text-xs font-body text-[#5C4E40] leading-relaxed">
              <p>
                <strong className="text-[#1D1611]">2FA PIN:</strong> Every team member signs in
                with password + 4-digit PIN.
              </p>
              <p>
                <strong className="text-[#1D1611]">Realtime Sync:</strong> Pipeline stage updates
                and Comms outreach sync across all active sessions.
              </p>
              <p>
                <strong className="text-[#1D1611]">Role Access:</strong> Superadmins manage team
                provisioning, audit logs, and outreach engine endpoints.
              </p>
            </div>
          </div>
        </div>)}

      {/* TAB 5: OUTREACH ENGINES CONFIG */}
      {activeTab === 'engines' && isSuperadmin && (<div className="glass-panel rounded-3xl p-5 sm:p-6">
          <CommsTab />
        </div>)}
    </div>);
}
export default Settings;
