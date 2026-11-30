import { useState, useMemo, useEffect } from 'react';
import { Search, Download, Phone, MessageCircle, Globe, RefreshCw, X, Check, List, LayoutGrid, Columns3, Save, Trash2, Clock, PhoneOff, PhoneMissed, Sparkles, Compass, Plus, Radio, } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { useStore, TEAM_MEMBERS, getWhatsAppUrl, } from '../../lib/store';
const STAGES = [
    'New',
    'Contacted',
    'Cold',
    'Qualified',
    'Meeting Scheduled',
    'Proposal Sent',
    'Negotiation',
    'Won',
    'Rejected',
    'Lost',
];
const BOARD_STAGES = [
    { stage: 'New', label: 'New', dot: 'bg-[#1D1611]' },
    { stage: 'Contacted', label: 'Contacted', dot: 'bg-amber-500' },
    { stage: 'Cold', label: 'Cold', dot: 'bg-sky-500' },
    { stage: 'Qualified', label: 'Qualified', dot: 'bg-[#FF2E23]' },
    { stage: 'Meeting Scheduled', label: 'Meeting', dot: 'bg-purple-600' },
    { stage: 'Proposal Sent', label: 'Proposal', dot: 'bg-rose-600' },
    { stage: 'Won', label: 'Won', dot: 'bg-emerald-600' },
    { stage: 'Rejected', label: 'Rejected', dot: 'bg-slate-500' },
];
const STAGE_STYLES = {
    New: 'bg-white/60 text-[#1D1611] border-[rgba(29,22,17,0.14)]',
    Contacted: 'bg-amber-50/80 text-amber-800 border-amber-200/80',
    Cold: 'bg-sky-50/90 text-sky-800 border-sky-200/80',
    Qualified: 'bg-rose-50/80 text-[#FF2E23] border-[#FF2E23]/25',
    'Meeting Scheduled': 'bg-purple-50/80 text-purple-800 border-purple-200/80',
    'Proposal Sent': 'bg-rose-50/80 text-rose-800 border-rose-200/80',
    Negotiation: 'bg-pink-50/80 text-pink-700 border-pink-200/80',
    Won: 'bg-emerald-50/90 text-emerald-800 border-emerald-300/80',
    Rejected: 'bg-rose-100/80 text-rose-800 border-rose-300/80',
    Lost: 'bg-[#1D1611]/[0.05] text-[#5C4E40] border-[rgba(29,22,17,0.1)]',
};
export function LeadsPage() {
    const { allLeads, leads: scopedLeads, currentUser, isSuperadmin, addLead, updateLeadStage, updateLeadNotes, assignLead, recordCallOutcome, recordCommsOutreach, deleteLead, refreshData, isLoadingCloud, } = useStore();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [selectedLeadIds, setSelectedLeadIds] = useState(new Set());
    const queryFilter = searchParams.get('filter');
    const queryIndustry = searchParams.get('industry');
    const queryCity = searchParams.get('city');
    const leads = allLeads && allLeads.length > 0 ? allLeads : scopedLeads;
    const [viewMode, setViewMode] = useState('cards');
    const [filterMode, setFilterMode] = useState(queryFilter === 'fresh' ? 'radar-fresh' : 'all');
    const [search, setSearch] = useState('');
    const [cityFilter, setCityFilter] = useState(queryCity || 'All');
    const [industryFilter, setIndustryFilter] = useState(queryIndustry || 'All');
    const [repFilter, setRepFilter] = useState('All');
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [visibleCount, setVisibleCount] = useState(30);
    // Call Outcome Modal
    const [activeCallLead, setActiveCallLead] = useState(null);
    const [callModalOpen, setCallModalOpen] = useState(false);
    const [selectedOutcome, setSelectedOutcome] = useState('interested');
    const [keepUnclaimedOnNoAnswer, setKeepUnclaimedOnNoAnswer] = useState(true);
    const [callNote, setCallNote] = useState('');
    const [isSavingOutcome, setIsSavingOutcome] = useState(false);
    const [outcomeSavedSuccess, setOutcomeSavedSuccess] = useState(false);
    // Lead Inspector Modal
    const [detailLead, setDetailLead] = useState(null);
    const [inspectorNotes, setInspectorNotes] = useState('');
    const [inspectorFollowUp, setInspectorFollowUp] = useState('');
    const [inspectorSaved, setInspectorSaved] = useState(false);
    // Add Lead Modal
    const [openAddModal, setOpenAddModal] = useState(false);
    const [newLeadForm, setNewLeadForm] = useState({
        company: '',
        contactPerson: '',
        phone: '',
        city: 'Bangalore',
        industry: 'Legal & Law Chambers',
        stage: 'New',
        priority: 'Medium',
        value: '10000',
        website: '',
        assignedTo: currentUser?.username || 'swaroop',
    });
    useEffect(() => {
        if (queryFilter === 'fresh')
            setFilterMode('radar-fresh');
        if (queryIndustry)
            setIndustryFilter(queryIndustry);
        if (queryCity)
            setCityFilter(queryCity);
    }, [queryFilter, queryIndustry, queryCity]);
    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await refreshData();
        }
        finally {
            setTimeout(() => setIsRefreshing(false), 450);
        }
    };
    const cities = useMemo(() => {
        const set = new Set(leads.map(l => l.city).filter(Boolean));
        return ['All', ...Array.from(set).sort()];
    }, [leads]);
    const industries = useMemo(() => {
        const set = new Set(leads.map(l => l.industry).filter(Boolean));
        return ['All', ...Array.from(set).sort()];
    }, [leads]);
    const isRadarLead = (lead) => {
        const isRecent = lead.createdAt && Date.now() - lead.createdAt < 7 * 86400000;
        const note = (lead.notes || '').toLowerCase();
        return Boolean(isRecent ||
            note.includes('scraped via smb') ||
            note.includes('discovery engine') ||
            note.includes('radar'));
    };
    const isLeadClaimed = (lead) => lead.stage !== 'New' && Boolean(lead.assignedTo);
    const counts = useMemo(() => {
        const me = currentUser?.username.toLowerCase();
        return {
            all: leads.length,
            noWebsite: leads.filter(l => !l.website || l.website.trim() === '').length,
            myLeads: me
                ? leads.filter(l => isLeadClaimed(l) && (l.assignedTo || '').toLowerCase() === me).length
                : 0,
            meetings: leads.filter(l => l.stage === 'Meeting Scheduled' || l.stage === 'Qualified').length,
            cold: leads.filter(l => l.stage === 'Cold').length,
            rejected: leads.filter(l => l.stage === 'Rejected' || l.stage === 'Lost').length,
            won: leads.filter(l => l.stage === 'Won').length,
            radarFresh: leads.filter(l => isRadarLead(l) && l.stage === 'New').length,
            totalValue: leads.reduce((acc, l) => acc + (l.value || 10000), 0),
        };
    }, [leads, currentUser]);
    const segmentFiltered = useMemo(() => {
        if (filterMode === 'radar-fresh')
            return leads.filter(isRadarLead);
        if (filterMode === 'no-website')
            return leads.filter(l => !l.website || l.website.trim() === '');
        if (filterMode === 'my-leads') {
            if (!currentUser)
                return leads;
            const me = currentUser.username.toLowerCase();
            return leads.filter(l => isLeadClaimed(l) && (l.assignedTo || '').toLowerCase() === me);
        }
        if (filterMode === 'meetings') {
            return leads.filter(l => l.stage === 'Meeting Scheduled' || l.stage === 'Qualified');
        }
        if (filterMode === 'cold')
            return leads.filter(l => l.stage === 'Cold');
        if (filterMode === 'rejected')
            return leads.filter(l => l.stage === 'Rejected' || l.stage === 'Lost');
        if (filterMode === 'won')
            return leads.filter(l => l.stage === 'Won');
        return leads;
    }, [leads, filterMode, currentUser]);
    const displayedLeads = useMemo(() => {
        const q = search.toLowerCase().trim();
        return segmentFiltered.filter(l => {
            const matchesSearch = !q ||
                (l.company || '').toLowerCase().includes(q) ||
                (l.contactPerson || '').toLowerCase().includes(q) ||
                (l.phone || '').includes(q) ||
                (l.city || '').toLowerCase().includes(q) ||
                (l.industry || '').toLowerCase().includes(q);
            const matchesCity = cityFilter === 'All' || (l.city || '') === cityFilter;
            const matchesIndustry = industryFilter === 'All' || (l.industry || '') === industryFilter;
            const matchesRep = repFilter === 'All'
                ? true
                : repFilter === 'Unclaimed'
                    ? !isLeadClaimed(l)
                    : isLeadClaimed(l) && (l.assignedTo || '').toLowerCase() === repFilter.toLowerCase();
            return matchesSearch && matchesCity && matchesIndustry && matchesRep;
        });
    }, [segmentFiltered, search, cityFilter, industryFilter, repFilter]);
    const paginatedLeads = useMemo(() => displayedLeads.slice(0, visibleCount), [displayedLeads, visibleCount]);
    const handleInitiateCall = (lead) => {
        const cleanPhone = (lead.phone || '').split('/')[0].replace(/[^0-9+]/g, '');
        if (cleanPhone) {
            try {
                const link = document.createElement('a');
                link.href = `tel:${cleanPhone}`;
                link.style.display = 'none';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
            }
            catch {
                window.location.href = `tel:${cleanPhone}`;
            }
        }
        setActiveCallLead(lead);
        setSelectedOutcome('interested');
        setKeepUnclaimedOnNoAnswer(true);
        setCallNote('');
        setOutcomeSavedSuccess(false);
        setCallModalOpen(true);
    };
    const handleInitiateWhatsApp = (lead) => {
        recordCommsOutreach(lead.id, 'whatsapp', 'Direct WhatsApp');
        window.open(getWhatsAppUrl(lead), '_blank', 'noreferrer');
    };
    const handleSaveCallOutcome = () => {
        if (!activeCallLead)
            return;
        setIsSavingOutcome(true);
        let targetStage = 'Contacted';
        if (selectedOutcome === 'interested')
            targetStage = 'Meeting Scheduled';
        else if (selectedOutcome === 'no-answer') {
            targetStage = keepUnclaimedOnNoAnswer ? 'New' : 'Contacted';
        }
        else if (selectedOutcome === 'rejected') {
            targetStage = 'Lost';
        }
        recordCallOutcome(activeCallLead.id, selectedOutcome, callNote.trim() || undefined, targetStage);
        setIsSavingOutcome(false);
        setOutcomeSavedSuccess(true);
        setTimeout(() => {
            setCallModalOpen(false);
            setActiveCallLead(null);
            setOutcomeSavedSuccess(false);
        }, 550);
    };
    const openInspector = (lead) => {
        setDetailLead(lead);
        setInspectorNotes(lead.notes || '');
        setInspectorFollowUp(lead.nextFollowUp || '');
        setInspectorSaved(false);
    };
    const handleSaveInspector = () => {
        if (!detailLead)
            return;
        updateLeadNotes(detailLead.id, inspectorNotes, inspectorFollowUp);
        setDetailLead({ ...detailLead, notes: inspectorNotes, nextFollowUp: inspectorFollowUp });
        setInspectorSaved(true);
        setTimeout(() => setInspectorSaved(false), 1800);
    };
    const handleDeleteLead = (id) => {
        if (!isSuperadmin)
            return;
        if (window.confirm('Permanently delete this lead?')) {
            deleteLead(id);
            if (detailLead?.id === id)
                setDetailLead(null);
        }
    };
    const handleCreateLead = (e) => {
        e.preventDefault();
        if (!newLeadForm.company)
            return;
        addLead({
            company: newLeadForm.company.trim(),
            contactPerson: newLeadForm.contactPerson || 'Decision Maker',
            phone: newLeadForm.phone || '+91 9800000000',
            city: newLeadForm.city || 'Bangalore',
            industry: newLeadForm.industry,
            stage: newLeadForm.stage,
            priority: newLeadForm.priority,
            value: Number(newLeadForm.value) || 10000,
            nextFollowUp: 'Initial Outreach Call',
            website: newLeadForm.website.trim(),
            assignedTo: newLeadForm.assignedTo,
        });
        setOpenAddModal(false);
        setNewLeadForm({
            company: '',
            contactPerson: '',
            phone: '',
            city: 'Bangalore',
            industry: 'Legal & Law Chambers',
            stage: 'New',
            priority: 'Medium',
            value: '10000',
            website: '',
            assignedTo: currentUser?.username || 'swaroop',
        });
    };
    const handleExportCSV = () => {
        if (displayedLeads.length === 0)
            return;
        const headers = [
            'Company',
            'Contact Person',
            'Phone',
            'City',
            'Industry',
            'Website',
            'Stage',
            'Value',
            'Assigned Rep',
            'Notes',
        ];
        const rows = displayedLeads.map(l => [
            `"${l.company}"`,
            `"${l.contactPerson}"`,
            `"${l.phone}"`,
            `"${l.city}"`,
            `"${l.industry}"`,
            `"${l.website || ''}"`,
            `"${l.stage}"`,
            l.value,
            `"${l.assignedTo || 'swaroop'}"`,
            `"${l.notes || ''}"`,
        ].join(','));
        const csv = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `pipeline_leads_${Date.now()}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
    };
    const segments = [
        { id: 'all', label: 'All', count: counts.all },
        { id: 'no-website', label: 'No Website', count: counts.noWebsite },
        ...(currentUser ? [{ id: 'my-leads', label: 'My Claims', count: counts.myLeads }] : []),
        { id: 'meetings', label: 'Meetings', count: counts.meetings },
        { id: 'cold', label: 'Cold', count: counts.cold },
        { id: 'rejected', label: 'Rejected', count: counts.rejected },
        { id: 'won', label: 'Won', count: counts.won },
        ...(counts.radarFresh > 0
            ? [{ id: 'radar-fresh', label: 'Radar Fresh', count: counts.radarFresh }]
            : []),
    ];
    const hasActiveFilters = cityFilter !== 'All' || industryFilter !== 'All' || repFilter !== 'All';
    return (<div className="space-y-4 max-w-[1600px] mx-auto w-full pb-24 md:pb-10 font-sans">
      {/* 1. Minimal Glass Header */}
      <div className="glass-panel rounded-3xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1D1611] tracking-tight">
            Pipeline
          </h1>
          <p className="text-xs font-body text-[#5C4E40] mt-0.5 font-numeric">
            {displayedLeads.length} accounts · ₹{(counts.totalValue / 100000).toFixed(1)}L total value
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
          {selectedLeadIds.size > 0 && (<button onClick={() => {
                sessionStorage.setItem('valor_outreach_selected_ids', JSON.stringify(Array.from(selectedLeadIds)));
                navigate(isSuperadmin ? '/comms' : '/outreach');
            }} className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-ui text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-md shadow-emerald-600/20 transition-all">
              <Radio className="w-3.5 h-3.5"/>
              Automate ({selectedLeadIds.size})
            </button>)}

          <button onClick={() => setOpenAddModal(true)} className="px-3.5 py-2 bg-[#1D1611] hover:bg-black active:scale-[0.98] text-white font-ui text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-xs transition-all">
            <Plus className="w-3.5 h-3.5"/>
            Add Lead
          </button>

          <Link to={`/radar?industry=${encodeURIComponent(industryFilter !== 'All' ? industryFilter : '')}&city=${encodeURIComponent(cityFilter !== 'All' ? cityFilter : '')}`} className="px-3.5 py-2 bg-[#FF2E23] hover:bg-[#E02015] active:scale-[0.98] text-white font-ui text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-md shadow-[#FF2E23]/20 transition-all">
            <Compass className="w-3.5 h-3.5"/>
            Radar
          </Link>

          <button onClick={handleRefresh} disabled={isRefreshing || isLoadingCloud} className="p-2 glass-subtle hover:bg-white/80 text-[#1D1611] rounded-xl transition-all" title="Sync from Supabase">
            <RefreshCw className={`w-4 h-4 ${isRefreshing || isLoadingCloud ? 'animate-spin text-[#FF2E23]' : ''}`}/>
          </button>

          <button onClick={handleExportCSV} className="p-2 glass-subtle hover:bg-white/80 text-[#1D1611] rounded-xl transition-all" title="Export CSV">
            <Download className="w-4 h-4"/>
          </button>
        </div>
      </div>

      {/* 2. Segment Pills + Search / Filter / View Bar */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {segments.map(tab => {
            const isActive = filterMode === tab.id;
            return (<button key={tab.id} onClick={() => {
                    setFilterMode(tab.id);
                    setVisibleCount(30);
                }} className={`px-3.5 py-2 rounded-2xl text-xs font-ui font-semibold transition-all flex items-center gap-2 shrink-0 ${isActive
                    ? 'bg-[#1D1611] text-white shadow-sm'
                    : 'glass-subtle text-[#5C4E40] hover:text-[#1D1611] hover:bg-white/75'}`}>
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold font-numeric ${isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-[#1D1611]/[0.06] text-[#5C4E40]'}`}>
                  {tab.count}
                </span>
              </button>);
        })}
        </div>

        <div className="glass-panel rounded-2xl p-2 flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="relative flex-1 max-w-md">
              <Search className="w-3.5 h-3.5 text-[#5C4E40]/70 absolute left-3 top-1/2 -translate-y-1/2"/>
              <input type="text" placeholder="Search company, contact, phone, city..." value={search} onChange={e => {
            setSearch(e.target.value);
            setVisibleCount(30);
        }} className="w-full pl-8 pr-7 py-2 bg-white/60 border border-white/80 rounded-xl text-xs text-[#1D1611] placeholder:text-[#5C4E40]/60 focus:outline-none focus:bg-white/90 focus:border-[#FF2E23]/60 transition-all font-ui"/>
              {search && (<button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5C4E40] hover:text-[#1D1611]">
                  <X className="w-3.5 h-3.5"/>
                </button>)}
            </div>

            <select value={cityFilter} onChange={e => {
            setCityFilter(e.target.value);
            setVisibleCount(30);
        }} className="hidden sm:block px-3 py-2 bg-white/60 border border-white/80 rounded-xl text-xs text-[#1D1611] font-ui font-medium focus:outline-none focus:border-[#FF2E23]/60 shrink-0">
              <option value="All">All Cities</option>
              {cities
            .filter(c => c !== 'All')
            .map(c => (<option key={c} value={c}>
                    {c}
                  </option>))}
            </select>

            <select value={industryFilter} onChange={e => {
            setIndustryFilter(e.target.value);
            setVisibleCount(30);
        }} className="hidden lg:block px-3 py-2 bg-white/60 border border-white/80 rounded-xl text-xs text-[#1D1611] font-ui font-medium focus:outline-none focus:border-[#FF2E23]/60 max-w-[190px] truncate shrink-0">
              <option value="All">All Industries</option>
              {industries
            .filter(i => i !== 'All')
            .map(i => (<option key={i} value={i}>
                    {i}
                  </option>))}
            </select>

            {isSuperadmin && (<select value={repFilter} onChange={e => {
                setRepFilter(e.target.value);
                setVisibleCount(30);
            }} className="hidden xl:block px-3 py-2 bg-white/60 border border-white/80 rounded-xl text-xs text-[#FF2E23] font-ui font-semibold focus:outline-none capitalize shrink-0">
                <option value="All">All Reps</option>
                <option value="Unclaimed">Unclaimed</option>
                {TEAM_MEMBERS.map(m => (<option key={m.id} value={m.id}>
                    {m.name}
                  </option>))}
              </select>)}

            {hasActiveFilters && (<button onClick={() => {
                setCityFilter('All');
                setIndustryFilter('All');
                setRepFilter('All');
            }} className="text-xs text-[#FF2E23] hover:underline font-ui font-semibold px-2 shrink-0">
                Reset
              </button>)}
          </div>

          <div className="flex items-center bg-[#1D1611]/[0.05] p-1 rounded-xl self-end md:self-auto shrink-0">
            {[
            { id: 'cards', label: 'Cards', icon: LayoutGrid },
            { id: 'table', label: 'Table', icon: List },
            { id: 'board', label: 'Board', icon: Columns3 },
        ].map(v => {
            const Icon = v.icon;
            const active = viewMode === v.id;
            return (<button key={v.id} onClick={() => setViewMode(v.id)} className={`px-3 py-1.5 rounded-lg text-xs font-ui font-semibold transition-all flex items-center gap-1.5 ${active
                    ? 'bg-white text-[#1D1611] shadow-xs'
                    : 'text-[#5C4E40] hover:text-[#1D1611]'}`}>
                  <Icon className="w-3.5 h-3.5"/>
                  <span>{v.label}</span>
                </button>);
        })}
          </div>
        </div>
      </div>

      {/* 3. VIEW MODE: CARDS */}
      {viewMode === 'cards' && (<div className="space-y-4">
          {displayedLeads.length === 0 ? (<div className="py-16 text-center space-y-3 glass-panel rounded-3xl p-8 max-w-md mx-auto">
              <Compass className="w-10 h-10 text-[#FF2E23] mx-auto"/>
              <h3 className="text-lg font-serif font-bold text-[#1D1611]">No matching leads</h3>
              <p className="text-xs font-body text-[#5C4E40] leading-relaxed">
                Adjust your filters or launch SMB Radar to discover new prospects.
              </p>
              <Link to="/radar" className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#FF2E23] hover:bg-[#E02015] text-white text-xs font-ui font-semibold rounded-xl shadow-md shadow-[#FF2E23]/20 transition-all">
                <Compass className="w-3.5 h-3.5"/>
                Launch Radar
              </Link>
            </div>) : (<div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {paginatedLeads.map(lead => {
                    const hasWeb = Boolean(lead.website && lead.website.trim().length > 3);
                    const isClaimed = isLeadClaimed(lead);
                    const isClaimedByMe = isClaimed &&
                        currentUser &&
                        (lead.assignedTo || '').toLowerCase() === currentUser.username.toLowerCase();
                    return (<div key={lead.id} onClick={() => openInspector(lead)} className="group glass-card rounded-3xl p-5 flex flex-col justify-between gap-4 cursor-pointer">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-ui font-bold text-[#1D1611] text-sm truncate group-hover:text-[#FF2E23] transition-colors">
                          {lead.company}
                        </h3>
                        <p className="text-xs font-body text-[#5C4E40] truncate mt-0.5">
                          {[lead.city, lead.industry].filter(Boolean).join(' · ')}
                        </p>
                      </div>

                      {!hasWeb ? (<span className="px-2 py-0.5 rounded-full text-[10px] font-ui font-semibold bg-amber-50/90 text-amber-800 border border-amber-200/80 shrink-0">
                          No Web
                        </span>) : (<span className="px-2 py-0.5 rounded-full text-[10px] font-ui font-medium bg-white/70 text-[#5C4E40] border border-white/80 shrink-0 flex items-center gap-1">
                          <Globe className="w-2.5 h-2.5"/> Web
                        </span>)}
                    </div>

                    {/* Key Meta Line */}
                    <div className="flex items-center justify-between text-xs py-2.5 border-y border-[rgba(29,22,17,0.07)]">
                      <span className="font-body text-[#5C4E40] truncate pr-2">
                        {lead.contactPerson || 'Decision Maker'}
                      </span>
                      <span className="font-ui font-bold font-numeric text-[#1D1611] shrink-0">
                        ₹{(lead.value || 10000).toLocaleString('en-IN')}
                      </span>
                    </div>

                    {/* Stage, Claim & Actions */}
                    <div className="flex items-center justify-between gap-2" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <select value={lead.stage} onChange={e => updateLeadStage(lead.id, e.target.value)} className={`px-2.5 py-1 rounded-xl text-[11px] font-ui font-semibold border focus:outline-none cursor-pointer ${STAGE_STYLES[lead.stage] || 'bg-white/70 text-[#1D1611]'}`}>
                          {STAGES.map(s => (<option key={s} value={s}>
                              {s}
                            </option>))}
                        </select>

                        <span className={`text-[10px] font-ui font-semibold truncate capitalize ${isClaimedByMe ? 'text-[#FF2E23]' : 'text-[#5C4E40]'}`}>
                          {lead.stage === 'New'
                            ? 'Unclaimed'
                            : isClaimedByMe
                                ? 'Yours'
                                : lead.assignedTo || 'Assigned'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Link to={`/comms?leadId=${lead.id}`} title="Chat in Comms" className="w-8 h-8 rounded-xl bg-[#1D1611] hover:bg-black text-white flex items-center justify-center transition-all shadow-xs">
                          <Radio className="w-3.5 h-3.5 text-[#FF2E23]"/>
                        </Link>
                        <button onClick={() => handleInitiateCall(lead)} title="Call Now" className="w-8 h-8 rounded-xl bg-emerald-600/90 hover:bg-emerald-600 text-white flex items-center justify-center transition-all shadow-xs">
                          <Phone className="w-3.5 h-3.5"/>
                        </button>
                        <button onClick={() => handleInitiateWhatsApp(lead)} title="WhatsApp" className="w-8 h-8 rounded-xl bg-[#25D366]/90 hover:bg-[#25D366] text-white flex items-center justify-center transition-all shadow-xs">
                          <MessageCircle className="w-3.5 h-3.5"/>
                        </button>
                      </div>
                    </div>
                  </div>);
                })}
            </div>)}

          {displayedLeads.length > visibleCount && (<div className="text-center pt-4">
              <button onClick={() => setVisibleCount(prev => prev + 30)} className="px-6 py-2.5 glass-card rounded-2xl text-xs font-ui font-semibold text-[#1D1611]">
                Load 30 More ({visibleCount} of {displayedLeads.length})
              </button>
            </div>)}
        </div>)}

      {/* 4. VIEW MODE: TABLE */}
      {viewMode === 'table' && (<div className="space-y-4">
          <div className="glass-panel rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[rgba(29,22,17,0.08)] bg-white/40 text-[#5C4E40] font-badge uppercase text-[10px] tracking-[0.12em]">
                    <th className="py-3.5 pl-4 pr-2 w-9">
                      <input type="checkbox" checked={paginatedLeads.length > 0 &&
                paginatedLeads.every(l => selectedLeadIds.has(l.id))} onChange={e => {
                if (e.target.checked) {
                    setSelectedLeadIds(new Set(paginatedLeads.map(l => l.id)));
                }
                else {
                    setSelectedLeadIds(new Set());
                }
            }} className="rounded border-slate-300" title="Select all visible leads"/>
                    </th>
                    <th className="py-3.5 px-5 font-bold">Account</th>
                    <th className="py-3.5 px-4 font-bold">Contact</th>
                    <th className="py-3.5 px-4 font-bold">Phone</th>
                    <th className="py-3.5 px-4 font-bold">City</th>
                    <th className="py-3.5 px-4 font-bold">Web</th>
                    <th className="py-3.5 px-4 font-bold">Stage</th>
                    <th className="py-3.5 px-4 font-bold">Owner</th>
                    <th className="py-3.5 px-5 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(29,22,17,0.06)]">
                  {paginatedLeads.map(lead => {
                const hasWeb = Boolean(lead.website && lead.website.trim().length > 3);
                const isClaimed = isLeadClaimed(lead);
                const isClaimedByMe = isClaimed &&
                    currentUser &&
                    (lead.assignedTo || '').toLowerCase() === currentUser.username.toLowerCase();
                return (<tr key={lead.id} className="hover:bg-white/45 transition-colors group cursor-pointer" onClick={() => openInspector(lead)}>
                        <td className="py-3.5 pl-4 pr-2" onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedLeadIds.has(lead.id)} onChange={e => {
                        const next = new Set(selectedLeadIds);
                        if (e.target.checked)
                            next.add(lead.id);
                        else
                            next.delete(lead.id);
                        setSelectedLeadIds(next);
                    }} className="rounded border-slate-300"/>
                        </td>
                        <td className="py-3.5 px-5">
                          <span className="font-ui font-semibold text-[#1D1611] group-hover:text-[#FF2E23] transition-colors block truncate max-w-[220px]">
                            {lead.company}
                          </span>
                          <span className="text-[11px] font-body text-[#5C4E40] block truncate max-w-[220px]">
                            {lead.industry}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-[#1D1611] font-medium">
                          <span className="truncate block max-w-[140px]">
                            {lead.contactPerson || 'Decision Maker'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                          <button onClick={() => handleInitiateCall(lead)} className="hover:text-emerald-700 flex items-center gap-1.5 text-[#1D1611] font-ui font-semibold font-numeric">
                            <Phone className="w-3.5 h-3.5 text-emerald-600"/>
                            {lead.phone}
                          </button>
                        </td>

                        <td className="py-3.5 px-4 text-[#5C4E40] whitespace-nowrap">
                          {lead.city}
                        </td>

                        <td className="py-3.5 px-4" onClick={e => e.stopPropagation()}>
                          {hasWeb ? (<a href={lead.website.startsWith('http')
                            ? lead.website
                            : `https://${lead.website}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-ui font-semibold bg-white/70 text-[#5C4E40] border border-white/80 hover:text-[#1D1611]">
                              <Globe className="w-3 h-3"/> Web
                            </a>) : (<span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-ui font-semibold bg-amber-50/90 text-amber-800 border border-amber-200/80">
                              No Web
                            </span>)}
                        </td>

                        <td className="py-3.5 px-4" onClick={e => e.stopPropagation()}>
                          <select value={lead.stage} onChange={e => updateLeadStage(lead.id, e.target.value)} className={`px-2.5 py-1 rounded-xl text-[11px] font-ui font-semibold border focus:outline-none cursor-pointer ${STAGE_STYLES[lead.stage] || 'bg-white/70 text-[#1D1611]'}`}>
                            {STAGES.map(s => (<option key={s} value={s}>
                                {s}
                              </option>))}
                          </select>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className={`text-[11px] font-ui font-semibold capitalize ${lead.stage === 'New'
                        ? 'text-[#5C4E40]'
                        : isClaimedByMe
                            ? 'text-[#FF2E23]'
                            : 'text-[#1D1611]'}`}>
                            {lead.stage === 'New'
                        ? 'Unclaimed'
                        : isClaimedByMe
                            ? 'You'
                            : lead.assignedTo || 'Unassigned'}
                          </span>
                        </td>

                        <td className="py-3.5 px-5 text-right" onClick={e => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <Link to={`/comms?leadId=${lead.id}`} title="Chat in Comms" className="w-8 h-8 bg-[#1D1611] hover:bg-black text-white rounded-xl inline-flex items-center justify-center transition-colors">
                              <Radio className="w-3.5 h-3.5 text-[#FF2E23]"/>
                            </Link>
                            <button onClick={() => handleInitiateCall(lead)} title="Call" className="w-8 h-8 bg-emerald-600/90 hover:bg-emerald-600 text-white rounded-xl inline-flex items-center justify-center transition-colors">
                              <Phone className="w-3.5 h-3.5"/>
                            </button>
                            <button onClick={() => handleInitiateWhatsApp(lead)} title="WhatsApp" className="w-8 h-8 bg-[#25D366]/90 hover:bg-[#25D366] text-white rounded-xl inline-flex items-center justify-center transition-colors">
                              <MessageCircle className="w-3.5 h-3.5"/>
                            </button>
                          </div>
                        </td>
                      </tr>);
            })}
                </tbody>
              </table>
            </div>
          </div>

          {displayedLeads.length > visibleCount && (<div className="text-center pt-2">
              <button onClick={() => setVisibleCount(prev => prev + 30)} className="px-6 py-2.5 glass-card rounded-2xl text-xs font-ui font-semibold text-[#1D1611]">
                Load 30 More ({visibleCount} of {displayedLeads.length})
              </button>
            </div>)}
        </div>)}

      {/* 5. VIEW MODE: BOARD */}
      {viewMode === 'board' && (<div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
          {BOARD_STAGES.map(({ stage, label, dot }) => {
                const columnLeads = displayedLeads.filter(l => l.stage === stage);
                const columnValue = columnLeads.reduce((acc, l) => acc + (l.value || 10000), 0);
                return (<div key={stage} className="glass-panel rounded-3xl p-3.5 flex flex-col min-w-[265px] w-[265px] shrink-0">
                <div className="px-2 pb-3 mb-3 border-b border-[rgba(29,22,17,0.08)] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${dot}`}/>
                    <div>
                      <h3 className="font-ui font-bold text-xs text-[#1D1611]">{label}</h3>
                      <span className="text-[10px] text-[#5C4E40] font-ui font-numeric">
                        ₹{(columnValue / 100000).toFixed(1)}L
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold font-numeric glass-subtle text-[#1D1611]">
                    {columnLeads.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[600px] pr-0.5 no-scrollbar">
                  {columnLeads.length === 0 ? (<div className="py-10 text-center text-[11px] text-[#5C4E40] font-body">
                      Empty
                    </div>) : (columnLeads.slice(0, 20).map(lead => (<div key={lead.id} onClick={() => openInspector(lead)} className="glass-card rounded-2xl p-3.5 cursor-pointer space-y-2.5">
                        <div>
                          <h4 className="font-ui font-semibold text-xs text-[#1D1611] truncate">
                            {lead.company}
                          </h4>
                          <p className="text-[11px] font-body text-[#5C4E40] truncate mt-0.5">
                            {lead.city} · {lead.contactPerson || 'Decision Maker'}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[rgba(29,22,17,0.07)]" onClick={e => e.stopPropagation()}>
                          <span className="text-[11px] font-ui font-bold font-numeric text-[#1D1611]">
                            ₹{(lead.value || 10000).toLocaleString('en-IN')}
                          </span>
                          <div className="flex items-center gap-1">
                            <button onClick={() => handleInitiateCall(lead)} className="w-7 h-7 bg-emerald-600/90 hover:bg-emerald-600 text-white rounded-lg flex items-center justify-center transition-colors" title="Call">
                              <Phone className="w-3 h-3"/>
                            </button>
                            <button onClick={() => handleInitiateWhatsApp(lead)} className="w-7 h-7 bg-[#25D366]/90 hover:bg-[#25D366] text-white rounded-lg flex items-center justify-center transition-colors" title="WhatsApp">
                              <MessageCircle className="w-3 h-3"/>
                            </button>
                          </div>
                        </div>
                      </div>)))}
                </div>
              </div>);
            })}
        </div>)}

      {/* 6. CALL OUTCOME MODAL */}
      <Dialog.Root open={callModalOpen} onOpenChange={setCallModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-[#1D1611]/35 backdrop-blur-sm z-50"/>
          <Dialog.Content className="fixed bottom-0 left-0 right-0 sm:bottom-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 glass-panel bg-[#FFFDF9]/90 rounded-t-3xl sm:rounded-3xl p-6 w-full sm:max-w-md z-50">
            {activeCallLead && (<div className="space-y-4">
                <div className="flex items-start justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
                  <div>
                    <span className="text-[10px] font-badge uppercase tracking-[0.14em] text-emerald-700 font-bold">
                      Call Outcome
                    </span>
                    <h2 className="text-lg font-serif font-bold text-[#1D1611] mt-0.5">
                      {activeCallLead.company}
                    </h2>
                    <p className="text-xs text-[#5C4E40] font-body">
                      {activeCallLead.contactPerson || 'Decision Maker'} · {activeCallLead.phone}
                    </p>
                  </div>
                  <Dialog.Close className="p-1.5 rounded-xl text-[#5C4E40] hover:text-[#1D1611] hover:bg-[#1D1611]/[0.05]">
                    <X className="w-4 h-4"/>
                  </Dialog.Close>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {[
                {
                    id: 'interested',
                    label: 'Interested',
                    sub: 'Book meeting',
                    icon: Sparkles,
                    iconColor: 'text-purple-600',
                },
                {
                    id: 'callback',
                    label: 'Call Back',
                    sub: 'Follow up later',
                    icon: Clock,
                    iconColor: 'text-amber-600',
                },
                {
                    id: 'no-answer',
                    label: 'No Answer',
                    sub: 'Ringing / Busy',
                    icon: PhoneMissed,
                    iconColor: 'text-[#5C4E40]',
                },
                {
                    id: 'rejected',
                    label: 'Not Interested',
                    sub: 'Mark lost',
                    icon: PhoneOff,
                    iconColor: 'text-[#FF2E23]',
                },
            ].map(opt => {
                const Icon = opt.icon;
                const active = selectedOutcome === opt.id;
                return (<button key={opt.id} type="button" onClick={() => setSelectedOutcome(opt.id)} className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all ${active
                        ? 'bg-white border-[#FF2E23] ring-2 ring-[#FF2E23]/15 shadow-xs'
                        : 'bg-white/50 border-white/80 hover:bg-white/80'}`}>
                        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${opt.iconColor}`}/>
                        <div>
                          <span className="font-ui font-semibold text-xs text-[#1D1611] block">
                            {opt.label}
                          </span>
                          <span className="text-[10px] text-[#5C4E40] block">{opt.sub}</span>
                        </div>
                      </button>);
            })}
                </div>

                {selectedOutcome === 'no-answer' && (<div className="p-3 rounded-2xl glass-subtle flex items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-ui font-semibold text-[#1D1611] block">
                        Keep unclaimed?
                      </span>
                      <span className="text-[11px] text-[#5C4E40] block">
                        Leaves stage as New for team retry
                      </span>
                    </div>
                    <input type="checkbox" checked={keepUnclaimedOnNoAnswer} onChange={e => setKeepUnclaimedOnNoAnswer(e.target.checked)} className="w-4 h-4 accent-[#FF2E23] cursor-pointer"/>
                  </div>)}

                <input type="text" placeholder="Quick note (optional)..." value={callNote} onChange={e => setCallNote(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-white/80 bg-white/65 text-[#1D1611] text-xs focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 font-ui"/>

                <button onClick={handleSaveCallOutcome} disabled={isSavingOutcome} className="w-full py-3 bg-[#1D1611] hover:bg-black text-white font-ui font-semibold text-xs rounded-2xl flex items-center justify-center gap-2 transition-all">
                  {outcomeSavedSuccess ? (<>
                      <Check className="w-4 h-4 text-emerald-400"/>
                      Saved
                    </>) : (<>
                      <Save className="w-4 h-4"/>
                      Save Outcome
                    </>)}
                </button>
              </div>)}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* 7. LEAD INSPECTOR MODAL */}
      <Dialog.Root open={Boolean(detailLead)} onOpenChange={open => !open && setDetailLead(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-[#1D1611]/35 backdrop-blur-sm z-50"/>
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 glass-panel bg-[#FFFDF9]/90 rounded-3xl p-6 w-[92vw] max-w-lg z-50">
            {detailLead && (<div className="space-y-4 text-xs">
                <div className="flex items-start justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
                  <div>
                    <h2 className="text-lg font-serif font-bold text-[#1D1611]">
                      {detailLead.company}
                    </h2>
                    <p className="text-[#5C4E40] font-body mt-0.5">
                      {detailLead.city} · {detailLead.industry}
                    </p>
                  </div>
                  <Dialog.Close className="p-1.5 rounded-xl text-[#5C4E40] hover:text-[#1D1611] hover:bg-[#1D1611]/[0.05]">
                    <X className="w-4 h-4"/>
                  </Dialog.Close>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-2xl glass-subtle">
                    <span className="text-[10px] font-badge uppercase tracking-wider text-[#5C4E40] block">
                      Contact
                    </span>
                    <span className="font-ui font-semibold text-[#1D1611] text-sm mt-0.5 block">
                      {detailLead.contactPerson || 'Decision Maker'}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl glass-subtle">
                    <span className="text-[10px] font-badge uppercase tracking-wider text-[#5C4E40] block">
                      Value
                    </span>
                    <span className="font-ui font-bold text-[#1D1611] text-sm font-numeric mt-0.5 block">
                      ₹{(detailLead.value || 10000).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-badge uppercase tracking-wider text-[#5C4E40] font-bold">
                      Notes & Follow-up
                    </span>
                    {inspectorSaved && (<span className="text-emerald-700 font-semibold text-[11px] flex items-center gap-1">
                        <Check className="w-3 h-3"/> Saved
                      </span>)}
                  </div>
                  <textarea rows={3} placeholder="Notes from call or outreach..." value={inspectorNotes} onChange={e => setInspectorNotes(e.target.value)} className="w-full p-3 rounded-2xl border border-white/80 bg-white/65 text-[#1D1611] text-xs focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 font-body"/>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Next step / follow-up..." value={inspectorFollowUp} onChange={e => setInspectorFollowUp(e.target.value)} className="flex-1 p-2.5 rounded-xl border border-white/80 bg-white/65 text-xs text-[#1D1611] focus:outline-none focus:bg-white"/>
                    <button onClick={handleSaveInspector} className="px-4 py-2 bg-[#1D1611] hover:bg-black text-white rounded-xl font-ui font-semibold text-xs flex items-center gap-1.5">
                      <Save className="w-3.5 h-3.5"/> Save
                    </button>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-[rgba(29,22,17,0.08)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C4E40] font-medium">Phone</span>
                    <span className="font-ui font-semibold text-[#1D1611] font-numeric">
                      {detailLead.phone}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#5C4E40] font-medium">Stage</span>
                    <select value={detailLead.stage} onChange={e => {
                const newStage = e.target.value;
                updateLeadStage(detailLead.id, newStage);
                const caller = currentUser?.username || 'swaroop';
                setDetailLead({
                    ...detailLead,
                    stage: newStage,
                    assignedTo: newStage === 'New' ? undefined : detailLead.assignedTo || caller,
                });
            }} className="px-3 py-1 rounded-xl border border-white/80 bg-white/70 text-xs font-ui font-semibold text-[#1D1611]">
                      {STAGES.map(s => (<option key={s} value={s}>
                          {s}
                        </option>))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#5C4E40] font-medium">Owner</span>
                    {detailLead.stage === 'New' ? (<span className="text-[#5C4E40] font-medium">Unclaimed</span>) : (<select value={detailLead.assignedTo || 'swaroop'} onChange={e => {
                    const newRep = e.target.value;
                    assignLead(detailLead.id, newRep);
                    setDetailLead({ ...detailLead, assignedTo: newRep });
                }} className="px-3 py-1 rounded-xl border border-white/80 bg-white/70 text-xs font-ui font-semibold text-[#1D1611] capitalize">
                        {TEAM_MEMBERS.map(m => (<option key={m.id} value={m.id}>
                            {m.name}
                          </option>))}
                      </select>)}
                  </div>
                </div>

                <div className="pt-2 border-t border-[rgba(29,22,17,0.08)] flex gap-2">
                  <Link to={`/comms?leadId=${detailLead.id}`} className="flex-1 py-2.5 bg-[#1D1611] hover:bg-black text-white font-ui font-semibold rounded-xl flex items-center justify-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-[#FF2E23]"/> Comms
                  </Link>

                  <button onClick={() => {
                const tgt = detailLead;
                setDetailLead(null);
                handleInitiateCall(tgt);
            }} className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-ui font-semibold rounded-xl flex items-center justify-center gap-1.5">
                    <Phone className="w-3.5 h-3.5"/> Call
                  </button>

                  <button onClick={() => {
                const tgt = detailLead;
                setDetailLead(null);
                handleInitiateWhatsApp(tgt);
            }} className="flex-1 py-2.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white font-ui font-semibold rounded-xl flex items-center justify-center gap-1.5">
                    <MessageCircle className="w-3.5 h-3.5"/> WhatsApp
                  </button>

                  {isSuperadmin && (<button onClick={() => handleDeleteLead(detailLead.id)} title="Delete Lead" className="p-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50">
                      <Trash2 className="w-4 h-4"/>
                    </button>)}
                </div>
              </div>)}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* 8. ADD PROSPECT MODAL */}
      <Dialog.Root open={openAddModal} onOpenChange={setOpenAddModal}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-[#1D1611]/35 backdrop-blur-sm z-50"/>
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 glass-panel bg-[#FFFDF9]/90 rounded-3xl p-6 w-[92vw] max-w-lg z-50">
            <div className="flex items-center justify-between pb-3 border-b border-[rgba(29,22,17,0.08)] mb-4">
              <Dialog.Title className="text-lg font-serif font-bold text-[#1D1611]">
                New Prospect
              </Dialog.Title>
              <Dialog.Close className="p-1.5 rounded-xl text-[#5C4E40] hover:text-[#1D1611] hover:bg-[#1D1611]/[0.05]">
                <X className="w-4 h-4"/>
              </Dialog.Close>
            </div>

            <form onSubmit={handleCreateLead} className="space-y-3 text-xs font-ui">
              <div>
                <label className="block font-semibold text-[#1D1611] mb-1">Company</label>
                <input type="text" required placeholder="Company or practice name" value={newLeadForm.company} onChange={e => setNewLeadForm({ ...newLeadForm, company: e.target.value })} className="w-full px-3.5 py-2 bg-white/70 border border-white/80 rounded-xl focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 text-[#1D1611]"/>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#1D1611] mb-1">Contact</label>
                  <input type="text" placeholder="Decision maker" value={newLeadForm.contactPerson} onChange={e => setNewLeadForm({ ...newLeadForm, contactPerson: e.target.value })} className="w-full px-3.5 py-2 bg-white/70 border border-white/80 rounded-xl focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 text-[#1D1611]"/>
                </div>
                <div>
                  <label className="block font-semibold text-[#1D1611] mb-1">Phone</label>
                  <input type="tel" required placeholder="+91 98765 43210" value={newLeadForm.phone} onChange={e => setNewLeadForm({ ...newLeadForm, phone: e.target.value })} className="w-full px-3.5 py-2 bg-white/70 border border-white/80 rounded-xl focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 text-[#1D1611]"/>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#1D1611] mb-1">City</label>
                  <input type="text" placeholder="City" value={newLeadForm.city} onChange={e => setNewLeadForm({ ...newLeadForm, city: e.target.value })} className="w-full px-3.5 py-2 bg-white/70 border border-white/80 rounded-xl focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 text-[#1D1611]"/>
                </div>
                <div>
                  <label className="block font-semibold text-[#1D1611] mb-1">Industry</label>
                  <select value={newLeadForm.industry} onChange={e => setNewLeadForm({ ...newLeadForm, industry: e.target.value })} className="w-full px-3.5 py-2 bg-white/70 border border-white/80 rounded-xl focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 text-[#1D1611]">
                    <option value="Legal & Law Chambers">Legal & Law Chambers</option>
                    <option value="Dental & Medical Clinics">Dental & Medical Clinics</option>
                    <option value="Architecture & Interior Design">
                      Architecture & Interior Design
                    </option>
                    <option value="Chartered Accountants & Tax">Chartered Accountants & Tax</option>
                    <option value="Real Estate Agencies">Real Estate Agencies</option>
                    <option value="Fitness & Wellness Studios">Fitness & Wellness Studios</option>
                    <option value="Cafes & Specialty Dining">Cafes & Specialty Dining</option>
                    <option value="Creative & Tech Studios">Creative & Tech Studios</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#1D1611] mb-1">
                  Website (optional)
                </label>
                <input type="text" placeholder="https://example.com" value={newLeadForm.website} onChange={e => setNewLeadForm({ ...newLeadForm, website: e.target.value })} className="w-full px-3.5 py-2 bg-white/70 border border-white/80 rounded-xl focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 text-[#1D1611]"/>
              </div>

              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setOpenAddModal(false)} className="flex-1 py-2.5 glass-subtle text-[#1D1611] font-semibold rounded-xl">
                  Cancel
                </button>
                <button type="submit" className="flex-1 py-2.5 bg-[#FF2E23] hover:bg-[#E02015] text-white font-semibold rounded-xl shadow-md shadow-[#FF2E23]/20">
                  Save Prospect
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>);
}
export default LeadsPage;
