import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { TrendingUp, Users, Calendar, Phone, Flame, Clock, MessageCircle, ArrowUpRight, Bot, } from 'lucide-react';
import { useStore, TEAM_MEMBERS, getWhatsAppUrl } from '../../lib/store';
export function DashboardCharts() {
    const { leads, allLeads, activities, currentUser, isSuperadmin } = useStore();
    const activePool = isSuperadmin ? allLeads : leads;
    const totalLeads = activePool.length;
    const totalValue = activePool.reduce((sum, l) => sum + (l.value || 0), 0);
    const formattedPipeline = `₹${(totalValue / 100000).toFixed(1)}L`;
    const reachableCount = activePool.filter(l => l.phone && l.phone !== 'N/A').length;
    const meetingsCount = activePool.filter(l => l.stage === 'Meeting Scheduled' || l.stage === 'Proposal Sent').length;
    const leadsNeedingWebsite = useMemo(() => activePool.filter(l => !l.website || l.website.trim() === ''), [activePool]);
    const priorityQueue = useMemo(() => leadsNeedingWebsite
        .filter(l => l.stage === 'New' || l.stage === 'Contacted')
        .slice(0, 5), [leadsNeedingWebsite]);
    const stageCounts = useMemo(() => {
        const map = {
            New: 0,
            Contacted: 0,
            Qualified: 0,
            'Meeting Scheduled': 0,
            Won: 0,
        };
        activePool.forEach(l => {
            if (map[l.stage] !== undefined)
                map[l.stage]++;
        });
        return map;
    }, [activePool]);
    const userDisplayName = currentUser?.name || currentUser?.username || 'Team';
    const kpis = [
        {
            label: isSuperadmin ? 'Pipeline Value' : 'My Pipeline',
            value: formattedPipeline,
            meta: `${totalLeads} accounts`,
            icon: TrendingUp,
            accent: 'text-[#FF2E23]',
        },
        {
            label: 'No Website',
            value: leadsNeedingWebsite.length,
            meta: 'Prime targets',
            icon: Flame,
            accent: 'text-[#FF2E23]',
            highlight: true,
        },
        {
            label: 'Reachable',
            value: reachableCount,
            meta: 'Direct phone',
            icon: Phone,
            accent: 'text-emerald-600',
        },
        {
            label: 'Meetings',
            value: meetingsCount,
            meta: 'In negotiation',
            icon: Calendar,
            accent: 'text-[#991B1B]',
        },
    ];
    const myStats = useMemo(() => {
        const contacted = leads.filter(l => l.stage !== 'New').length;
        const rate = leads.length > 0 ? Math.round((contacted / leads.length) * 100) : 0;
        return { total: leads.length, contacted, rate };
    }, [leads]);
    return (<div className="space-y-5 max-w-6xl mx-auto w-full pb-20 md:pb-6 font-sans">
      {/* Minimal Header */}
      <div className="glass-panel rounded-3xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-[#1D1611]">
            {isSuperadmin ? 'Commercial Overview' : `Welcome back, ${userDisplayName}`}
          </h1>
          <p className="text-xs font-body text-[#5C4E40] mt-1">
            {leadsNeedingWebsite.length} accounts without a website · {priorityQueue.length} ready in today&apos;s queue
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link to="/outreach" className="px-3.5 py-2 rounded-xl glass-subtle hover:bg-white/80 text-[#1D1611] font-ui font-semibold text-xs transition-all flex items-center gap-1.5">
            <Bot className="w-3.5 h-3.5 text-[#5C4E40]"/>
            Outreach
          </Link>
          <Link to="/leads" className="px-4 py-2 rounded-xl bg-[#FF2E23] hover:bg-[#E02015] active:scale-[0.98] text-white font-ui font-semibold text-xs shadow-md shadow-[#FF2E23]/20 transition-all flex items-center gap-1.5">
            Open Pipeline
            <ArrowUpRight className="w-3.5 h-3.5"/>
          </Link>
        </div>
      </div>

      {/* 4 KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpis.map(kpi => {
            const Icon = kpi.icon;
            return (<div key={kpi.label} className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-badge uppercase tracking-[0.14em] text-[#5C4E40] font-bold">
                  {kpi.label}
                </span>
                <Icon className={`w-4 h-4 ${kpi.accent}`}/>
              </div>
              <div>
                <p className={`text-2xl sm:text-3xl font-serif font-bold font-numeric ${kpi.highlight ? 'text-[#FF2E23]' : 'text-[#1D1611]'}`}>
                  {kpi.value}
                </p>
                <p className="text-[11px] font-body text-[#5C4E40] mt-0.5">{kpi.meta}</p>
              </div>
            </div>);
        })}
      </div>

      {/* Core Workspace: Priority Queue + Pipeline Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Priority Queue (2/3) */}
        <div className="lg:col-span-2 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between pb-3.5 border-b border-[rgba(29,22,17,0.07)]">
            <h2 className="text-base font-serif font-bold text-[#1D1611] flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#FF2E23]"/>
              Priority Queue
            </h2>
            <Link to="/leads" className="text-xs font-ui font-semibold text-[#FF2E23] hover:underline flex items-center gap-1">
              View all <ArrowUpRight className="w-3.5 h-3.5"/>
            </Link>
          </div>

          <div className="divide-y divide-[rgba(29,22,17,0.06)] flex-1">
            {priorityQueue.map(lead => {
            const cleanPhone = (lead.phone || '').split('/')[0].replace(/[^0-9+]/g, '');
            return (<div key={lead.id} className="py-3 flex items-center justify-between gap-3 group">
                  <div className="min-w-0 flex-1">
                    <p className="font-ui font-semibold text-[#1D1611] text-xs truncate group-hover:text-[#FF2E23] transition-colors">
                      {lead.company}
                    </p>
                    <p className="text-[11px] font-body text-[#5C4E40] truncate mt-0.5">
                      {[lead.contactPerson || 'Decision Maker', lead.city, lead.industry]
                    .filter(Boolean)
                    .join(' · ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-ui font-semibold font-numeric text-[#5C4E40] hidden sm:inline mr-1">
                      ₹{(lead.value || 10000).toLocaleString('en-IN')}
                    </span>
                    <a href={`tel:${cleanPhone}`} title="Call" className="w-8 h-8 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white flex items-center justify-center transition-all shadow-xs">
                      <Phone className="w-3.5 h-3.5"/>
                    </a>
                    <a href={getWhatsAppUrl(lead)} target="_blank" rel="noreferrer" title="WhatsApp" className="w-8 h-8 rounded-xl bg-[#25D366]/90 hover:bg-[#25D366] text-white flex items-center justify-center transition-all shadow-xs">
                      <MessageCircle className="w-3.5 h-3.5"/>
                    </a>
                  </div>
                </div>);
        })}

            {priorityQueue.length === 0 && (<div className="py-10 text-center text-xs font-body text-[#5C4E40]">
                All priority accounts have been contacted.
              </div>)}
          </div>
        </div>

        {/* Pipeline Funnel (1/3) */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-[rgba(29,22,17,0.07)]">
              <h2 className="text-base font-serif font-bold text-[#1D1611]">Pipeline Stages</h2>
              <span className="text-[11px] font-ui font-numeric text-[#5C4E40]">
                {totalLeads} total
              </span>
            </div>

            <div className="space-y-3.5 mt-4">
              {Object.entries(stageCounts).map(([stage, count]) => {
            const pct = totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;
            const barColor = stage === 'Won'
                ? 'bg-emerald-600'
                : stage === 'Meeting Scheduled'
                    ? 'bg-[#991B1B]'
                    : stage === 'Qualified'
                        ? 'bg-[#1D1611]'
                        : 'bg-[#FF2E23]';
            return (<div key={stage} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-ui">
                      <span className="text-[#1D1611] font-medium">{stage}</span>
                      <span className="text-[#5C4E40] font-numeric font-semibold">
                        {count} <span className="text-[#5C4E40]/70 font-normal">({pct}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#1D1611]/[0.06] rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${Math.max(pct, count > 0 ? 4 : 0)}%` }}/>
                    </div>
                  </div>);
        })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Team / Personal Pace & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Team (Superadmin) or Personal Pace (Rep) */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between pb-3.5 border-b border-[rgba(29,22,17,0.07)]">
            <h2 className="text-base font-serif font-bold text-[#1D1611] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#FF2E23]"/>
              {isSuperadmin ? 'Team Pace' : 'My Pace'}
            </h2>
            <span className="text-[11px] font-ui text-[#5C4E40]">
              {isSuperadmin ? `${TEAM_MEMBERS.length} reps` : `${myStats.rate}% contacted`}
            </span>
          </div>

          {isSuperadmin ? (<div className="divide-y divide-[rgba(29,22,17,0.06)]">
              {TEAM_MEMBERS.map(member => {
                const repLeads = allLeads.filter(l => (l.assignedTo || 'swaroop').toLowerCase() === member.id.toLowerCase());
                const contacted = repLeads.filter(l => l.stage !== 'New').length;
                const contactRate = repLeads.length > 0 ? Math.round((contacted / repLeads.length) * 100) : 0;
                const isMe = member.id.toLowerCase() === (currentUser?.username || '').toLowerCase();
                return (<div key={member.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-[#1D1611] text-white font-ui font-bold flex items-center justify-center text-[11px] shrink-0">
                        {member.avatar}
                      </div>
                      <div className="min-w-0">
                        <p className="font-ui font-semibold text-[#1D1611] truncate">
                          {member.name}
                          {isMe && (<span className="text-[10px] text-[#FF2E23] font-bold ml-1.5">You</span>)}
                        </p>
                        <p className="text-[11px] font-body text-[#5C4E40] capitalize">{member.role}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-numeric">
                      <span className="font-ui font-semibold text-[#1D1611]">{repLeads.length} leads</span>
                      <span className="text-[11px] font-body text-[#5C4E40] block">{contactRate}% contacted</span>
                    </div>
                  </div>);
            })}
            </div>) : (<div className="pt-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-serif font-bold font-numeric text-[#1D1611]">
                  {myStats.contacted}
                  <span className="text-sm font-sans font-normal text-[#5C4E40]">
                    {' '}
                    / {myStats.total} leads
                  </span>
                </span>
                <span className="text-xs font-ui font-semibold font-numeric text-[#FF2E23]">
                  {myStats.rate}%
                </span>
              </div>
              <div className="h-2 w-full bg-[#1D1611]/[0.06] rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-[#FF2E23] transition-all duration-500" style={{ width: `${Math.max(myStats.rate, myStats.contacted > 0 ? 4 : 0)}%` }}/>
              </div>
              <p className="text-xs font-body text-[#5C4E40]">
                {myStats.total - myStats.contacted} assigned accounts remaining to contact.
              </p>
            </div>)}
        </div>

        {/* Recent Activity */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3.5 border-b border-[rgba(29,22,17,0.07)]">
              <h2 className="text-base font-serif font-bold text-[#1D1611] flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#FF2E23]"/>
                Recent Activity
              </h2>
              {isSuperadmin && (<Link to="/settings" className="text-xs font-ui font-semibold text-[#FF2E23] hover:underline">
                  Audit log
                </Link>)}
            </div>

            <div className="divide-y divide-[rgba(29,22,17,0.06)]">
              {activities.slice(0, 5).map(act => (<div key={act.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 flex-1">
                    <p className="font-body text-[#1D1611] truncate">
                      <span className="font-ui font-semibold">{act.user}</span> {act.action}
                    </p>
                    <p className="text-[11px] font-ui text-[#5C4E40] truncate">{act.target}</p>
                  </div>
                  <span className="text-[10px] font-ui font-medium text-[#5C4E40] shrink-0 font-numeric">
                    {act.time}
                  </span>
                </div>))}
              {activities.length === 0 && (<div className="py-8 text-center text-xs font-body text-[#5C4E40]">
                  No recent activity yet.
                </div>)}
            </div>
          </div>
        </div>
      </div>
    </div>);
}
export default DashboardCharts;
