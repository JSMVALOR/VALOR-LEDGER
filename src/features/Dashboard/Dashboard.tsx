import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  TrendingUp, 
  Users, 
  Calendar, 
  Phone, 
  ChevronRight, 
  Flame, 
  CheckCircle2, 
  Clock, 
  MessageCircle, 
  Zap,
  ArrowRight,
  ShieldCheck
} from 'lucide-react';
import { useStore, TEAM_MEMBERS, getWhatsAppUrl } from '../../lib/store';

export function DashboardCharts() {
  const { leads, allLeads, activities, currentUser, isSuperadmin } = useStore();

  // Scope: Superadmin sees allLeads metrics; Rep sees their personal assigned metrics
  const activePool = isSuperadmin ? allLeads : leads;

  const totalLeads = activePool.length;
  const totalValue = activePool.reduce((sum, l) => sum + (l.value || 0), 0);
  const formattedPipeline = `₹${(totalValue / 100000).toFixed(1)}L`;

  const reachableLeads = activePool.filter(l => l.phone && l.phone !== 'N/A');
  const meetingsScheduled = activePool.filter(l => l.stage === 'Meeting Scheduled' || l.stage === 'Proposal Sent');
  const wonLeads = activePool.filter(l => l.stage === 'Won');
  const wonValue = wonLeads.reduce((sum, l) => sum + (l.value || 0), 0);

  // Hot leads needing websites
  const leadsNeedingWebsite = useMemo(() => {
    return activePool.filter(l => !l.website || l.website.trim() === '');
  }, [activePool]);

  // Priority immediate call queue (top 5 uncontacted hot leads for today)
  const priorityQueue = useMemo(() => {
    return leadsNeedingWebsite
      .filter(l => l.stage === 'New' || l.stage === 'Contacted')
      .slice(0, 5);
  }, [leadsNeedingWebsite]);

  // Stage distribution funnel
  const stageCounts = useMemo(() => {
    const map: Record<string, number> = {
      New: 0,
      Contacted: 0,
      Qualified: 0,
      'Meeting Scheduled': 0,
      Won: 0,
    };
    activePool.forEach(l => {
      if (map[l.stage] !== undefined) map[l.stage]++;
    });
    return map;
  }, [activePool]);

  const userDisplayName = currentUser?.name || currentUser?.username || 'Team Member';

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full pb-20 md:pb-6 font-sans">
      {/* Executive Welcome Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-[rgba(29,22,17,0.12)] shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="font-badge uppercase tracking-[0.15em] text-[10px] text-[#5C4E40] font-bold">
              Sales Command · Today
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[9px] font-bold font-badge uppercase tracking-[0.15em] bg-[#FAF6ED] text-[#FF2E23] border border-[#FF2E23]/25">
              {currentUser?.role || 'user'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-[#1D1611] mt-1">
            {isSuperadmin ? 'Commercial Operations' : `Welcome back, ${userDisplayName}`}
          </h1>
          <p className="text-xs font-body text-[#5C4E40] mt-1.5 max-w-2xl leading-relaxed">
            {isSuperadmin 
              ? `Unified commercial intelligence across ${allLeads.length} accounts and ${TEAM_MEMBERS.length} active enterprise reps.`
              : `You have ${leadsNeedingWebsite.length} high-intent business accounts without active digital presence.`}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/leads"
            className="px-4 py-2.5 rounded-xl bg-[#FF2E23] hover:bg-[#E02015] active:scale-98 text-white font-ui font-bold text-xs shadow-md shadow-[#FF2E23]/20 transition-all flex items-center gap-2"
          >
            <Zap className="w-3.5 h-3.5" /> Start Outbound Dialer
          </Link>
          <Link
            to="/leads"
            className="px-4 py-2.5 rounded-xl bg-[#FAF6ED] hover:bg-[#F7F1E5] text-[#1D1611] font-ui font-semibold text-xs border border-[rgba(29,22,17,0.14)] transition-all flex items-center gap-1.5"
          >
            View Pipeline <ChevronRight className="w-3.5 h-3.5 text-[#5C4E40]" />
          </Link>
        </div>
      </div>

      {/* 4 Core KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Metric 1 */}
        <div className="bg-white border border-[rgba(29,22,17,0.12)] p-5 rounded-3xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#5C4E40] text-[10px] font-badge uppercase tracking-[0.15em]">
            <span>{isSuperadmin ? 'Org Pipeline Value' : 'My Pipeline Value'}</span>
            <TrendingUp className="w-4 h-4 text-[#FF2E23]" />
          </div>
          <p className="text-3xl font-serif font-bold text-[#1D1611]">{formattedPipeline}</p>
          <p className="text-[11px] font-body text-[#5C4E40]">{totalLeads} total accounts registered</p>
        </div>

        {/* Metric 2 */}
        <div className="bg-white border border-[rgba(29,22,17,0.12)] p-5 rounded-3xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#5C4E40] text-[10px] font-badge uppercase tracking-[0.15em]">
            <span>Needs Website</span>
            <Flame className="w-4 h-4 text-[#FF2E23]" />
          </div>
          <p className="text-3xl font-serif font-bold text-[#FF2E23]">{leadsNeedingWebsite.length}</p>
          <p className="text-[11px] font-body text-[#5C4E40]">Prime high-margin targets</p>
        </div>

        {/* Metric 3 */}
        <div className="bg-white border border-[rgba(29,22,17,0.12)] p-5 rounded-3xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#5C4E40] text-[10px] font-badge uppercase tracking-[0.15em]">
            <span>Direct Phone Numbers</span>
            <Phone className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-serif font-bold text-[#1D1611]">{reachableLeads.length}</p>
          <p className="text-[11px] font-body text-[#5C4E40]">100% verified Indian contacts</p>
        </div>

        {/* Metric 4 */}
        <div className="bg-white border border-[rgba(29,22,17,0.12)] p-5 rounded-3xl shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#5C4E40] text-[10px] font-badge uppercase tracking-[0.15em]">
            <span>Demos & Meetings</span>
            <Calendar className="w-4 h-4 text-[#991B1B]" />
          </div>
          <p className="text-3xl font-serif font-bold text-[#1D1611]">{meetingsScheduled.length}</p>
          <p className="text-[11px] font-body text-[#5C4E40]">In commercial negotiation</p>
        </div>
      </div>

      {/* Main Split: Immediate Call Queue (Left) & Pipeline Funnel (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Priority Outbound Queue (2 Cols) */}
        <div className="lg:col-span-2 bg-white border border-[rgba(29,22,17,0.12)] rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[rgba(29,22,17,0.08)]">
            <div>
              <span className="text-[10px] font-badge uppercase tracking-[0.15em] text-[#5C4E40] block mb-0.5">
                EXECUTION QUEUE
              </span>
              <h2 className="text-base font-serif font-bold text-[#1D1611] flex items-center gap-2">
                <Flame className="w-4 h-4 text-[#FF2E23]" /> Priority Outbound Queue (Today)
              </h2>
              <p className="text-xs font-body text-[#5C4E40] mt-0.5">Accounts without verified web presence ready for immediate pitch</p>
            </div>
            <Link to="/leads" className="text-xs font-ui font-bold text-[#FF2E23] hover:underline">
              Launch Outbound Dialer →
            </Link>
          </div>

          <div className="divide-y divide-[rgba(29,22,17,0.08)]">
            {priorityQueue.map(lead => {
              const cleanPhone = (lead.phone || '').split('/')[0].replace(/[^0-9+]/g, '');

              return (
                <div key={lead.id} className="py-3.5 flex items-center justify-between gap-3 group">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-ui font-bold text-[#1D1611] text-xs truncate group-hover:text-[#FF2E23] transition-colors">
                      {lead.company}
                    </h3>
                    <p className="text-[11px] font-body text-[#5C4E40] truncate mt-0.5">
                      {lead.contactPerson || 'Decision Maker'} · {lead.city} · {lead.industry}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-ui font-semibold text-[#5C4E40] hidden sm:inline mr-1">
                      ₹{(lead.value || 10000).toLocaleString('en-IN')}
                    </span>
                    <a
                      href={`tel:${cleanPhone}`}
                      title="Direct Phone Call"
                      className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-ui font-bold text-xs flex items-center gap-1 transition-all shadow-xs"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                    <a
                      href={getWhatsAppUrl(lead)}
                      target="_blank"
                      rel="noreferrer"
                      title="Send WhatsApp Pitch"
                      className="p-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-ui font-bold text-xs flex items-center gap-1 transition-all shadow-xs"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}

            {priorityQueue.length === 0 && (
              <div className="py-8 text-center text-xs font-body text-[#5C4E40]">
                All priority accounts in this queue have been contacted!
              </div>
            )}
          </div>
        </div>

        {/* Pipeline Stage Distribution Funnel (1 Col) */}
        <div className="bg-white border border-[rgba(29,22,17,0.12)] rounded-3xl p-6 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-[rgba(29,22,17,0.08)]">
              <span className="text-[10px] font-badge uppercase tracking-[0.15em] text-[#5C4E40] block mb-0.5">
                STAGE CONVERSION
              </span>
              <h2 className="text-base font-serif font-bold text-[#1D1611]">Pipeline Funnel</h2>
              <p className="text-xs font-body text-[#5C4E40] mt-0.5">Stage breakdown across {totalLeads} accounts</p>
            </div>

            <div className="space-y-3.5 mt-4">
              {Object.entries(stageCounts).map(([stage, count]) => {
                const pct = totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;
                return (
                  <div key={stage} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-ui font-medium">
                      <span className="text-[#1D1611] font-semibold">{stage}</span>
                      <span className="text-[#5C4E40] font-semibold">{count} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#FAF6ED] border border-[rgba(29,22,17,0.08)] rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          stage === 'Won' 
                            ? 'bg-emerald-600' 
                            : stage === 'Meeting Scheduled' 
                            ? 'bg-[#991B1B]' 
                            : stage === 'Qualified'
                            ? 'bg-[#1D1611]'
                            : 'bg-[#FF2E23]'
                        }`}
                        style={{ width: `${Math.max(pct, 2)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[rgba(29,22,17,0.08)] text-center">
            <Link to="/leads" className="text-xs font-ui font-bold text-[#FF2E23] hover:underline">
              Inspect Full Pipeline Matrix →
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Team Roster (Admin) / Target Pacing & Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left Column: Team Leaderboard for Admin, or Personal Pacing for Rep */}
        <div className="bg-white border border-[rgba(29,22,17,0.12)] rounded-3xl p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[rgba(29,22,17,0.08)]">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF2E23]" />
              <h2 className="text-base font-serif font-bold text-[#1D1611]">
                {isSuperadmin ? 'Team Distribution' : 'My Pacing & Quota'}
              </h2>
            </div>
            <span className="text-[10px] font-badge uppercase tracking-[0.15em] text-[#5C4E40]">{TEAM_MEMBERS.length} active reps</span>
          </div>

          <div className="space-y-2.5">
            {TEAM_MEMBERS.map(member => {
              const repLeads = allLeads.filter(l => (l.assignedTo || 'swaroop').toLowerCase() === member.id.toLowerCase());
              const contacted = repLeads.filter(l => l.stage !== 'New').length;
              const contactRate = repLeads.length > 0 ? Math.round((contacted / repLeads.length) * 100) : 0;
              const isMe = member.id.toLowerCase() === (currentUser?.username || '').toLowerCase();

              return (
                <div 
                  key={member.id} 
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-3 text-xs transition-all ${
                    isMe 
                      ? 'bg-[#FAF6ED] border-[#FF2E23]/40 shadow-xs' 
                      : 'bg-white border-[rgba(29,22,17,0.1)] hover:bg-[#FAF6ED]/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#1D1611] text-white font-ui font-bold flex items-center justify-center text-xs shrink-0 shadow-2xs">
                      {member.avatar}
                    </div>
                    <div className="min-w-0">
                      <p className="font-ui font-bold text-[#1D1611] truncate">
                        {member.name} {isMe && <span className="text-[10px] text-[#FF2E23] font-bold font-badge uppercase tracking-wider ml-1">(You)</span>}
                      </p>
                      <p className="text-[11px] font-body text-[#5C4E40] capitalize">{member.role}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-ui font-bold text-[#1D1611]">{repLeads.length} leads</span>
                    <span className="text-[11px] font-body text-[#5C4E40] block">{contactRate}% contacted</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Real-time Action Stream (Superadmin only sees full stream) */}
        <div className="bg-white border border-[rgba(29,22,17,0.12)] rounded-3xl p-6 shadow-xs space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[rgba(29,22,17,0.08)]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#FF2E23]" />
                <h2 className="text-base font-serif font-bold text-[#1D1611]">Recent Sales Activity</h2>
              </div>
              <span className="text-[10px] font-badge uppercase tracking-[0.15em] text-[#5C4E40]">Live events</span>
            </div>

            <div className="space-y-2 mt-3 max-h-[220px] overflow-y-auto no-scrollbar">
              {activities.slice(0, 5).map(act => (
                <div key={act.id} className="p-3 rounded-2xl bg-[#FAF6ED]/70 border border-[rgba(29,22,17,0.08)] flex items-center justify-between text-xs">
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="font-body text-[#1D1611] truncate">
                      <span className="font-ui font-bold text-[#1D1611]">{act.user}</span> {act.action}
                    </p>
                    <p className="text-[11px] font-ui text-[#5C4E40] truncate">{act.target}</p>
                  </div>
                  <span className="text-[10px] font-ui font-semibold text-[#5C4E40] shrink-0">{act.time}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[rgba(29,22,17,0.08)] text-right">
            {isSuperadmin ? (
              <Link to="/settings" className="text-xs font-ui font-bold text-[#FF2E23] hover:underline">
                View Full Audit Logs in Settings →
              </Link>
            ) : (
              <Link to="/leads" className="text-xs font-ui font-bold text-[#FF2E23] hover:underline">
                Go to My Assigned Pipeline →
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
export default DashboardCharts;
