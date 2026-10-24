import { useState, useMemo } from 'react';
import { 
  User, 
  ShieldCheck, 
  Key, 
  Save, 
  UserPlus, 
  Lock, 
  KeyRound, 
  CheckCircle2, 
  AlertCircle, 
  Users, 
  History,
  ShieldAlert,
  Search,
  X,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  Database,
  Check,
  Building2,
  Sparkles,
  ArrowRight,
  SlidersHorizontal,
  LogOut
} from 'lucide-react';
import { useStore, type UserRole, type UserAccount } from '../../lib/store';

export function Settings() {
  const { 
    currentUser, 
    users, 
    createUser, 
    updateUser,
    deleteUser,
    updateCredentials, 
    activities,
    isSuperadmin,
    leads,
    isCloudSynced,
    isLoadingCloud,
    refreshData
  } = useStore();

  // Section Switcher
  const [activeTab, setActiveTab] = useState<'users' | 'security' | 'audit' | 'cloud'>(
    isSuperadmin ? 'users' : 'security'
  );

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
  const [newUserRole, setNewUserRole] = useState<UserRole>('user');
  const [createSuccess, setCreateSuccess] = useState('');
  const [createError, setCreateError] = useState('');

  // PIN visibility toggle in user roster
  const [revealedPins, setRevealedPins] = useState<Record<string, boolean>>({});

  // Audit Search
  const [auditSearch, setAuditSearch] = useState('');
  const [isResyncing, setIsResyncing] = useState(false);

  const togglePinReveal = (userId: string) => {
    setRevealedPins(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const handleUpdateMyCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    setCredSuccess('');
    setCredError('');

    if (!currentUser) return;
    if (newPassword.length < 4) {
      setCredError('Password must contain at least 4 characters');
      return;
    }
    if (newPin.length !== 4 || !/^\d{4}$/.test(newPin)) {
      setCredError('Security PIN must be exactly 4 numeric digits (e.g. 1234)');
      return;
    }

    updateCredentials(currentUser.id, newPassword, newPin);
    setCredSuccess('Your Password & 4-Digit Security PIN have been updated successfully!');
    setNewPassword('');
    setNewPin('');
    setTimeout(() => setCredSuccess(''), 4000);
  };

  const handleSuperadminCreateUser = (e: React.FormEvent) => {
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

    setCreateSuccess(`Account for "@${cleanUsername}" (${newUserRole}) provisioned successfully!`);
    setNewUserUsername('');
    setNewUserName('');
    setNewUserPassword('');
    setNewUserPin('');
    setTimeout(() => setCreateSuccess(''), 4000);
  };

  const handleToggleUserStatus = (u: UserAccount) => {
    if (!isSuperadmin) return;
    if (u.id === currentUser?.id) {
      alert('You cannot deactivate your own active session account.');
      return;
    }
    const nextStatus = u.status === 'active' ? 'suspended' : 'active';
    updateUser(u.id, { status: nextStatus });
  };

  const handleDeleteUserAccount = (u: UserAccount) => {
    if (!isSuperadmin) return;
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
    } finally {
      setTimeout(() => setIsResyncing(false), 600);
    }
  };

  const filteredActivities = useMemo(() => {
    return activities.filter(act => 
      (act.action || '').toLowerCase().includes(auditSearch.toLowerCase()) ||
      (act.target || '').toLowerCase().includes(auditSearch.toLowerCase()) ||
      (act.user || '').toLowerCase().includes(auditSearch.toLowerCase())
    );
  }, [activities, auditSearch]);

  return (
    <div className="space-y-6 max-w-[1700px] mx-auto w-full pb-24 md:pb-12 font-sans">
      
      {/* 1. PCL ERP ELEVATED FROSTED MASTER BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-white/95 backdrop-blur-2xl border border-slate-200/90 p-6 sm:p-7 shadow-sm">
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          
          {/* Left Title & Breadcrumbs */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-rose-50 to-red-100 border border-rose-200/90 text-[#FF2E23] flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-7 h-7 text-[#FF2E23]" />
            </div>
            
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 font-cinzel text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400">
                  <span className="text-[#FF2E23]">GOVERNANCE & ACCESS</span>
                  <span>/</span>
                  <span>USER PROVISIONS</span>
                </nav>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 border border-rose-200 text-[#FF2E23]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF2E23] animate-pulse" />
                  {isSuperadmin ? 'Superadmin Master Control' : 'Authorized Sales Rep'} · 2FA Active
                </span>
              </div>

              <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1D1611] tracking-tight leading-tight">
                System Provisions & Access Control
              </h1>
              
              <p className="text-xs sm:text-sm text-[#5C4E40] font-medium max-w-2xl leading-relaxed font-body">
                Manage sales team accounts, role-based governance, two-factor PIN credentials, and immutable compliance audit logs.
              </p>
            </div>
          </div>

          {/* Right Action Cluster & Tab Navigation */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-start xl:justify-end shrink-0">
            <div className="flex items-center p-1 bg-slate-100 rounded-2xl border border-slate-200/80">
              {isSuperadmin && (
                <button
                  onClick={() => setActiveTab('users')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === 'users'
                      ? 'bg-[#FF2E23] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Team Users ({users.length})</span>
                </button>
              )}

              <button
                onClick={() => setActiveTab('security')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'security'
                    ? 'bg-[#FF2E23] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>My Security & PIN</span>
              </button>

              {isSuperadmin && (
                <button
                  onClick={() => setActiveTab('audit')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === 'audit'
                      ? 'bg-[#FF2E23] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Audit Trail</span>
                </button>
              )}

              <button
                onClick={() => setActiveTab('cloud')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeTab === 'cloud'
                    ? 'bg-[#FF2E23] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Cloud Sync</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* 2. MANDATORY CREDENTIAL UPDATE WARNING (IF FLAGGED) */}
      {currentUser?.mustChangeCredentials && (
        <div className="p-5 bg-amber-50/90 border border-amber-300 rounded-3xl flex items-start gap-3.5 shadow-xs animate-scale-in">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <h4 className="font-bold text-amber-950 font-editorial text-sm">
              Mandatory Security Update Required
            </h4>
            <p className="text-amber-800 leading-relaxed font-body">
              Your account is using a system-generated default password and PIN. Please customize your personal Password and Security PIN in the <b>My Security & PIN</b> tab to finalize authentication.
            </p>
          </div>
        </div>
      )}

      {/* TAB 1: TEAM USER PROVISIONING & RBAC (SUPERADMIN) */}
      {activeTab === 'users' && isSuperadmin && (
        <div className="space-y-6">
          
          {/* Provision New User Card */}
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200/80 text-[#FF2E23] flex items-center justify-center">
                  <UserPlus className="w-4 h-4 text-[#FF2E23]" />
                </div>
                <div>
                  <h3 className="font-editorial text-base font-bold text-[#1D1611]">
                    Provision New Team Member
                  </h3>
                  <p className="text-xs text-[#5C4E40] font-body">
                    Create credentials with role-based access and mandatory 4-digit security PIN.
                  </p>
                </div>
              </div>

              <span className="font-cinzel text-[10px] font-bold tracking-[0.15em] text-[#FF2E23] uppercase bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                RBAC Level 1
              </span>
            </div>

            {createSuccess && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center gap-2 animate-scale-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{createSuccess}</span>
              </div>
            )}

            {createError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-bold flex items-center gap-2 animate-scale-in">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleSuperadminCreateUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  User ID / Username *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-mono font-bold">@</span>
                  <input
                    type="text"
                    required
                    placeholder="e.g. rohit"
                    value={newUserUsername}
                    onChange={(e) => setNewUserUsername(e.target.value)}
                    className="w-full pl-7 pr-3 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl font-bold text-slate-900 focus:outline-none focus:border-[#FF2E23]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rohit Verma"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl font-medium text-slate-900 focus:outline-none focus:border-[#FF2E23]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Initial Password *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Temporary password"
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl font-mono text-slate-900 focus:outline-none focus:border-[#FF2E23]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  4-Digit Security PIN *
                </label>
                <input
                  type="text"
                  maxLength={4}
                  required
                  placeholder="1234"
                  value={newUserPin}
                  onChange={(e) => setNewUserPin(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl font-mono font-black text-center tracking-widest text-slate-900 focus:outline-none focus:border-[#FF2E23]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Assigned Role
                </label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl font-bold text-slate-800 focus:outline-none capitalize"
                >
                  <option value="user">Sales Representative</option>
                  <option value="superadmin">Superadmin / Director</option>
                </select>
              </div>

              <div className="col-span-full pt-1 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-3 bg-[#FF2E23] hover:bg-[#E0261C] active:scale-98 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-xs transition-all"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Provision Team Account</span>
                </button>
              </div>
            </form>
          </div>

          {/* Active User Roster Table */}
          <div className="bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-editorial text-base font-bold text-[#1D1611] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#FF2E23]" />
                  <span>Active System Users ({users.length})</span>
                </h3>
                <p className="text-xs text-[#5C4E40] font-body mt-0.5">
                  Commercial representatives and administrators with authenticated database access.
                </p>
              </div>

              <span className="font-cinzel text-[10px] font-bold tracking-[0.15em] text-slate-400">
                ORGANIZATIONAL ROSTER
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-black uppercase text-[10px] tracking-wider">
                    <th className="py-3.5 px-5">Team Member</th>
                    <th className="py-3.5 px-4">Role & Access</th>
                    <th className="py-3.5 px-4">Security PIN</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Account Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    const isPinVisible = revealedPins[u.id];

                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-5">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 border border-slate-300 text-slate-800 font-editorial font-bold text-sm flex items-center justify-center shrink-0 shadow-2xs">
                              {u.avatar || u.name.charAt(0)}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-editorial font-bold text-sm text-[#1D1611]">
                                  {u.name}
                                </span>
                                {isSelf && (
                                  <span className="font-cinzel text-[9px] font-bold text-[#FF2E23] bg-rose-50 px-1.5 py-0.2 rounded border border-rose-200 uppercase">
                                    You
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-400 font-mono font-medium block">
                                @{u.username}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <span className={`px-2.5 py-1 rounded-xl font-cinzel text-[10px] font-bold tracking-[0.1em] uppercase border ${
                            u.role === 'superadmin' 
                              ? 'bg-rose-50 text-[#FF2E23] border-rose-200' 
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}>
                            {u.role === 'superadmin' ? 'Superadmin' : 'Sales Rep'}
                          </span>
                        </td>

                        <td className="py-4 px-4 font-mono font-bold text-slate-800">
                          <div className="inline-flex items-center gap-2">
                            <span>{isPinVisible ? u.pin : '••••'}</span>
                            <button
                              type="button"
                              onClick={() => togglePinReveal(u.id)}
                              className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-200/60"
                              title={isPinVisible ? "Hide PIN" : "Reveal PIN"}
                            >
                              {isPinVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            u.status === 'active' 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                            {u.status === 'active' ? 'Active' : 'Suspended'}
                          </span>
                        </td>

                        <td className="py-4 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <button
                              onClick={() => handleToggleUserStatus(u)}
                              disabled={isSelf}
                              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all border ${
                                u.status === 'active'
                                  ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              } disabled:opacity-30 disabled:cursor-not-allowed`}
                            >
                              {u.status === 'active' ? 'Suspend' : 'Activate'}
                            </button>

                            <button
                              onClick={() => handleDeleteUserAccount(u)}
                              disabled={isSelf}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                              title="Delete account"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: MY SECURITY, PASSWORD & 4-DIGIT PIN */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Personal Identity Card */}
          <div className="bg-white/95 backdrop-blur-xl border border-slate-200/90 p-6 rounded-3xl space-y-4 shadow-xs">
            <div className="flex items-center gap-3.5">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-rose-500 to-[#FF2E23] text-white font-editorial font-bold text-xl flex items-center justify-center shadow-xs">
                {currentUser?.avatar || currentUser?.name.charAt(0) || 'U'}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-editorial font-bold text-[#1D1611] text-base leading-snug truncate">
                  {currentUser?.name}
                </h3>
                <span className="font-cinzel text-[9px] font-bold tracking-[0.1em] text-[#FF2E23] uppercase bg-rose-50 px-2 py-0.5 rounded border border-rose-200 inline-block mt-0.5">
                  {currentUser?.role === 'superadmin' ? 'Superadmin' : 'Sales Representative'}
                </span>
              </div>
            </div>

            <div className="space-y-3 text-xs pt-3 border-t border-slate-100">
              <div className="flex justify-between py-1">
                <span className="text-[#5C4E40] font-medium">User Handle:</span>
                <span className="font-mono font-bold text-[#1D1611]">@{currentUser?.username}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#5C4E40] font-medium">Account Status:</span>
                <span className="font-bold text-emerald-600 capitalize">{currentUser?.status}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#5C4E40] font-medium">2FA Protocol:</span>
                <span className="font-bold text-[#FF2E23]">4-Digit Personal PIN</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#5C4E40] font-medium">Session Sync:</span>
                <span className="font-bold text-slate-700">{isCloudSynced ? 'PostgreSQL Live' : 'Cached Local'}</span>
              </div>
            </div>
          </div>

          {/* Change Password & PIN Form */}
          <div className="md:col-span-2 bg-white/95 backdrop-blur-xl border border-slate-200/90 p-6 sm:p-7 rounded-3xl shadow-xs space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <KeyRound className="w-4 h-4 text-[#FF2E23]" />
              <div>
                <h3 className="font-editorial font-bold text-[#1D1611] text-sm">
                  Update Authentication Credentials
                </h3>
                <p className="text-xs text-[#5C4E40] font-body">
                  Modify your primary sign-in password and personal 4-digit security PIN.
                </p>
              </div>
            </div>

            {credSuccess && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-bold flex items-center gap-2 animate-scale-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{credSuccess}</span>
              </div>
            )}

            {credError && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 text-xs font-bold flex items-center gap-2 animate-scale-in">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{credError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateMyCredentials} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    New Password *
                  </label>
                  <input
                    type="password"
                    required
                    placeholder="Enter new strong password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl focus:outline-none focus:border-[#FF2E23] font-medium text-slate-900"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">Minimum 4 characters</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    New Security PIN (4 digits) *
                  </label>
                  <input
                    type="password"
                    maxLength={4}
                    required
                    placeholder="••••"
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/90 rounded-xl focus:outline-none focus:border-[#FF2E23] font-mono font-black text-center tracking-widest text-slate-900 text-base"
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block text-center">Required for 2FA second step</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-6 py-3 bg-[#FF2E23] hover:bg-[#E0261C] text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-xs active:scale-98 transition-all"
                >
                  <Save className="w-4 h-4" />
                  <span>Save New Credentials</span>
                </button>
              </div>
            </form>
          </div>

        </div>
      )}

      {/* TAB 3: IMMUTABLE AUDIT LOG */}
      {activeTab === 'audit' && isSuperadmin && (
        <div className="bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-editorial text-base font-bold text-[#1D1611] flex items-center gap-2">
                <History className="w-4 h-4 text-[#FF2E23]" />
                <span>System Action Audit Trail</span>
              </h3>
              <p className="text-xs text-[#5C4E40] font-body mt-0.5">
                Chronological ledger of deals advanced, calls recorded, and team user activities.
              </p>
            </div>

            <div className="relative sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search action, rep, or company..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200/90 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#FF2E23] font-medium placeholder:text-slate-400"
              />
            </div>
          </div>

          <div className="space-y-2.5 max-h-[550px] overflow-y-auto pr-1">
            {filteredActivities.map((act) => (
              <div
                key={act.id}
                className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/70 flex items-center justify-between text-xs hover:bg-slate-100/70 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#FF2E23] border border-rose-200 flex items-center justify-center font-bold text-xs shrink-0">
                    {act.user ? act.user.charAt(0).toUpperCase() : 'S'}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 truncate">
                      <span className="font-bold text-[#FF2E23]">@{act.user}</span> {act.action}
                    </p>
                    <p className="text-[11px] text-[#5C4E40] font-semibold mt-0.5 truncate">
                      {act.target}
                    </p>
                  </div>
                </div>

                <span className="text-[11px] text-slate-400 shrink-0 font-medium ml-3">
                  {act.time}
                </span>
              </div>
            ))}

            {filteredActivities.length === 0 && (
              <div className="py-16 text-center text-xs text-slate-400">
                No matching events found in audit ledger.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CLOUD INFRASTRUCTURE & REFRESH */}
      {activeTab === 'cloud' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Cloud Status Card */}
          <div className="bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-editorial text-base font-bold text-[#1D1611] flex items-center gap-2">
                <Database className="w-4 h-4 text-[#FF2E23]" />
                <span>Supabase Cloud PostgreSQL</span>
              </h3>
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                isCloudSynced 
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
              }`}>
                {isCloudSynced ? 'Connected Live' : 'Syncing'}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-[#5C4E40]">Host Project URL:</span>
                <span className="font-mono font-bold text-slate-800">byobpusywhcwhmctgryv.supabase.co</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-[#5C4E40]">Registry Records:</span>
                <span className="font-bold text-slate-900 font-numeric">{leads.length} Accounts</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-[#5C4E40]">Provisioned Users:</span>
                <span className="font-bold text-slate-900 font-numeric">{users.length} Users</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-[#5C4E40]">Realtime Channel:</span>
                <span className="font-bold text-emerald-600 font-mono">valor-realtime-channel (Active)</span>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleCloudResync}
                disabled={isResyncing}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 active:scale-98 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isResyncing ? 'animate-spin text-[#FF2E23]' : ''}`} />
                <span>{isResyncing ? 'Resyncing Database...' : 'Force Full Cloud Resync'}</span>
              </button>
            </div>
          </div>

          {/* Quick Architecture Info */}
          <div className="bg-white/95 backdrop-blur-xl border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
            <h3 className="font-editorial text-base font-bold text-[#1D1611] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#FF2E23]" />
              <span>Security Protocols</span>
            </h3>

            <div className="space-y-2.5 text-xs text-[#5C4E40] leading-relaxed font-body">
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="font-bold text-[#1D1611] block">Two-Factor Authentication:</span>
                <p>All representatives must provide their unique 4-digit PIN in addition to their password to access pipeline data.</p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="font-bold text-[#1D1611] block">Multi-Client Realtime Sync:</span>
                <p>When any rep updates a lead stage or records a call outcome, all other reps' screens reflect the update in real-time via Supabase PostgreSQL replication.</p>
              </div>

              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                <span className="font-bold text-[#1D1611] block">Role-Based Access:</span>
                <p>Superadmins can provision and suspend user accounts, manage negative blocklists, and view full system audit trails.</p>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Settings;
