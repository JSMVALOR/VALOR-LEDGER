import { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  Download, 
  Phone, 
  MessageCircle, 
  Globe, 
  Flame, 
  RefreshCw, 
  X, 
  Check, 
  List, 
  LayoutGrid, 
  Columns3,
  ExternalLink,
  Save, 
  Trash2, 
  User,
  SlidersHorizontal,
  Clock,
  PhoneCall,
  PhoneOff,
  PhoneMissed,
  Sparkles,
  Building2,
  Calendar,
  Compass,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Plus
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { 
  useStore, 
  TEAM_MEMBERS,
  getWhatsAppUrl, 
  type Lead, 
  type LeadStage, 
  type Priority 
} from '../../lib/store';

const STAGES: LeadStage[] = [
  'New', 
  'Contacted', 
  'Qualified', 
  'Meeting Scheduled', 
  'Proposal Sent', 
  'Negotiation', 
  'Won', 
  'Lost'
];

const STAGE_STYLES: Record<string, string> = {
  'New': 'bg-blue-50 text-blue-700 border-blue-200/80',
  'Contacted': 'bg-slate-100 text-slate-700 border-slate-200',
  'Qualified': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Meeting Scheduled': 'bg-purple-50 text-purple-700 border-purple-200 font-semibold',
  'Proposal Sent': 'bg-amber-50 text-amber-800 border-amber-200',
  'Negotiation': 'bg-pink-50 text-pink-700 border-pink-200',
  'Won': 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold',
  'Lost': 'bg-rose-50 text-rose-700 border-rose-200'
};

export function LeadsPage() {
  const { 
    allLeads, 
    leads: scopedLeads, 
    currentUser,
    isSuperadmin,
    addLead, 
    updateLeadStage, 
    updateLeadNotes, 
    assignLead,
    recordCallOutcome,
    deleteLead, 
    refreshData, 
    isLoadingCloud,
    isCloudSynced
  } = useStore();

  const [searchParams, setSearchParams] = useSearchParams();

  // URL query sync with Scraper
  const queryFilter = searchParams.get('filter');
  const queryIndustry = searchParams.get('industry');
  const queryCity = searchParams.get('city');

  // Use all leads so any rep or admin can claim/call
  const leads = allLeads && allLeads.length > 0 ? allLeads : scopedLeads;

  // View Mode: Cards Grid | High-Density Table | Kanban Board
  const [viewMode, setViewMode] = useState<'cards' | 'table' | 'board'>('cards');

  // Primary Segment Filter
  const [filterMode, setFilterMode] = useState<'all' | 'radar-fresh' | 'no-website' | 'has-website' | 'my-leads' | 'meetings' | 'won'>(
    queryFilter === 'fresh' ? 'radar-fresh' : 'all'
  );

  // Search & Secondary Filters
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState(queryCity || 'All');
  const [industryFilter, setIndustryFilter] = useState(queryIndustry || 'All');
  const [repFilter, setRepFilter] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [visibleCount, setVisibleCount] = useState(30);

  // Call Outcome Modal State
  const [activeCallLead, setActiveCallLead] = useState<Lead | null>(null);
  const [callModalOpen, setCallModalOpen] = useState(false);
  const [selectedOutcome, setSelectedOutcome] = useState<'interested' | 'callback' | 'no-answer' | 'rejected'>('interested');
  const [callNote, setCallNote] = useState('');
  const [isSavingOutcome, setIsSavingOutcome] = useState(false);
  const [outcomeSavedSuccess, setOutcomeSavedSuccess] = useState(false);

  // Lead Detail / Notes Inspector Modal
  const [detailLead, setDetailLead] = useState<Lead | null>(null);
  const [inspectorNotes, setInspectorNotes] = useState('');
  const [inspectorFollowUp, setInspectorFollowUp] = useState('');
  const [inspectorSaved, setInspectorSaved] = useState(false);

  // Manual Add Prospect Modal
  const [openAddModal, setOpenAddModal] = useState(false);
  const [newLeadForm, setNewLeadForm] = useState({
    company: '',
    contactPerson: '',
    phone: '',
    city: 'Bangalore',
    industry: 'Legal & Law Chambers',
    stage: 'New' as LeadStage,
    priority: 'Medium' as Priority,
    value: '10000',
    website: '',
    assignedTo: currentUser?.username || 'swaroop',
  });

  // Sync URL changes if user arrives with query params
  useEffect(() => {
    if (queryFilter === 'fresh') setFilterMode('radar-fresh');
    if (queryIndustry) setIndustryFilter(queryIndustry);
    if (queryCity) setCityFilter(queryCity);
  }, [queryFilter, queryIndustry, queryCity]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshData();
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  // Unique Cities and Industries
  const cities = useMemo(() => {
    const set = new Set(leads.map(l => l.city).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [leads]);

  const industries = useMemo(() => {
    const set = new Set(leads.map(l => l.industry).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [leads]);

  // Radar Fresh leads: created recently or with notes mentioning SMB Radar/Discovery
  const isRadarLead = (lead: Lead) => {
    const isRecent = lead.createdAt && (Date.now() - lead.createdAt < 7 * 86400000);
    const hasRadarNote = lead.notes && (
      lead.notes.toLowerCase().includes('scraped via smb') || 
      lead.notes.toLowerCase().includes('discovery engine') ||
      lead.notes.toLowerCase().includes('radar')
    );
    return Boolean(isRecent || hasRadarNote);
  };

  // Counts for tabs & KPIs
  const countRadarFresh = useMemo(() => leads.filter(l => isRadarLead(l) && l.stage === 'New').length, [leads]);
  const countNoWebsite = useMemo(() => leads.filter(l => !l.website || l.website.trim() === '').length, [leads]);
  const countHasWebsite = useMemo(() => leads.filter(l => Boolean(l.website && l.website.trim().length > 3)).length, [leads]);
  const countMyLeads = useMemo(() => {
    if (!currentUser) return 0;
    return leads.filter(l => (l.assignedTo || '').toLowerCase() === currentUser.username.toLowerCase()).length;
  }, [leads, currentUser]);
  const countMeetings = useMemo(() => leads.filter(l => l.stage === 'Meeting Scheduled' || l.stage === 'Qualified').length, [leads]);
  const countWon = useMemo(() => leads.filter(l => l.stage === 'Won').length, [leads]);
  const totalPipelineValue = useMemo(() => leads.reduce((acc, l) => acc + (l.value || 10000), 0), [leads]);

  // Primary Segment Filter
  const segmentFiltered = useMemo(() => {
    if (filterMode === 'radar-fresh') return leads.filter(l => isRadarLead(l));
    if (filterMode === 'no-website') return leads.filter(l => !l.website || l.website.trim() === '');
    if (filterMode === 'has-website') return leads.filter(l => Boolean(l.website && l.website.trim().length > 3));
    if (filterMode === 'my-leads') {
      if (!currentUser) return leads;
      return leads.filter(l => (l.assignedTo || '').toLowerCase() === currentUser.username.toLowerCase());
    }
    if (filterMode === 'meetings') return leads.filter(l => l.stage === 'Meeting Scheduled' || l.stage === 'Qualified');
    if (filterMode === 'won') return leads.filter(l => l.stage === 'Won');
    return leads;
  }, [leads, filterMode, currentUser]);

  // Search & Secondary Filter
  const displayedLeads = useMemo(() => {
    return segmentFiltered.filter(l => {
      const q = search.toLowerCase().trim();
      const matchesSearch = !q || 
        (l.company || '').toLowerCase().includes(q) || 
        (l.contactPerson || '').toLowerCase().includes(q) ||
        (l.phone || '').includes(q) ||
        (l.city || '').toLowerCase().includes(q) ||
        (l.industry || '').toLowerCase().includes(q);

      const matchesCity = cityFilter === 'All' || (l.city || '') === cityFilter;
      const matchesIndustry = industryFilter === 'All' || (l.industry || '') === industryFilter;
      const matchesRep = repFilter === 'All' || (l.assignedTo || '').toLowerCase() === repFilter.toLowerCase();

      return matchesSearch && matchesCity && matchesIndustry && matchesRep;
    });
  }, [segmentFiltered, search, cityFilter, industryFilter, repFilter]);

  const paginatedLeads = useMemo(() => {
    return displayedLeads.slice(0, visibleCount);
  }, [displayedLeads, visibleCount]);

  // AUTO-CLAIM CALLING WORKFLOW
  const handleInitiateCall = (lead: Lead) => {
    const callerUsername = currentUser?.username || 'swaroop';
    
    // 1. Auto-claim lead to caller
    assignLead(lead.id, callerUsername);

    // 2. Advance to Contacted if New
    if (lead.stage === 'New') {
      updateLeadStage(lead.id, 'Contacted');
    }

    // 3. Launch dialer safely via temporary anchor
    const cleanPhone = (lead.phone || '').replace(/[^0-9+]/g, '');
    if (cleanPhone) {
      try {
        const link = document.createElement('a');
        link.href = `tel:${cleanPhone}`;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } catch (e) {
        // Fallback
        window.location.href = `tel:${cleanPhone}`;
      }
    }

    // 4. Open 1-tap Call Outcome Logger sheet
    setActiveCallLead({
      ...lead,
      assignedTo: callerUsername,
      stage: lead.stage === 'New' ? 'Contacted' : lead.stage
    });
    setSelectedOutcome('interested');
    setCallNote('');
    setOutcomeSavedSuccess(false);
    setCallModalOpen(true);
  };

  // WhatsApp Outreach (claims lead & launches WhatsApp pitch)
  const handleInitiateWhatsApp = (lead: Lead) => {
    const callerUsername = currentUser?.username || 'swaroop';
    assignLead(lead.id, callerUsername);
    if (lead.stage === 'New') {
      updateLeadStage(lead.id, 'Contacted');
    }
    const url = getWhatsAppUrl(lead);
    window.open(url, '_blank', 'noreferrer');
  };

  // Submit Call Outcome
  const handleSaveCallOutcome = () => {
    if (!activeCallLead) return;
    setIsSavingOutcome(true);

    let targetStage: LeadStage = 'Contacted';
    if (selectedOutcome === 'interested') targetStage = 'Meeting Scheduled';
    else if (selectedOutcome === 'callback') targetStage = 'Contacted';
    else if (selectedOutcome === 'no-answer') targetStage = 'Contacted';
    else if (selectedOutcome === 'rejected') targetStage = 'Lost';

    recordCallOutcome(
      activeCallLead.id,
      selectedOutcome,
      callNote.trim() || undefined,
      targetStage
    );

    setIsSavingOutcome(false);
    setOutcomeSavedSuccess(true);
    setTimeout(() => {
      setCallModalOpen(false);
      setActiveCallLead(null);
      setOutcomeSavedSuccess(false);
    }, 700);
  };

  // Inspector Modal
  const openInspector = (lead: Lead) => {
    setDetailLead(lead);
    setInspectorNotes(lead.notes || '');
    setInspectorFollowUp(lead.nextFollowUp || '');
    setInspectorSaved(false);
  };

  const handleSaveInspector = () => {
    if (!detailLead) return;
    updateLeadNotes(detailLead.id, inspectorNotes, inspectorFollowUp);
    setDetailLead({ ...detailLead, notes: inspectorNotes, nextFollowUp: inspectorFollowUp });
    setInspectorSaved(true);
    setTimeout(() => setInspectorSaved(false), 2000);
  };

  const handleDeleteLead = (id: string) => {
    if (!isSuperadmin) return;
    if (window.confirm('Are you sure you want to permanently delete this lead?')) {
      deleteLead(id);
      if (detailLead?.id === id) setDetailLead(null);
    }
  };

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadForm.company) return;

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
    if (displayedLeads.length === 0) return;
    const headers = ['Company', 'Contact Person', 'Phone', 'City', 'Industry', 'Website', 'Stage', 'Value', 'Assigned Rep', 'Notes'];
    const rows = displayedLeads.map(l => [
      `"${l.company}"`, `"${l.contactPerson}"`, `"${l.phone}"`, `"${l.city}"`, `"${l.industry}"`,
      `"${l.website || ''}"`, `"${l.stage}"`, l.value, `"${l.assignedTo || 'swaroop'}"`, `"${l.notes || ''}"`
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

  return (
    <div className="space-y-5 max-w-7xl mx-auto w-full pb-24 md:pb-10 font-sans">
      
      {/* 1. PCL ERP INSPIRED FROSTED MASTER BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-white/90 backdrop-blur-2xl border border-slate-200/90 p-5 sm:p-7 shadow-sm">
        {/* Subtle ambient gradient glows */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl bg-blue-50 border border-blue-200/80 text-blue-600 flex items-center justify-center shrink-0 shadow-xs">
              <Building2 className="w-7 h-7 sm:w-8 sm:h-8 text-blue-600" />
            </div>
            
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-blue-600">
                  PROSPECT REGISTRY / COMMERCIAL PIPELINE
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 border border-emerald-200 text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Direct Radar Sync Live
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Active Commercial Outreach
              </h1>
              <p className="text-xs text-slate-500 max-w-xl">
                Tap <b>Call Now</b> to auto-claim any prospect, initiate the call, and record outcomes with 1 tap. Deeply synchronized with SMB Radar.
              </p>
            </div>
          </div>

          {/* Quick Header Actions */}
          <div className="flex flex-wrap items-center gap-2 pt-2 md:pt-0">
            {/* Direct Sync Button: Jump to Scraper with current filters */}
            <Link
              to={`/radar?industry=${encodeURIComponent(industryFilter !== 'All' ? industryFilter : '')}&city=${encodeURIComponent(cityFilter !== 'All' ? cityFilter : '')}`}
              className="px-3.5 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all active:scale-98"
              title="Launch SMB Radar for targeted discovery"
            >
              <Compass className="w-4 h-4" />
              <span>Launch SMB Radar</span>
              <span className="hidden sm:inline text-[10px] bg-white/20 px-1.5 py-0.5 rounded-md font-semibold">Discovery</span>
            </Link>

            <button
              onClick={handleRefresh}
              disabled={isRefreshing || isLoadingCloud}
              className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs"
              title="Sync latest from Supabase PostgreSQL"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing || isLoadingCloud ? 'animate-spin text-blue-600' : 'text-slate-400'}`} />
              <span className="hidden sm:inline">Sync Cloud</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <Download className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Export</span>
            </button>

            <button
              onClick={() => setOpenAddModal(true)}
              className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-xs active:scale-98"
            >
              <Plus className="w-4 h-4" />
              <span>Add Lead</span>
            </button>
          </div>
        </div>

        {/* Tactical Metric Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 pt-5 border-t border-slate-100">
          <div className="p-3 rounded-2xl bg-slate-50/80 border border-slate-200/60">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">Total Pipeline Value</span>
            <span className="text-lg sm:text-xl font-extrabold text-slate-900 font-numeric block mt-0.5">
              ₹{(totalPipelineValue / 100000).toFixed(1)}L
            </span>
            <span className="text-[10px] text-slate-500 font-medium">{leads.length} accounts indexed</span>
          </div>

          <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200/60">
            <span className="text-[10px] uppercase font-bold text-amber-700 tracking-wider block flex items-center gap-1">
              <Flame className="w-3 h-3 text-amber-500" /> Needs Website
            </span>
            <span className="text-lg sm:text-xl font-extrabold text-amber-900 font-numeric block mt-0.5">
              {countNoWebsite}
            </span>
            <span className="text-[10px] text-amber-700 font-medium">₹10K package targets</span>
          </div>

          <div className="p-3 rounded-2xl bg-blue-50/60 border border-blue-200/60">
            <span className="text-[10px] uppercase font-bold text-blue-700 tracking-wider block flex items-center gap-1">
              <Compass className="w-3 h-3 text-blue-500" /> Radar Fresh
            </span>
            <span className="text-lg sm:text-xl font-extrabold text-blue-900 font-numeric block mt-0.5">
              {countRadarFresh}
            </span>
            <span className="text-[10px] text-blue-700 font-medium">Ready for first outreach</span>
          </div>

          <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-200/60">
            <span className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider block flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Demos & Won
            </span>
            <span className="text-lg sm:text-xl font-extrabold text-emerald-900 font-numeric block mt-0.5">
              {countMeetings + countWon}
            </span>
            <span className="text-[10px] text-emerald-700 font-medium">{countWon} won deals</span>
          </div>
        </div>
      </div>

      {/* 2. TOOLBAR WITH SEGMENT TABS & VIEW SWITCHER */}
      <div className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          
          {/* Segment Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
            <button
              onClick={() => { setFilterMode('all'); setVisibleCount(30); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                filterMode === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              All Accounts ({leads.length})
            </button>

            <button
              onClick={() => { setFilterMode('radar-fresh'); setVisibleCount(30); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                filterMode === 'radar-fresh'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-blue-50/80 border border-blue-200/80 text-blue-700 hover:bg-blue-100'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Radar Fresh ({countRadarFresh})</span>
            </button>

            <button
              onClick={() => { setFilterMode('no-website'); setVisibleCount(30); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                filterMode === 'no-website'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50/80 border border-amber-200/80 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              <span>Needs Web ({countNoWebsite})</span>
            </button>

            <button
              onClick={() => { setFilterMode('has-website'); setVisibleCount(30); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                filterMode === 'has-website'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>Has Web ({countHasWebsite})</span>
            </button>

            {currentUser && (
              <button
                onClick={() => { setFilterMode('my-leads'); setVisibleCount(30); }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  filterMode === 'my-leads'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <User className="w-3.5 h-3.5 text-indigo-500" />
                <span>My Claims ({countMyLeads})</span>
              </button>
            )}

            <button
              onClick={() => { setFilterMode('meetings'); setVisibleCount(30); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                filterMode === 'meetings'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-purple-500" />
              <span>Demos ({countMeetings})</span>
            </button>

            <button
              onClick={() => { setFilterMode('won'); setVisibleCount(30); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                filterMode === 'won'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200/80 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>Won Deals ({countWon})</span>
            </button>
          </div>

          {/* Search, Filter Popover & 3 View Modes */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search practice, doctor, city..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setVisibleCount(30); }}
                className="w-full pl-8 pr-7 py-2 bg-white border border-slate-200/90 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors shadow-2xs font-medium"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3 py-2 border rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs ${
                showFilters || cityFilter !== 'All' || industryFilter !== 'All' || repFilter !== 'All'
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-slate-200/90 text-slate-600 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Filter</span>
            </button>

            {/* 3 View Modes */}
            <div className="flex items-center bg-white border border-slate-200/90 rounded-xl p-0.5 shadow-2xs shrink-0">
              <button
                onClick={() => setViewMode('cards')}
                className={`p-2 rounded-lg text-xs transition-colors flex items-center gap-1 ${
                  viewMode === 'cards' 
                    ? 'bg-slate-900 text-white font-bold shadow-xs' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Cards view (PCL ERP 3XL cards)"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden md:inline text-[11px] font-bold">Cards</span>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg text-xs transition-colors flex items-center gap-1 ${
                  viewMode === 'table' 
                    ? 'bg-slate-900 text-white font-bold shadow-xs' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="High-density table view"
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden md:inline text-[11px] font-bold">Table</span>
              </button>
              <button
                onClick={() => setViewMode('board')}
                className={`p-2 rounded-lg text-xs transition-colors flex items-center gap-1 ${
                  viewMode === 'board' 
                    ? 'bg-slate-900 text-white font-bold shadow-xs' 
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                title="Pipeline Kanban board"
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span className="hidden md:inline text-[11px] font-bold">Board</span>
              </button>
            </div>
          </div>
        </div>

        {/* Expandable Refine Popover */}
        {showFilters && (
          <div className="p-3.5 bg-white border border-slate-200/90 rounded-2xl flex flex-wrap items-center gap-2.5 text-xs shadow-sm animate-fade-in">
            <span className="font-bold text-slate-500 uppercase text-[10px] tracking-wider">Refine:</span>
            
            <select
              value={cityFilter}
              onChange={(e) => { setCityFilter(e.target.value); setVisibleCount(30); }}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none"
            >
              <option value="All">All Cities ({cities.length - 1})</option>
              {cities.filter(c => c !== 'All').map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={industryFilter}
              onChange={(e) => { setIndustryFilter(e.target.value); setVisibleCount(30); }}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none max-w-[220px] truncate"
            >
              <option value="All">All Industries ({industries.length - 1})</option>
              {industries.filter(i => i !== 'All').map(i => (
                <option key={i} value={i}>{i}</option>
              ))}
            </select>

            <select
              value={repFilter}
              onChange={(e) => { setRepFilter(e.target.value); setVisibleCount(30); }}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-blue-700 font-bold focus:outline-none capitalize"
            >
              <option value="All">All Team Claims</option>
              {TEAM_MEMBERS.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>

            {(cityFilter !== 'All' || industryFilter !== 'All' || repFilter !== 'All') && (
              <button
                onClick={() => { setCityFilter('All'); setIndustryFilter('All'); setRepFilter('All'); }}
                className="text-xs text-blue-600 hover:underline font-bold ml-auto"
              >
                Reset filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3. VIEW MODE 1: PCL ERP INSPIRED 3XL CARDS GRID (DEFAULT) */}
      {viewMode === 'cards' && (
        <div className="space-y-4">
          {displayedLeads.length === 0 ? (
            <div className="py-16 text-center space-y-3 bg-white/70 backdrop-blur-md border border-dashed border-slate-200 rounded-3xl p-8 max-w-lg mx-auto">
              <Compass className="w-10 h-10 text-blue-500 mx-auto animate-pulse" />
              <h3 className="text-base font-bold text-slate-900">No Prospects in this Segment</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No matching leads found for {industryFilter !== 'All' ? industryFilter : 'this criteria'} in {cityFilter !== 'All' ? cityFilter : 'your region'}.
                Launch SMB Radar to discover verified commercial offices and law chambers in real-time.
              </p>
              <Link
                to={`/radar?industry=${encodeURIComponent(industryFilter !== 'All' ? industryFilter : '')}&city=${encodeURIComponent(cityFilter !== 'All' ? cityFilter : '')}`}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all"
              >
                <Compass className="w-4 h-4" />
                <span>Launch SMB Radar Discovery</span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedLeads.map((lead) => {
                const hasWeb = Boolean(lead.website && lead.website.trim().length > 3);
                const fromRadar = isRadarLead(lead);
                const isClaimedByMe = currentUser && (lead.assignedTo || '').toLowerCase() === currentUser.username.toLowerCase();
                const cleanPhone = (lead.phone || '').split('/')[0].replace(/[^0-9+]/g, '');

                return (
                  <div
                    key={lead.id}
                    onClick={() => openInspector(lead)}
                    className="group bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 cursor-pointer relative"
                  >
                    {/* Top Identity Block */}
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 border border-blue-200/80 text-blue-700 font-extrabold text-sm flex items-center justify-center shrink-0 shadow-2xs">
                            {(lead.company || 'P').charAt(0).toUpperCase()}
                          </div>
                          
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-slate-900 text-sm leading-snug truncate group-hover:text-blue-600 transition-colors">
                              {lead.company}
                            </h3>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {lead.city} · {lead.industry}
                            </p>
                          </div>
                        </div>

                        {/* Status Badges */}
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          {hasWeb ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-700 flex items-center gap-1 border border-slate-200">
                              <Globe className="w-2.5 h-2.5 text-slate-500" /> Has Web
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200/90 flex items-center gap-1">
                              <Flame className="w-2.5 h-2.5 text-amber-500" /> Needs Web 🔥
                            </span>
                          )}

                          {fromRadar && (
                            <span className="px-2 py-0.5 rounded-md text-[9px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                              <Compass className="w-2.5 h-2.5" /> Radar Verified
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Middle Details Grid */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                        <div className="p-2 rounded-xl bg-slate-50/70 border border-slate-100">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Decision Maker</span>
                          <span className="font-bold text-slate-800 truncate block mt-0.5">
                            {lead.contactPerson || 'Decision Maker'}
                          </span>
                        </div>

                        <div className="p-2 rounded-xl bg-slate-50/70 border border-slate-100">
                          <span className="text-[9px] uppercase font-bold text-slate-400 block tracking-wider">Target Retainer</span>
                          <span className="font-extrabold text-slate-900 font-numeric block mt-0.5">
                            ₹{(lead.value || 10000).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      {/* Pitch Angle Hook Card */}
                      <div className="p-2.5 rounded-xl bg-blue-50/40 border border-blue-100 text-xs text-slate-700 space-y-0.5">
                        <span className="text-[9px] uppercase font-black text-blue-600 tracking-wider block">Pitch Angle</span>
                        <p className="font-medium italic line-clamp-2 text-slate-600 text-[11px]">
                          "{lead.nextFollowUp || 'Pitch High-Converting Appointment & Web Presence'}"
                        </p>
                      </div>

                      {/* Stage & Claim Status */}
                      <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={lead.stage}
                          onChange={(e) => updateLeadStage(lead.id, e.target.value as LeadStage)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border focus:outline-none cursor-pointer ${STAGE_STYLES[lead.stage] || 'bg-slate-50 text-slate-700'}`}
                        >
                          {STAGES.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>

                        <span className={`text-[11px] font-bold capitalize ${
                          isClaimedByMe 
                            ? 'text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200' 
                            : 'text-slate-500'
                        }`}>
                          {isClaimedByMe ? 'Claimed by You' : `Claimed: ${lead.assignedTo || 'Unclaimed'}`}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Tactile Action Buttons (Call Now with Auto-Claim + WhatsApp) */}
                    <div className="pt-2 border-t border-slate-100 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => handleInitiateCall(lead)}
                        className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition-all"
                        title="Call Now (auto-claims lead & opens outcome sheet)"
                      >
                        <Phone className="w-4 h-4" />
                        <span>CALL NOW</span>
                      </button>

                      <button
                        onClick={() => handleInitiateWhatsApp(lead)}
                        className="flex-1 py-2.5 px-3 bg-[#25D366] hover:bg-[#1EBE5D] active:scale-98 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition-all"
                        title="WhatsApp Pitch (auto-claims lead & sends pitch)"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>WHATSAPP</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Load More Pagination */}
          {displayedLeads.length > visibleCount && (
            <div className="text-center pt-4">
              <button
                onClick={() => setVisibleCount(prev => prev + 30)}
                className="px-6 py-2.5 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-2xl text-xs font-bold text-slate-700 shadow-2xs transition-colors"
              >
                Load Next 30 Accounts (Showing {visibleCount} of {displayedLeads.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. VIEW MODE 2: HIGH-CLARITY TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50/75 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4 font-bold">Account / Practice</th>
                    <th className="py-3 px-3 font-bold">Decision Maker</th>
                    <th className="py-3 px-3 font-bold">Direct Phone</th>
                    <th className="py-3 px-3 font-bold">Location</th>
                    <th className="py-3 px-3 font-bold">Web Presence</th>
                    <th className="py-3 px-3 font-bold">Stage</th>
                    <th className="py-3 px-3 font-bold">Claimed Rep</th>
                    <th className="py-3 px-4 text-right font-bold">1-Tap Outreach</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedLeads.map((lead) => {
                    const hasWeb = Boolean(lead.website && lead.website.trim().length > 3);
                    const cleanPhone = (lead.phone || '').split('/')[0].replace(/[^0-9+]/g, '');
                    const isClaimedByMe = currentUser && (lead.assignedTo || '').toLowerCase() === currentUser.username.toLowerCase();

                    return (
                      <tr 
                        key={lead.id} 
                        className="hover:bg-slate-50/80 transition-colors group cursor-pointer"
                        onClick={() => openInspector(lead)}
                      >
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors block truncate max-w-[220px]">
                            {lead.company}
                          </span>
                          <span className="text-[11px] text-slate-400 block truncate max-w-[220px]">
                            {lead.industry}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 text-slate-700 font-medium">
                          <span className="truncate block max-w-[140px] font-semibold">{lead.contactPerson || 'Decision Maker'}</span>
                        </td>

                        <td className="py-3.5 px-3 font-semibold text-slate-800 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                          <button 
                            onClick={() => handleInitiateCall(lead)}
                            className="hover:text-emerald-700 flex items-center gap-1.5 text-slate-800 font-bold font-numeric"
                          >
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            {lead.phone}
                          </button>
                        </td>

                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap font-medium">
                          {lead.city}
                        </td>

                        <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                          {hasWeb ? (
                            <a 
                              href={lead.website!.startsWith('http') ? lead.website : `https://${lead.website}`} 
                              target="_blank" 
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                            >
                              <Globe className="w-3 h-3 text-slate-500" /> Web
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              <Flame className="w-3 h-3 text-amber-500" /> Needs Web 🔥
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={lead.stage}
                            onChange={(e) => updateLeadStage(lead.id, e.target.value as LeadStage)}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border focus:outline-none cursor-pointer ${STAGE_STYLES[lead.stage] || 'bg-slate-50 text-slate-700'}`}
                          >
                            {STAGES.map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                          <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize inline-block ${
                            isClaimedByMe 
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' 
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}>
                            {lead.assignedTo || 'Unclaimed'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => handleInitiateCall(lead)}
                              title="Direct Phone Call with Auto-Claim"
                              className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors shadow-2xs font-bold"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleInitiateWhatsApp(lead)}
                              title="Send WhatsApp Pitch with Auto-Claim"
                              className="p-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl transition-colors shadow-2xs font-bold"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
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

          {displayedLeads.length > visibleCount && (
            <div className="text-center pt-2">
              <button
                onClick={() => setVisibleCount(prev => prev + 30)}
                className="px-6 py-2.5 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-2xl text-xs font-bold text-slate-700 shadow-2xs transition-colors"
              >
                Load Next 30 Accounts (Showing {visibleCount} of {displayedLeads.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* 5. VIEW MODE 3: KANBAN PIPELINE BOARD */}
      {viewMode === 'board' && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 overflow-x-auto pb-4">
          {[
            { stage: 'New' as LeadStage, label: 'New Leads', color: 'border-blue-400 bg-blue-50/40 text-blue-800' },
            { stage: 'Contacted' as LeadStage, label: 'Contacted', color: 'border-slate-300 bg-slate-50/50 text-slate-800' },
            { stage: 'Meeting Scheduled' as LeadStage, label: 'Demo / Meeting', color: 'border-purple-400 bg-purple-50/40 text-purple-800' },
            { stage: 'Proposal Sent' as LeadStage, label: 'Proposal Sent', color: 'border-amber-400 bg-amber-50/40 text-amber-800' },
            { stage: 'Won' as LeadStage, label: 'Closed Won', color: 'border-emerald-400 bg-emerald-50/40 text-emerald-800' }
          ].map(({ stage, label, color }) => {
            const columnLeads = displayedLeads.filter(l => l.stage === stage);
            const columnValue = columnLeads.reduce((acc, l) => acc + (l.value || 10000), 0);

            return (
              <div key={stage} className="bg-slate-100/70 rounded-3xl p-3 border border-slate-200/80 flex flex-col min-w-[240px]">
                {/* Column Header */}
                <div className={`p-3 rounded-2xl border ${color} mb-3 flex items-center justify-between`}>
                  <div>
                    <h3 className="font-extrabold text-xs uppercase tracking-wider">{label}</h3>
                    <span className="text-[10px] opacity-75 font-numeric font-bold">₹{(columnValue / 100000).toFixed(1)}L</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-white/80 shadow-2xs">
                    {columnLeads.length}
                  </span>
                </div>

                {/* Column Cards */}
                <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[600px] pr-0.5 no-scrollbar">
                  {columnLeads.length === 0 ? (
                    <div className="p-6 text-center text-[11px] text-slate-400 italic">
                      No accounts in this stage
                    </div>
                  ) : (
                    columnLeads.slice(0, 20).map(lead => (
                      <div
                        key={lead.id}
                        onClick={() => openInspector(lead)}
                        className="bg-white rounded-2xl p-3.5 border border-slate-200/90 shadow-2xs hover:shadow-xs hover:border-blue-300 transition-all cursor-pointer space-y-2.5"
                      >
                        <div>
                          <h4 className="font-bold text-xs text-slate-900 leading-snug truncate">{lead.company}</h4>
                          <p className="text-[10px] text-slate-500 truncate">{lead.city} · {lead.contactPerson}</p>
                        </div>

                        <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                          <span className="font-extrabold text-slate-900 font-numeric">₹{(lead.value || 10000).toLocaleString('en-IN')}</span>
                          {!lead.website ? (
                            <span className="text-[9px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">Needs Web 🔥</span>
                          ) : (
                            <span className="text-[9px] font-bold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">Has Web</span>
                          )}
                        </div>

                        {/* Quick Action footer */}
                        <div className="flex items-center gap-1.5 pt-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => handleInitiateCall(lead)}
                            className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                          >
                            <Phone className="w-3 h-3" /> Call
                          </button>
                          <button
                            onClick={() => handleInitiateWhatsApp(lead)}
                            className="flex-1 py-1.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 transition-colors"
                          >
                            <MessageCircle className="w-3 h-3" /> WhatsApp
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 6. FAST 1-TAP CALL OUTCOME LOGGER MODAL / BOTTOM SHEET */}
      <Dialog.Root open={callModalOpen} onOpenChange={setCallModalOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 animate-fade-in" />
          <Dialog.Content className="fixed bottom-0 left-0 right-0 sm:bottom-auto sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 bg-white rounded-t-3xl sm:rounded-3xl p-6 w-full sm:max-w-md shadow-2xl z-50 border border-slate-200 animate-scale-in">
            {activeCallLead && (
              <div className="space-y-4">
                {/* Modal Header */}
                <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">
                      CALL LOGGED · CLAIMED TO {currentUser?.name || 'YOU'}
                    </span>
                    <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
                      {activeCallLead.company}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">
                      {activeCallLead.contactPerson} · {activeCallLead.phone}
                    </p>
                  </div>
                  <Dialog.Close className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                    <X className="w-5 h-5" />
                  </Dialog.Close>
                </div>

                {/* 1-Tap Outcome Select Buttons */}
                <div className="space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Select Call Result (1-Tap):
                  </span>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedOutcome('interested')}
                      className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all ${
                        selectedOutcome === 'interested'
                          ? 'bg-purple-50 border-purple-400 text-purple-950 ring-2 ring-purple-500/20 shadow-xs'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <Sparkles className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-extrabold text-xs block">Interested!</span>
                        <span className="text-[10px] text-slate-500 block">Move to Meeting Scheduled</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedOutcome('callback')}
                      className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all ${
                        selectedOutcome === 'callback'
                          ? 'bg-amber-50 border-amber-400 text-amber-950 ring-2 ring-amber-500/20 shadow-xs'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-extrabold text-xs block">Call Back Later</span>
                        <span className="text-[10px] text-slate-500 block">Prospect requested callback</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedOutcome('no-answer')}
                      className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all ${
                        selectedOutcome === 'no-answer'
                          ? 'bg-slate-100 border-slate-400 text-slate-950 ring-2 ring-slate-400/20 shadow-xs'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <PhoneMissed className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-extrabold text-xs block">No Answer</span>
                        <span className="text-[10px] text-slate-500 block">Ringing / Busy / Switched off</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedOutcome('rejected')}
                      className={`p-3 rounded-2xl border text-left flex items-start gap-2.5 transition-all ${
                        selectedOutcome === 'rejected'
                          ? 'bg-rose-50 border-rose-400 text-rose-950 ring-2 ring-rose-500/20 shadow-xs'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <PhoneOff className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-extrabold text-xs block">Rejected</span>
                        <span className="text-[10px] text-slate-500 block">Not interested / Close to Lost</span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Optional Note Field */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Quick Call Note (Optional):
                  </span>
                  <input
                    type="text"
                    placeholder="e.g. Discussed advocate showcase portal, wants quote on WhatsApp"
                    value={callNote}
                    onChange={(e) => setCallNote(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 text-xs focus:outline-none focus:border-blue-500 font-medium"
                  />
                </div>

                {/* Save Outcome Action */}
                <div className="pt-2">
                  <button
                    onClick={handleSaveCallOutcome}
                    disabled={isSavingOutcome}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 active:scale-98 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition-all"
                  >
                    {outcomeSavedSuccess ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>Outcome Saved & Synced!</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>Save & Log Outcome</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* 7. QUICK PROSPECT INSPECTOR & NOTES MODAL */}
      <Dialog.Root open={Boolean(detailLead)} onOpenChange={(open) => !open && setDetailLead(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 animate-fade-in" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-3xl p-6 w-[92vw] max-w-lg shadow-2xl z-50 border border-slate-200 animate-scale-in">
            {detailLead && (
              <div className="space-y-4 text-xs">
                <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">{detailLead.company}</h2>
                    <p className="text-slate-500 mt-0.5">{detailLead.city} · {detailLead.industry}</p>
                  </div>
                  <Dialog.Close className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                    <X className="w-5 h-5" />
                  </Dialog.Close>
                </div>

                <div className="grid grid-cols-2 gap-3 py-1">
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Decision Maker</span>
                    <span className="font-bold text-slate-900 text-sm">{detailLead.contactPerson || 'Decision Maker'}</span>
                  </div>
                  <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Target Retainer</span>
                    <span className="font-extrabold text-slate-900 text-sm font-numeric">₹{(detailLead.value || 10000).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {/* Inline Call Notes & Follow-up */}
                <div className="space-y-2 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Call Notes & Log</span>
                    {inspectorSaved && <span className="text-emerald-600 font-bold text-[11px] flex items-center gap-1"><Check className="w-3 h-3" /> Saved</span>}
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Log prospect discussion, requirements, callback time..."
                    value={inspectorNotes}
                    onChange={(e) => setInspectorNotes(e.target.value)}
                    className="w-full p-3 rounded-2xl border border-slate-200 bg-slate-50 text-slate-900 text-xs focus:outline-none focus:border-blue-500 font-medium"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Follow-up hook (e.g. Call Friday at 4 PM for Demo)"
                      value={inspectorFollowUp}
                      onChange={(e) => setInspectorFollowUp(e.target.value)}
                      className="flex-1 p-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800"
                    />
                    <button
                      onClick={handleSaveInspector}
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs flex items-center gap-1 transition-colors"
                    >
                      <Save className="w-3.5 h-3.5" /> Save Note
                    </button>
                  </div>
                </div>

                {/* Account Details & Settings */}
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700">Phone:</span>
                    <span className="font-extrabold text-slate-900 text-xs font-numeric">{detailLead.phone}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700">Stage:</span>
                    <select
                      value={detailLead.stage}
                      onChange={(e) => {
                        const newStage = e.target.value as LeadStage;
                        updateLeadStage(detailLead.id, newStage);
                        setDetailLead({ ...detailLead, stage: newStage });
                      }}
                      className="px-3 py-1 rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
                    >
                      {STAGES.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-700">Claimed By:</span>
                    <select
                      value={detailLead.assignedTo || 'swaroop'}
                      onChange={(e) => {
                        const newRep = e.target.value;
                        assignLead(detailLead.id, newRep);
                        setDetailLead({ ...detailLead, assignedTo: newRep });
                      }}
                      className="px-3 py-1 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 capitalize"
                    >
                      {TEAM_MEMBERS.map(m => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Outreach Action Triggers */}
                <div className="pt-3 border-t border-slate-100 flex gap-2">
                  <button
                    onClick={() => {
                      const tgt = detailLead;
                      setDetailLead(null);
                      handleInitiateCall(tgt);
                    }}
                    className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-2xl text-center flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Phone className="w-4 h-4" /> Call Now
                  </button>

                  <button
                    onClick={() => {
                      const tgt = detailLead;
                      setDetailLead(null);
                      handleInitiateWhatsApp(tgt);
                    }}
                    className="flex-1 py-3 bg-[#25D366] hover:bg-[#1EBE5D] text-white font-extrabold rounded-2xl text-center flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <MessageCircle className="w-4 h-4" /> WhatsApp
                  </button>

                  {isSuperadmin && (
                    <button
                      onClick={() => handleDeleteLead(detailLead.id)}
                      title="Permanently Delete Lead (Superadmin)"
                      className="p-3 rounded-2xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* 8. MANUAL ADD PROSPECT MODAL */}
      <Dialog.Root open={openAddModal} onOpenChange={setOpenAddModal}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 animate-fade-in" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white rounded-3xl p-6 w-[92vw] max-w-lg shadow-2xl z-50 border border-slate-200 animate-scale-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <Dialog.Title className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600" /> New Commercial Prospect
              </Dialog.Title>
              <Dialog.Close className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </Dialog.Close>
            </div>

            <form onSubmit={handleCreateLead} className="space-y-3 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Company / Practice Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bangalore Juris Advocates & Partners"
                  value={newLeadForm.company}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, company: e.target.value })}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none font-medium text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Decision Maker</label>
                  <input
                    type="text"
                    placeholder="e.g. Adv. Rajesh Iyer"
                    value={newLeadForm.contactPerson}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={newLeadForm.phone}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none font-medium text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">City / Location</label>
                  <input
                    type="text"
                    placeholder="Bangalore, Mumbai..."
                    value={newLeadForm.city}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, city: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none font-medium text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Industry</label>
                  <select
                    value={newLeadForm.industry}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, industry: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none font-medium text-slate-900"
                  >
                    <option value="Legal & Law Chambers">Legal & Law Chambers</option>
                    <option value="Dental & Medical Clinics">Dental & Medical Clinics</option>
                    <option value="Architecture & Interior Design">Architecture & Interior Design</option>
                    <option value="Chartered Accountants & Tax">Chartered Accountants & Tax</option>
                    <option value="Real Estate Agencies">Real Estate Agencies</option>
                    <option value="Fitness & Wellness Studios">Fitness & Wellness Studios</option>
                    <option value="Cafes & Specialty Dining">Cafes & Specialty Dining</option>
                    <option value="Creative & Tech Studios">Creative & Tech Studios</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Existing Website (Leave empty if none)</label>
                <input
                  type="text"
                  placeholder="https://example.com (or leave empty)"
                  value={newLeadForm.website}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, website: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none font-medium text-slate-900"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setOpenAddModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs transition-colors"
                >
                  Save Prospect
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

    </div>
  );
}

export default LeadsPage;
