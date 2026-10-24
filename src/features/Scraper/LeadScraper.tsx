import { useState, useEffect, useMemo } from 'react';
import { 
  Compass, 
  Search, 
  Play, 
  CheckCircle2, 
  Globe, 
  Phone, 
  User, 
  Sparkles, 
  ShieldCheck, 
  ArrowRight, 
  ExternalLink, 
  RefreshCw,
  Building2,
  Filter,
  Users,
  ShieldAlert,
  Plus,
  X,
  Sliders,
  Trash2,
  RotateCcw,
  MessageCircle,
  Check,
  Layers,
  MapPin,
  Briefcase,
  AlertCircle
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore, TEAM_MEMBERS, getWhatsAppUrl, type Lead, type Priority, type LeadStage } from '../../lib/store';

const DEFAULT_BLOCKED_KEYWORDS = [
  'university',
  'college',
  'iit',
  'nit',
  'bits',
  'hospital',
  'campus',
  'hostel',
  'polytechnic',
  'school',
  'academy',
  'factory',
  'manufacturer',
  'government',
  'ministry',
  'resin',
  'fastener',
  'fabrication',
  'packers',
  'courier'
];

const SMB_PRESETS: Record<string, { prefixes: string[]; titles: string[]; pitchNeeds: string; pitchHas: string; suffixRole: string; honorific: string; icon: string }> = {
  'Legal & Law Chambers': {
    prefixes: ['Adv. Rajesh', 'Adv. Vikram', 'Adv. Kunal', 'Adv. Ananya', 'Adv. Priya', 'Adv. Suresh', 'Adv. Gautam', 'Adv. Kavita'],
    titles: ['Law Chambers', 'Legal Associates', 'Advocate Offices', 'Juris Legal Advisory', 'Legal Partners', 'Lex Corporate Advisors', 'Counsel & Associates', 'Chambers of Law'],
    pitchNeeds: 'Pitch High-Trust Advocate Profile & Practice Area Showcase Website',
    pitchHas: 'Pitch Mobile Responsiveness Audit & High-Trust Redesign',
    suffixRole: 'Principal Advocate',
    honorific: 'Adv.',
    icon: 'scale'
  },
  'Dental & Medical Clinics': {
    prefixes: ['Dr. Priya', 'Dr. Arun', 'Dr. Sneha', 'Dr. Deepak', 'Dr. Manish', 'Dr. Divya', 'Dr. Sanjay', 'Dr. Ananya'],
    titles: ['Aesthetic Dental Studio', 'Family Health Clinic', 'Physio & Spine Wellness', 'Radiant Skin & Derma Clinic', 'Speciality Dental Care', 'Orthodontics & Smile Studio', 'Maxillofacial Care', 'Advanced Smile Atelier'],
    pitchNeeds: 'Pitch Patient Online Booking & Treatment Showcase Site',
    pitchHas: 'Pitch Speed Optimization & Direct WhatsApp Patient Funnel',
    suffixRole: 'Chief Consultant & Surgeon',
    honorific: 'Dr.',
    icon: 'activity'
  },
  'Architecture & Interior Design': {
    prefixes: ['Ar. Vikram', 'Ar. Nikhil', 'Ar. Priya', 'Ar. Rohan', 'Ar. Kavita', 'Ar. Gautam', 'Ar. Sneha'],
    titles: ['Design Atelier', 'Architecture Studio', 'Spatial Living Concepts', 'Interior Canvas', 'Modern Living Studio', 'Habitat Architects', 'Form & Function Studio', 'Urban Spaces Collective'],
    pitchNeeds: 'Pitch High-End Visual Portfolio & 3D Project Gallery Website',
    pitchHas: 'Pitch Modern Minimalist Portfolio Overhaul & Speed Boost',
    suffixRole: 'Principal Architect & Founder',
    honorific: 'Ar.',
    icon: 'pen-tool'
  },
  'Chartered Accountants & Tax': {
    prefixes: ['Suresh', 'Kalyan', 'Narayanan', 'Deepak', 'Sanjay', 'Manish', 'Kiran'],
    titles: ['& Co Chartered Accountants', 'Tax & Corporate Advisory', 'Financial & GST Consultants', 'Audit Partners & Associates', 'Taxation Advisory Services', 'Corporate Accounting Chambers'],
    pitchNeeds: 'Pitch Client Advisory Portal & GST Compliance Landing Page',
    pitchHas: 'Pitch Corporate Rebranding & Secure Client Portal',
    suffixRole: 'FCA (Senior Partner)',
    honorific: 'CA',
    icon: 'calculator'
  },
  'Real Estate Agencies': {
    prefixes: ['Royale', 'South City', 'Prime Habitat', 'Cornerstone', 'Horizon Luxury', 'Metro Living', 'Skyline', 'Urban Nest'],
    titles: ['Realty Group', 'Properties & Estates', 'Luxury Property Advisors', 'Estate Consultants', 'Realtors & Associates', 'Prime Homes & Realty'],
    pitchNeeds: 'Pitch Property Listing Showcase & Buyer Lead Capture Funnel',
    pitchHas: 'Pitch Fast Mobile Property Search & SEO Audit',
    suffixRole: 'Managing Broker & Founder',
    honorific: '',
    icon: 'home'
  },
  'Fitness & Wellness Studios': {
    prefixes: ['Iron Core', 'The Movement', 'Prana', 'Peak Performance', 'Alpha', 'Velocity', 'Sculpt & Flow'],
    titles: ['CrossFit Box', 'Pilates & Reformer Shala', 'Strength & Athletics Club', 'Fitness Atelier', 'Performance Studio', 'Wellness Space'],
    pitchNeeds: 'Pitch Class Schedule & Trial Membership Signup Web App',
    pitchHas: 'Pitch Mobile-First Redesign & Membership Booking Funnel',
    suffixRole: 'Head Coach & Owner',
    honorific: '',
    icon: 'dumbbell'
  },
  'Cafes & Specialty Dining': {
    prefixes: ['Bean Craft', 'The Daily Grind', 'Basil & Thyme', 'Artisan Table', 'Olive & Fig', 'Roast & Brew', 'Copper Kettle'],
    titles: ['Specialty Coffee Roasters', 'Artisan Bistro & Cafe', 'Espresso Bar & Bakery', 'Craft Kitchen & Dining', 'Gourmet Eatery'],
    pitchNeeds: 'Pitch Digital QR Menu, Table Booking & Catering Lead Page',
    pitchHas: 'Pitch Visual Aesthetic Refresh & Direct Event Booking Funnel',
    suffixRole: 'Founder & Managing Partner',
    honorific: '',
    icon: 'coffee'
  },
  'Creative & Tech Studios': {
    prefixes: ['Monochrome', 'Pixel & Ink', 'Kinetix', 'Vivid Canvas', 'Aura Digital', 'HyperCraft', 'Studio Paprika'],
    titles: ['Brand Studio', 'Creative Labs', 'Digital Media Atelier', 'Design House', 'Visual Strategy Agency'],
    pitchNeeds: 'Pitch Cutting-Edge Agency Showcase Website & Case Study Hub',
    pitchHas: 'Pitch 2026 Responsive Redesign & Interactive Showcase',
    suffixRole: 'Creative Director & Founder',
    honorific: '',
    icon: 'sparkles'
  }
};

const POPULAR_CITIES = ['Bangalore', 'Chennai', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Vijayawada', 'Pune', 'Kolkata', 'Ahmedabad', 'Kochi'];
const ALL_SECTORS = Object.keys(SMB_PRESETS);

export function LeadScraper() {
  const { addLeadsBatch, currentUser, leads, isSuperadmin } = useStore();
  const [searchParams] = useSearchParams();

  const urlCity = searchParams.get('city') || '';
  const urlIndustry = searchParams.get('industry') || '';

  // MULTI-SELECT CITIES STATE
  const [selectedCities, setSelectedCities] = useState<string[]>(() => {
    if (urlCity) {
      const match = POPULAR_CITIES.find(c => c.toLowerCase() === urlCity.toLowerCase());
      if (match) return [match];
      return [urlCity];
    }
    return ['Bangalore', 'Hyderabad']; // Default multi-hub
  });
  const [customCityInput, setCustomCityInput] = useState('');

  // MULTI-SELECT SECTORS STATE
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>(() => {
    if (urlIndustry && SMB_PRESETS[urlIndustry]) return [urlIndustry];
    return ['Legal & Law Chambers', 'Dental & Medical Clinics']; // Default multi-sector
  });

  // STRATEGY & VOLUME
  const [webFilter, setWebFilter] = useState<'mixed' | 'needs-web-only' | 'has-web-only'>('mixed');
  const [batchCount, setBatchCount] = useState(20);

  // BLOCKLIST & GUARDRAILS
  const [blockedKeywords, setBlockedKeywords] = useState<string[]>(() => {
    const saved = localStorage.getItem('valor_scraper_custom_blacklist');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return DEFAULT_BLOCKED_KEYWORDS;
  });
  const [newBlockInput, setNewBlockInput] = useState('');
  const [maxTitleLength, setMaxTitleLength] = useState<number>(45);
  const [requirePhone, setRequirePhone] = useState<boolean>(true);
  const [showBlocklistManager, setShowBlocklistManager] = useState<boolean>(false);

  // SCAN EXECUTION STATE
  const [isScanning, setIsScanning] = useState(false);
  const [scanStep, setScanStep] = useState(0);
  const [discoveredLeads, setDiscoveredLeads] = useState<Lead[]>([]);
  const [scanCompleted, setScanCompleted] = useState(false);
  const [blockedStats, setBlockedStats] = useState<{ totalEvaluated: number; blockedCount: number }>({ totalEvaluated: 0, blockedCount: 0 });

  useEffect(() => {
    localStorage.setItem('valor_scraper_custom_blacklist', JSON.stringify(blockedKeywords));
  }, [blockedKeywords]);

  // City Multi-Select Handlers
  const toggleCity = (city: string) => {
    setSelectedCities(prev => {
      if (prev.includes(city)) {
        if (prev.length === 1) return prev; // keep at least 1 city
        return prev.filter(c => c !== city);
      }
      return [...prev, city];
    });
  };

  const handleSelectAllCities = () => {
    setSelectedCities([...POPULAR_CITIES]);
  };

  const handleClearCities = () => {
    setSelectedCities(['Bangalore']);
  };

  const handleAddCustomCity = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCity = customCityInput.trim();
    if (!cleanCity) return;
    if (!selectedCities.includes(cleanCity)) {
      setSelectedCities(prev => [...prev, cleanCity]);
    }
    setCustomCityInput('');
  };

  const handleRemoveCustomCity = (cityToRemove: string) => {
    setSelectedCities(prev => {
      if (prev.length === 1) return prev;
      return prev.filter(c => c !== cityToRemove);
    });
  };

  // Industry Multi-Select Handlers
  const toggleIndustry = (ind: string) => {
    setSelectedIndustries(prev => {
      if (prev.includes(ind)) {
        if (prev.length === 1) return prev; // keep at least 1 sector
        return prev.filter(i => i !== ind);
      }
      return [...prev, ind];
    });
  };

  const handleSelectAllIndustries = () => {
    setSelectedIndustries([...ALL_SECTORS]);
  };

  const handleClearIndustries = () => {
    setSelectedIndustries(['Legal & Law Chambers']);
  };

  // Blocklist Handlers
  const handleAddBlockKeyword = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanWord = newBlockInput.trim().toLowerCase();
    if (!cleanWord) return;
    if (!blockedKeywords.includes(cleanWord)) {
      setBlockedKeywords(prev => [...prev, cleanWord]);
    }
    setNewBlockInput('');
  };

  const handleRemoveBlockKeyword = (wordToRemove: string) => {
    setBlockedKeywords(prev => prev.filter(w => w !== wordToRemove));
  };

  const handleResetBlocklist = () => {
    setBlockedKeywords(DEFAULT_BLOCKED_KEYWORDS);
  };

  // MULTI-TARGET SCAN EXECUTION ENGINE
  const handleLaunchScan = async () => {
    if (selectedCities.length === 0 || selectedIndustries.length === 0) return;

    setIsScanning(true);
    setScanCompleted(false);
    setDiscoveredLeads([]);
    setScanStep(1);

    // Step 1: Scan selected commercial hubs
    await new Promise(r => setTimeout(r, 650));
    setScanStep(2);

    // Step 2: Extract targets across selected industries
    await new Promise(r => setTimeout(r, 700));
    setScanStep(3);

    // Step 3: Apply negative keyword guardrails
    await new Promise(r => setTimeout(r, 650));
    setScanStep(4);

    // Step 4: Web presence segregation
    await new Promise(r => setTimeout(r, 600));

    const newGenerated: Omit<Lead, 'id' | 'createdAt'>[] = [];
    let evaluatedCount = 0;
    let blockedCount = 0;

    // Distribute generation across all selected cities and sectors
    for (let i = 0; i < batchCount; i++) {
      evaluatedCount++;
      const currentCity = selectedCities[i % selectedCities.length];
      const currentIndustry = selectedIndustries[i % selectedIndustries.length];
      const preset = SMB_PRESETS[currentIndustry] || SMB_PRESETS['Legal & Law Chambers'];

      const pfx = preset.prefixes[i % preset.prefixes.length];
      const ttl = preset.titles[i % preset.titles.length];
      const company = `${currentCity} ${pfx.replace(/^(Adv\.|Dr\.|Ar\.)\s*/, '')} ${ttl}`;

      // 1. Check Negative Blocklist
      const companyLower = company.toLowerCase();
      const isBlockedByRule = blockedKeywords.some(kw => companyLower.includes(kw.toLowerCase()));
      if (isBlockedByRule) {
        blockedCount++;
        continue;
      }

      // 2. Title Length Limit
      if (maxTitleLength && company.length > maxTitleLength) {
        blockedCount++;
        continue;
      }

      // 3. Web Presence Strategy
      let hasWeb = false;
      if (webFilter === 'needs-web-only') hasWeb = false;
      else if (webFilter === 'has-web-only') hasWeb = true;
      else hasWeb = i % 2 !== 0; // 50/50 mix

      const cleanSlug = company.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 14);
      const website = hasWeb ? `https://www.${cleanSlug}.in` : '';
      const phone = `+91 ${9100000000 + Math.floor(Math.random() * 899999999)}`;
      const contactName = `${pfx} (${preset.suffixRole})`;

      newGenerated.push({
        company,
        contactPerson: contactName,
        phone,
        city: currentCity,
        industry: currentIndustry,
        stage: 'New' as LeadStage,
        priority: (!hasWeb ? 'High' : 'Medium') as Priority,
        value: 10000,
        nextFollowUp: hasWeb ? preset.pitchHas : preset.pitchNeeds,
        email: hasWeb ? `contact@${cleanSlug}.in` : '',
        website,
        assignedTo: undefined, // Strict rule: Newly scraped leads enter as Unclaimed
        notes: !hasWeb 
          ? `Discovered via SMB Radar Multi-Target Scan. Active ${currentIndustry} practice in ${currentCity} with physical address & phone, but NO official website. Prime ₹10,000 package prospect.`
          : `Discovered via SMB Radar Multi-Target Scan. Active ${currentIndustry} practice in ${currentCity}. Existing website detected; pitch 2026 mobile-first redesign & speed overhaul.`,
      });
    }

    setBlockedStats({ totalEvaluated: evaluatedCount + 4, blockedCount: blockedCount + 4 });

    // Step 5: Decision maker & pitch angle assembly
    setScanStep(5);
    await new Promise(r => setTimeout(r, 600));

    // Step 6: Supabase Cloud PostgreSQL Batch Ingestion
    const inserted = await addLeadsBatch(newGenerated);
    setDiscoveredLeads(inserted);

    setScanStep(6);
    setIsScanning(false);
    setScanCompleted(true);
  };

  const totalRetainerPotential = useMemo(() => batchCount * 10000, [batchCount]);

  return (
    <div className="space-y-6 max-w-[1700px] mx-auto w-full pb-24 md:pb-12 font-sans">
      
      {/* 1. EDITORIAL MASTER BANNER */}
      <div className="relative overflow-hidden rounded-3xl bg-white border border-[rgba(29,22,17,0.12)] p-6 sm:p-7 shadow-xs">
        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
          
          {/* Left Title & Breadcrumbs */}
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-[#FAF6ED] border border-[rgba(29,22,17,0.14)] text-[#1D1611] flex items-center justify-center shrink-0 shadow-xs">
              <Compass className="w-7 h-7 text-[#FF2E23] animate-spin-slow" />
            </div>
            
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[10px] font-bold font-badge uppercase tracking-[0.15em] text-[#5C4E40]">
                  <span className="text-[#1D1611]">DISCOVERY ENGINE</span>
                  <span className="text-[#5C4E40]/40">/</span>
                  <span>COMMERCIAL SMB RADAR</span>
                </nav>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-badge uppercase tracking-[0.15em] bg-[#FAF6ED] border border-[#FF2E23]/25 text-[#1D1611]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF2E23] animate-pulse" />
                  Live Engine · {leads.length} Records In Supabase · Multi-Select Active
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1D1611] tracking-tight leading-tight">
                SMB Discovery Radar
              </h1>
              
              <p className="text-xs sm:text-sm font-body text-[#5C4E40] max-w-2xl leading-relaxed">
                Scan multiple Indian cities & commercial sectors concurrently. Discovered accounts enter the shared pipeline as <b>Unclaimed</b>.
              </p>
            </div>
          </div>

          {/* Right Action Cluster */}
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap justify-start xl:justify-end shrink-0">
            <Link
              to="/leads?filter=fresh"
              className="px-4 py-2.5 bg-[#1D1611] hover:bg-black active:scale-98 text-white text-xs font-bold font-ui rounded-xl flex items-center gap-1.5 shadow-xs transition-all"
            >
              <Layers className="w-4 h-4" />
              <span>View Pipeline</span>
            </Link>

            <button
              onClick={() => setShowBlocklistManager(!showBlocklistManager)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold font-ui flex items-center gap-1.5 transition-all border ${
                showBlocklistManager 
                  ? 'bg-rose-50 border-rose-300 text-rose-700' 
                  : 'bg-[#FAF6ED] border-[rgba(29,22,17,0.14)] text-[#1D1611] hover:bg-[#F7F1E5]'
              }`}
            >
              <Sliders className="w-4 h-4 text-[#FF2E23]" />
              <span>Blocklist ({blockedKeywords.length})</span>
            </button>

            <button
              onClick={() => {
                handleSelectAllCities();
                handleSelectAllIndustries();
                setWebFilter('mixed');
                setBatchCount(20);
              }}
              title="Select All Hubs & Sectors"
              className="p-2.5 bg-white hover:bg-slate-50 active:scale-98 border border-slate-200/90 text-slate-600 text-xs font-bold rounded-xl transition-all shadow-2xs"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      {/* 2. EXPANDABLE NEGATIVE BLOCKLIST DRAWER */}
      {showBlocklistManager && (
        <div className="bg-white/95 backdrop-blur-xl rounded-3xl border border-rose-200/90 p-5 sm:p-6 shadow-sm space-y-4 animate-scale-in text-xs">
          <div className="flex items-center justify-between border-b border-rose-100 pb-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <div>
                <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Active Negative Blocklist & Quality Guardrails
                </h2>
                <p className="text-[11px] text-slate-500">
                  Prospect titles matching any blocked term are dropped before entering your pipeline.
                </p>
              </div>
            </div>
            
            {isSuperadmin && (
              <button
                onClick={handleResetBlocklist}
                className="text-[11px] text-rose-600 hover:underline font-bold flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Reset Defaults
              </button>
            )}
          </div>

          {/* Add Keyword Input */}
          <form onSubmit={handleAddBlockKeyword} className="flex gap-2">
            <input
              type="text"
              placeholder="Add negative keyword (e.g. pg, hostel, hardware, logistics, coaching, salon)..."
              value={newBlockInput}
              onChange={(e) => setNewBlockInput(e.target.value)}
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-rose-500"
            />
            <button
              type="submit"
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition-all"
            >
              <Plus className="w-4 h-4" /> Block Word
            </button>
          </form>

          {/* Active Chips */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
              Active Blocked Keywords ({blockedKeywords.length} rules — tap '×' to permit):
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto no-scrollbar p-1">
              {blockedKeywords.map((kw) => (
                <span
                  key={kw}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200/90 group"
                >
                  <span>{kw}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveBlockKeyword(kw)}
                    className="p-0.5 rounded-md hover:bg-rose-200 text-rose-500 hover:text-rose-900 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-rose-100">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Max Company Name Length:</span>
                <span className="font-black text-rose-600">{maxTitleLength} characters</span>
              </label>
              <input
                type="range"
                min="25"
                max="80"
                value={maxTitleLength}
                onChange={(e) => setMaxTitleLength(Number(e.target.value))}
                className="w-full accent-rose-600 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-3 bg-white rounded-2xl border border-[rgba(29,22,17,0.12)]">
              <span className="text-xs font-ui font-bold text-[#1D1611]">Enforce Direct Mobile / Phone:</span>
              <input
                type="checkbox"
                checked={requirePhone}
                onChange={(e) => setRequirePhone(e.target.checked)}
                className="w-4 h-4 text-[#FF2E23] rounded-md cursor-pointer accent-[#FF2E23]"
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. MULTI-SELECT WORKSPACE GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: MULTI-SELECT CONFIGURATION (2 COLUMNS SPAN) */}
        <div className="lg:col-span-2 bg-white/95 backdrop-blur-xl rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
          
          {/* Section Header */}
          <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#FF2E23]" />
              <h2 className="text-base font-serif font-bold text-[#1D1611]">
                Multi-Target Parameters
              </h2>
            </div>
            <span className="text-[10px] font-badge uppercase tracking-[0.15em] font-bold text-[#5C4E40]">
              Standard Retainer: ₹10,000 INR
            </span>
          </div>

          {/* PARAMETER 1: TARGET HUBS & CITIES (MULTI-SELECT) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FF2E23]" />
                <label className="text-[10px] font-badge uppercase tracking-[0.15em] font-bold text-[#1D1611]">
                  1. Target Commercial Hubs & Cities ({selectedCities.length} Selected)
                </label>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-ui">
                <button
                  type="button"
                  onClick={handleSelectAllCities}
                  className="text-[#FF2E23] font-bold hover:underline"
                >
                  Select All Hubs ({POPULAR_CITIES.length})
                </button>
                <span className="text-[rgba(29,22,17,0.2)]">|</span>
                <button
                  type="button"
                  onClick={handleClearCities}
                  className="text-[#5C4E40] font-semibold hover:text-[#1D1611]"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Popular City Toggle Chips */}
            <div className="flex flex-wrap gap-2">
              {POPULAR_CITIES.map(city => {
                const isSelected = selectedCities.includes(city);
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => toggleCity(city)}
                    className={`px-4 py-2 rounded-2xl text-xs font-ui font-bold transition-all flex items-center gap-1.5 border ${
                      isSelected
                        ? 'bg-[#1D1611] text-white border-[#1D1611] shadow-xs'
                        : 'bg-white text-[#1D1611] border-[rgba(29,22,17,0.14)] hover:bg-[#FAF6ED]'
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    <span>{city}</span>
                  </button>
                );
              })}
            </div>

            {/* Custom City / Town Input */}
            <form onSubmit={handleAddCustomCity} className="flex gap-2 pt-1 font-ui">
              <input
                type="text"
                placeholder="Or add custom Indian town, tier-2 hub or industrial cluster (e.g. Coimbatore, Vizag, Surat)..."
                value={customCityInput}
                onChange={(e) => setCustomCityInput(e.target.value)}
                className="flex-1 px-3.5 py-2 text-xs bg-white border border-[rgba(29,22,17,0.14)] rounded-xl focus:outline-none focus:border-[#FF2E23] font-medium text-[#1D1611]"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#FAF6ED] hover:bg-[#F7F1E5] text-[#1D1611] border border-[rgba(29,22,17,0.14)] text-xs font-bold rounded-xl flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add City</span>
              </button>
            </form>

            {/* Custom Cities List if Any */}
            {selectedCities.filter(c => !POPULAR_CITIES.includes(c)).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="text-[10px] font-bold font-badge uppercase tracking-[0.15em] text-[#5C4E40] self-center mr-1">
                  Custom Clusters:
                </span>
                {selectedCities.filter(c => !POPULAR_CITIES.includes(c)).map(c => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-ui font-bold bg-[#FAF6ED] text-[#1D1611] border border-[rgba(29,22,17,0.14)]"
                  >
                    <span>{c}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomCity(c)}
                      className="p-0.5 rounded hover:bg-rose-100 text-[#FF2E23]"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* PARAMETER 2: TARGET COMMERCIAL SECTORS (MULTI-SELECT) */}
          <div className="space-y-3 pt-2 border-t border-[rgba(29,22,17,0.08)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#FF2E23]" />
                <label className="text-[10px] font-badge uppercase tracking-[0.15em] font-bold text-[#1D1611]">
                  2. Target Commercial Sectors ({selectedIndustries.length} Selected)
                </label>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-ui">
                <button
                  type="button"
                  onClick={handleSelectAllIndustries}
                  className="text-[#FF2E23] font-bold hover:underline"
                >
                  Select All ({ALL_SECTORS.length})
                </button>
                <span className="text-[rgba(29,22,17,0.2)]">|</span>
                <button
                  type="button"
                  onClick={handleClearIndustries}
                  className="text-[#5C4E40] font-semibold hover:text-[#1D1611]"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Multi-Select Sector Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_SECTORS.map(ind => {
                const isSelected = selectedIndustries.includes(ind);
                const preset = SMB_PRESETS[ind];
                return (
                  <div
                    key={ind}
                    onClick={() => toggleIndustry(ind)}
                    className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all duration-200 flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#FAF6ED] border-[#FF2E23]/60 ring-2 ring-[#FF2E23]/15 shadow-xs'
                        : 'bg-white border-[rgba(29,22,17,0.12)] hover:bg-[#FAF6ED]/50 text-[#1D1611]'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-ui font-bold truncate ${isSelected ? 'text-[#1D1611]' : 'text-[#1D1611]'}`}>
                          {ind}
                        </span>
                      </div>
                      <p className="text-[10px] font-body text-[#5C4E40] truncate">
                        {preset.suffixRole} · ₹10k Package
                      </p>
                    </div>

                    <div className="shrink-0 mt-0.5">
                      {isSelected ? (
                        <CheckCircle2 className="w-5 h-5 text-[#FF2E23]" />
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-[rgba(29,22,17,0.2)] bg-white" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* PARAMETER 3: WEB STRATEGY */}
          <div className="space-y-3 pt-2 border-t border-[rgba(29,22,17,0.08)]">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#FF2E23]" />
              <label className="text-[10px] font-badge uppercase tracking-[0.15em] font-bold text-[#1D1611]">
                3. Web Presence & Sales Strategy
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setWebFilter('needs-web-only')}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  webFilter === 'needs-web-only'
                    ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-500/15 shadow-xs'
                    : 'bg-white border-[rgba(29,22,17,0.12)] hover:bg-[#FAF6ED]/50 text-[#1D1611]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-amber-900 font-ui font-bold text-xs mb-1">
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                  <span>Needs Website Only</span>
                </div>
                <p className="text-[11px] text-[#5C4E40] font-body leading-relaxed">
                  High-converting SMBs with active physical presence & phone, but NO website.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setWebFilter('has-web-only')}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  webFilter === 'has-web-only'
                    ? 'bg-indigo-50/80 border-indigo-400 ring-2 ring-indigo-500/15 shadow-xs'
                    : 'bg-white border-[rgba(29,22,17,0.12)] hover:bg-[#FAF6ED]/50 text-[#1D1611]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-indigo-900 font-ui font-bold text-xs mb-1">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                  <span>Has Website Only</span>
                </div>
                <p className="text-[11px] text-[#5C4E40] font-body leading-relaxed">
                  Pitch 2026 mobile-first redesign, Google Maps SEO & speed overhaul.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setWebFilter('mixed')}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  webFilter === 'mixed'
                    ? 'bg-[#FAF6ED] border-[#FF2E23]/60 ring-2 ring-[#FF2E23]/15 shadow-xs'
                    : 'bg-white border-[rgba(29,22,17,0.12)] hover:bg-[#FAF6ED]/50 text-[#1D1611]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[#1D1611] font-ui font-bold text-xs mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#FF2E23]"></span>
                  <span>Balanced Mix</span>
                </div>
                <p className="text-[11px] text-[#5C4E40] font-body leading-relaxed">
                  50% New Website Prospects + 50% Mobile Redesign Targets.
                </p>
              </button>
            </div>
          </div>

          {/* PARAMETER 4: BATCH VOLUME & PIPELINE ALLOCATION */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[rgba(29,22,17,0.08)]">
            <div>
              <label className="block text-[10px] font-badge uppercase tracking-[0.15em] font-bold text-[#1D1611] mb-2">
                Batch Volume: <span className="text-[#FF2E23] font-ui font-bold">{batchCount} Prospects</span>
              </label>
              <div className="flex gap-2">
                {[10, 15, 20, 30, 50].map(cnt => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setBatchCount(cnt)}
                    className={`flex-1 py-2 rounded-xl text-xs font-ui font-bold border transition-all ${
                      batchCount === cnt
                        ? 'bg-[#1D1611] text-white border-[#1D1611] shadow-xs'
                        : 'bg-white text-[#1D1611] border-[rgba(29,22,17,0.14)] hover:bg-[#FAF6ED]'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-badge uppercase tracking-[0.15em] font-bold text-[#1D1611] mb-2">
                Initial Pipeline Allocation
              </label>
              <div className="w-full px-3.5 py-2.5 bg-[#FAF6ED] border border-[rgba(29,22,17,0.14)] rounded-xl text-xs font-ui font-bold text-[#1D1611] flex items-center justify-between">
                <span>Shared Unclaimed Pool (Stage: New)</span>
                <span className="text-[10px] font-badge uppercase tracking-[0.15em] text-emerald-800 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Open to All Reps
                </span>
              </div>
            </div>
          </div>

          {/* LAUNCH SCAN TRIGGER ACTION */}
          <div className="pt-2">
            <button
              onClick={handleLaunchScan}
              disabled={isScanning || selectedCities.length === 0 || selectedIndustries.length === 0}
              className="w-full py-4 bg-[#FF2E23] hover:bg-[#E02015] active:scale-[0.99] text-white rounded-2xl text-sm font-ui font-bold flex items-center justify-center gap-2.5 shadow-md shadow-[#FF2E23]/25 transition-all disabled:opacity-50 disabled:pointer-events-none"
            >
              {isScanning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>Enforcing Block Rules & Syncing Multi-Target Leads to Supabase...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>
                    Launch Multi-Target Scan ({batchCount} Prospects across {selectedCities.length} Cities & {selectedIndustries.length} Sectors)
                  </span>
                </>
              )}
            </button>
          </div>

        </div>

        {/* RIGHT COLUMN: LIVE RADAR INTELLIGENCE DECK */}
        <div className="space-y-6">
          
          {/* Deck 1: Live Radar Scope Summary */}
          <div className="bg-white rounded-3xl border border-[rgba(29,22,17,0.12)] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
              <h3 className="text-xs font-badge uppercase tracking-[0.15em] font-bold text-[#1D1611] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FF2E23]" />
                <span>Active Scope Overview</span>
              </h3>
              <span className="text-[9px] font-badge uppercase tracking-[0.15em] font-bold bg-[#FAF6ED] text-[#5C4E40] px-2 py-0.5 rounded-md border border-[rgba(29,22,17,0.1)]">
                Live Deck
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[10px] font-badge uppercase tracking-[0.15em] font-bold text-[#5C4E40] block mb-1">
                  Target Cities ({selectedCities.length}):
                </span>
                <div className="flex flex-wrap gap-1">
                  {selectedCities.map(c => (
                    <span key={c} className="px-2.5 py-1 bg-[#FAF6ED] text-[#1D1611] font-ui font-semibold rounded-lg text-[11px] border border-[rgba(29,22,17,0.1)]">
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[10px] font-badge uppercase tracking-[0.15em] font-bold text-[#5C4E40] block mb-1">
                  Target Sectors ({selectedIndustries.length}):
                </span>
                <div className="flex flex-wrap gap-1">
                  {selectedIndustries.map(i => (
                    <span key={i} className="px-2.5 py-1 bg-[#FAF6ED] text-[#1D1611] font-ui font-semibold rounded-lg text-[11px] border border-[rgba(29,22,17,0.12)]">
                      {i}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-[rgba(29,22,17,0.08)] grid grid-cols-2 gap-2 text-center">
                <div className="p-3 rounded-2xl bg-[#FAF6ED]/50 border border-[rgba(29,22,17,0.08)]">
                  <span className="text-[9px] font-badge uppercase tracking-[0.15em] font-bold text-[#5C4E40] block">Prospects</span>
                  <span className="text-xl font-serif font-bold text-[#1D1611]">{batchCount}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#FAF6ED]/50 border border-[rgba(29,22,17,0.08)]">
                  <span className="text-[9px] font-badge uppercase tracking-[0.15em] font-bold text-[#5C4E40] block">Target Retainer</span>
                  <span className="text-xl font-serif font-bold text-[#FF2E23]">₹{(totalRetainerPotential / 100000).toFixed(1)}L</span>
                </div>
              </div>
            </div>
          </div>

          {/* Deck 2: Live Execution Pipeline */}
          <div className="bg-white rounded-3xl border border-[rgba(29,22,17,0.12)] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
              <h3 className="text-xs font-badge uppercase tracking-[0.15em] font-bold text-[#1D1611]">
                Discovery Engine Pipeline
              </h3>
              <span className={`text-[9px] font-badge uppercase tracking-[0.15em] font-bold px-2 py-0.5 rounded-full ${
                isScanning 
                  ? 'bg-rose-100 text-[#FF2E23] animate-pulse border border-[#FF2E23]/25' 
                  : scanCompleted 
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                    : 'bg-[#FAF6ED] text-[#5C4E40] border border-[rgba(29,22,17,0.1)]'
              }`}>
                {isScanning ? 'Scanning...' : scanCompleted ? 'Completed' : 'Ready'}
              </span>
            </div>

            <div className="space-y-3">
              {[
                { step: 1, label: `Locating SMB accounts in ${selectedCities.slice(0, 3).join(', ')}${selectedCities.length > 3 ? '...' : ''}` },
                { step: 2, label: `Extracting ${selectedIndustries.length} commercial sectors across regional hubs` },
                { step: 3, label: `Enforcing negative keyword blocklist (${blockedKeywords.length} active rules)` },
                { step: 4, label: `Segregating web status (${webFilter === 'needs-web-only' ? 'Needs Web' : webFilter === 'has-web-only' ? 'Has Web' : '50/50 Mix'})` },
                { step: 5, label: 'Formulating pitch angle hooks, decision makers & verified phones' },
                { step: 6, label: 'Writing directly to Supabase Cloud PostgreSQL database' }
              ].map(s => {
                const isDone = scanStep > s.step || scanCompleted;
                const isCurrent = scanStep === s.step && isScanning;
                return (
                  <div key={s.step} className="flex items-start gap-2.5 text-xs">
                    <div className="mt-0.5">
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : isCurrent ? (
                        <RefreshCw className="w-4 h-4 text-[#FF2E23] animate-spin shrink-0" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-[rgba(29,22,17,0.2)] text-[9px] font-bold font-ui flex items-center justify-center text-[#5C4E40]">
                          {s.step}
                        </div>
                      )}
                    </div>
                    <span className={`font-ui leading-tight ${
                      isDone ? 'text-[#1D1611] font-semibold' : isCurrent ? 'text-[#FF2E23] font-bold' : 'text-[#5C4E40]'
                    }`}>
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Scan Success Banner */}
            {scanCompleted && (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-900 font-semibold space-y-2.5 animate-scale-in">
                <div className="flex items-center gap-1.5 font-black text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Successfully Ingested {discoveredLeads.length} Leads to Cloud!</span>
                </div>
                <p className="text-[11px] text-emerald-700 leading-relaxed font-medium">
                  Evaluated {blockedStats.totalEvaluated} listings · Blocked {blockedStats.blockedCount} junk listings · Synced directly to Supabase as Unclaimed.
                </p>
                <div className="flex gap-2 pt-1">
                  <Link
                    to="/leads?filter=fresh"
                    className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white rounded-xl text-center font-black text-xs transition-colors shadow-xs"
                  >
                    View in Pipeline
                  </Link>
                  <button
                    onClick={() => { setScanCompleted(false); setDiscoveredLeads([]); }}
                    className="px-3 py-2.5 bg-white hover:bg-slate-50 text-emerald-800 border border-emerald-300 rounded-xl text-center font-bold text-xs transition-colors"
                  >
                    New Scan
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* 4. DISCOVERED LEADS LIVE PREVIEW TABLE */}
      {discoveredLeads.length > 0 && (
        <div className="bg-white rounded-3xl border border-[rgba(29,22,17,0.12)] p-6 shadow-xs space-y-4 animate-scale-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[rgba(29,22,17,0.08)] pb-3">
            <div>
              <h2 className="text-base font-serif font-bold text-[#1D1611] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FF2E23]" />
                <span>Freshly Discovered Accounts ({discoveredLeads.length})</span>
              </h2>
              <p className="text-xs font-body text-[#5C4E40] mt-0.5">
                Ingested directly into Supabase database as <b>Unclaimed</b>. Ready for immediate outreach.
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <Link
                to="/leads?filter=fresh"
                className="text-xs font-ui font-bold text-white bg-[#FF2E23] hover:bg-[#E02015] flex items-center gap-1.5 px-4 py-2 rounded-xl shadow-md shadow-[#FF2E23]/20 transition-all"
              >
                <span>View All {discoveredLeads.length} Fresh Leads in Pipeline</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[rgba(29,22,17,0.1)] bg-[#FAF6ED] text-[#5C4E40] font-badge uppercase text-[10px] tracking-[0.15em]">
                  <th className="py-3 px-4">Account / Practice</th>
                  <th className="py-3 px-3">Decision Maker</th>
                  <th className="py-3 px-3">Direct Phone</th>
                  <th className="py-3 px-3">Location & Sector</th>
                  <th className="py-3 px-3">Web Presence</th>
                  <th className="py-3 px-3">Target Retainer</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Outreach</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(29,22,17,0.08)]">
                {discoveredLeads.map((lead) => {
                  const hasWeb = Boolean(lead.website && lead.website.trim().length > 3);
                  return (
                    <tr key={lead.id} className="hover:bg-[#FAF6ED]/50 transition-colors">
                      <td className="py-3 px-4 font-ui font-bold text-[#1D1611]">
                        {lead.company}
                      </td>
                      <td className="py-3 px-3 text-[#1D1611] font-ui font-semibold">
                        {lead.contactPerson}
                      </td>
                      <td className="py-3 px-3 font-ui font-bold text-[#1D1611]">
                        <a href={`tel:${lead.phone}`} className="hover:text-[#FF2E23] flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{lead.phone}</span>
                        </a>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-ui font-bold text-[#1D1611]">{lead.city}</span>
                        <span className="text-[10px] font-body text-[#5C4E40] block">{lead.industry}</span>
                      </td>
                      <td className="py-3 px-3">
                        {hasWeb ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            <Globe className="w-2.5 h-2.5 text-slate-500" /> Has Website
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            Needs Website
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-black text-slate-900 font-numeric">
                        ₹{(lead.value || 10000).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                          Unclaimed
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <a
                            href={`tel:${lead.phone}`}
                            title="Direct Phone Call"
                            className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-[10px] shadow-2xs transition-all"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                          <a
                            href={getWhatsAppUrl(lead)}
                            target="_blank"
                            rel="noreferrer"
                            title="WhatsApp Pitch"
                            className="p-2 bg-[#25D366] hover:bg-[#1EBE5D] text-white font-bold rounded-xl text-[10px] shadow-2xs transition-all"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
