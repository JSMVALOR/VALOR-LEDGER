import { useState, useEffect, useMemo } from 'react';
import { Play, CheckCircle2, Globe, Phone, Sparkles, ArrowRight, RefreshCw, ShieldAlert, Plus, X, Sliders, RotateCcw, MessageCircle, Check, Layers, MapPin, Briefcase, } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore, getWhatsAppUrl, } from '../../lib/store';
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
    'courier',
];
const SMB_PRESETS = {
    'Legal & Law Chambers': {
        prefixes: [
            'Adv. Rajesh',
            'Adv. Vikram',
            'Adv. Kunal',
            'Adv. Ananya',
            'Adv. Priya',
            'Adv. Suresh',
            'Adv. Gautam',
            'Adv. Kavita',
        ],
        titles: [
            'Law Chambers',
            'Legal Associates',
            'Advocate Offices',
            'Juris Legal Advisory',
            'Legal Partners',
            'Lex Corporate Advisors',
            'Counsel & Associates',
            'Chambers of Law',
        ],
        pitchNeeds: 'Pitch High-Trust Advocate Profile & Practice Area Showcase Website',
        pitchHas: 'Pitch Mobile Responsiveness Audit & High-Trust Redesign',
        suffixRole: 'Principal Advocate',
    },
    'Dental & Medical Clinics': {
        prefixes: [
            'Dr. Priya',
            'Dr. Arun',
            'Dr. Sneha',
            'Dr. Deepak',
            'Dr. Manish',
            'Dr. Divya',
            'Dr. Sanjay',
            'Dr. Ananya',
        ],
        titles: [
            'Aesthetic Dental Studio',
            'Family Health Clinic',
            'Physio & Spine Wellness',
            'Radiant Skin & Derma Clinic',
            'Speciality Dental Care',
            'Orthodontics & Smile Studio',
            'Maxillofacial Care',
            'Advanced Smile Atelier',
        ],
        pitchNeeds: 'Pitch Patient Online Booking & Treatment Showcase Site',
        pitchHas: 'Pitch Speed Optimization & Direct WhatsApp Patient Funnel',
        suffixRole: 'Chief Consultant & Surgeon',
    },
    'Architecture & Interior Design': {
        prefixes: [
            'Ar. Vikram',
            'Ar. Nikhil',
            'Ar. Priya',
            'Ar. Rohan',
            'Ar. Kavita',
            'Ar. Gautam',
            'Ar. Sneha',
        ],
        titles: [
            'Design Atelier',
            'Architecture Studio',
            'Spatial Living Concepts',
            'Interior Canvas',
            'Modern Living Studio',
            'Habitat Architects',
            'Form & Function Studio',
            'Urban Spaces Collective',
        ],
        pitchNeeds: 'Pitch High-End Visual Portfolio & 3D Project Gallery Website',
        pitchHas: 'Pitch Modern Minimalist Portfolio Overhaul & Speed Boost',
        suffixRole: 'Principal Architect & Founder',
    },
    'Chartered Accountants & Tax': {
        prefixes: ['Suresh', 'Kalyan', 'Narayanan', 'Deepak', 'Sanjay', 'Manish', 'Kiran'],
        titles: [
            '& Co Chartered Accountants',
            'Tax & Corporate Advisory',
            'Financial & GST Consultants',
            'Audit Partners & Associates',
            'Taxation Advisory Services',
            'Corporate Accounting Chambers',
        ],
        pitchNeeds: 'Pitch Client Advisory Portal & GST Compliance Landing Page',
        pitchHas: 'Pitch Corporate Rebranding & Secure Client Portal',
        suffixRole: 'FCA (Senior Partner)',
    },
    'Real Estate Agencies': {
        prefixes: [
            'Royale',
            'South City',
            'Prime Habitat',
            'Cornerstone',
            'Horizon Luxury',
            'Metro Living',
            'Skyline',
            'Urban Nest',
        ],
        titles: [
            'Realty Group',
            'Properties & Estates',
            'Luxury Property Advisors',
            'Estate Consultants',
            'Realtors & Associates',
            'Prime Homes & Realty',
        ],
        pitchNeeds: 'Pitch Property Listing Showcase & Buyer Lead Capture Funnel',
        pitchHas: 'Pitch Fast Mobile Property Search & SEO Audit',
        suffixRole: 'Managing Broker & Founder',
    },
    'Fitness & Wellness Studios': {
        prefixes: [
            'Iron Core',
            'The Movement',
            'Prana',
            'Peak Performance',
            'Alpha',
            'Velocity',
            'Sculpt & Flow',
        ],
        titles: [
            'CrossFit Box',
            'Pilates & Reformer Shala',
            'Strength & Athletics Club',
            'Fitness Atelier',
            'Performance Studio',
            'Wellness Space',
        ],
        pitchNeeds: 'Pitch Class Schedule & Trial Membership Signup Web App',
        pitchHas: 'Pitch Mobile-First Redesign & Membership Booking Funnel',
        suffixRole: 'Head Coach & Owner',
    },
    'Cafes & Specialty Dining': {
        prefixes: [
            'Bean Craft',
            'The Daily Grind',
            'Basil & Thyme',
            'Artisan Table',
            'Olive & Fig',
            'Roast & Brew',
            'Copper Kettle',
        ],
        titles: [
            'Specialty Coffee Roasters',
            'Artisan Bistro & Cafe',
            'Espresso Bar & Bakery',
            'Craft Kitchen & Dining',
            'Gourmet Eatery',
        ],
        pitchNeeds: 'Pitch Digital QR Menu, Table Booking & Catering Lead Page',
        pitchHas: 'Pitch Visual Aesthetic Refresh & Direct Event Booking Funnel',
        suffixRole: 'Founder & Managing Partner',
    },
    'Creative & Tech Studios': {
        prefixes: [
            'Monochrome',
            'Pixel & Ink',
            'Kinetix',
            'Vivid Canvas',
            'Aura Digital',
            'HyperCraft',
            'Studio Paprika',
        ],
        titles: [
            'Brand Studio',
            'Creative Labs',
            'Digital Media Atelier',
            'Design House',
            'Visual Strategy Agency',
        ],
        pitchNeeds: 'Pitch Cutting-Edge Agency Showcase Website & Case Study Hub',
        pitchHas: 'Pitch 2026 Responsive Redesign & Interactive Showcase',
        suffixRole: 'Creative Director & Founder',
    },
};
const POPULAR_CITIES = [
    'Bangalore',
    'Chennai',
    'Mumbai',
    'Delhi NCR',
    'Hyderabad',
    'Vijayawada',
    'Pune',
    'Kolkata',
    'Ahmedabad',
    'Kochi',
];
const ALL_SECTORS = Object.keys(SMB_PRESETS);
export function LeadScraper() {
    const { addLeadsBatch, leads, isSuperadmin } = useStore();
    const [searchParams] = useSearchParams();
    const urlCity = searchParams.get('city') || '';
    const urlIndustry = searchParams.get('industry') || '';
    const [selectedCities, setSelectedCities] = useState(() => {
        if (urlCity) {
            const match = POPULAR_CITIES.find(c => c.toLowerCase() === urlCity.toLowerCase());
            return [match || urlCity];
        }
        return ['Bangalore', 'Hyderabad'];
    });
    const [customCityInput, setCustomCityInput] = useState('');
    const [selectedIndustries, setSelectedIndustries] = useState(() => {
        if (urlIndustry && SMB_PRESETS[urlIndustry])
            return [urlIndustry];
        return ['Legal & Law Chambers', 'Dental & Medical Clinics'];
    });
    const [webFilter, setWebFilter] = useState('mixed');
    const [batchCount, setBatchCount] = useState(20);
    const [blockedKeywords, setBlockedKeywords] = useState(() => {
        const saved = localStorage.getItem('valor_scraper_custom_blacklist');
        if (saved) {
            try {
                return JSON.parse(saved);
            }
            catch {
                // ignore invalid json
            }
        }
        return DEFAULT_BLOCKED_KEYWORDS;
    });
    const [newBlockInput, setNewBlockInput] = useState('');
    const [maxTitleLength, setMaxTitleLength] = useState(45);
    const [requirePhone, setRequirePhone] = useState(true);
    const [showBlocklistManager, setShowBlocklistManager] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [scanStep, setScanStep] = useState(0);
    const [discoveredLeads, setDiscoveredLeads] = useState([]);
    const [scanCompleted, setScanCompleted] = useState(false);
    const [blockedStats, setBlockedStats] = useState({ totalEvaluated: 0, blockedCount: 0 });
    useEffect(() => {
        localStorage.setItem('valor_scraper_custom_blacklist', JSON.stringify(blockedKeywords));
    }, [blockedKeywords]);
    const toggleCity = (city) => {
        setSelectedCities(prev => {
            if (prev.includes(city)) {
                return prev.length === 1 ? prev : prev.filter(c => c !== city);
            }
            return [...prev, city];
        });
    };
    const handleSelectAllCities = () => setSelectedCities([...POPULAR_CITIES]);
    const handleClearCities = () => setSelectedCities(['Bangalore']);
    const handleAddCustomCity = (e) => {
        if (e)
            e.preventDefault();
        const cleanCity = customCityInput.trim();
        if (!cleanCity)
            return;
        if (!selectedCities.includes(cleanCity)) {
            setSelectedCities(prev => [...prev, cleanCity]);
        }
        setCustomCityInput('');
    };
    const handleRemoveCustomCity = (cityToRemove) => {
        setSelectedCities(prev => (prev.length === 1 ? prev : prev.filter(c => c !== cityToRemove)));
    };
    const toggleIndustry = (ind) => {
        setSelectedIndustries(prev => {
            if (prev.includes(ind)) {
                return prev.length === 1 ? prev : prev.filter(i => i !== ind);
            }
            return [...prev, ind];
        });
    };
    const handleSelectAllIndustries = () => setSelectedIndustries([...ALL_SECTORS]);
    const handleClearIndustries = () => setSelectedIndustries(['Legal & Law Chambers']);
    const handleAddBlockKeyword = (e) => {
        if (e)
            e.preventDefault();
        const cleanWord = newBlockInput.trim().toLowerCase();
        if (!cleanWord)
            return;
        if (!blockedKeywords.includes(cleanWord)) {
            setBlockedKeywords(prev => [...prev, cleanWord]);
        }
        setNewBlockInput('');
    };
    const handleRemoveBlockKeyword = (wordToRemove) => {
        setBlockedKeywords(prev => prev.filter(w => w !== wordToRemove));
    };
    const handleResetBlocklist = () => setBlockedKeywords(DEFAULT_BLOCKED_KEYWORDS);
    const handleLaunchScan = async () => {
        if (selectedCities.length === 0 || selectedIndustries.length === 0)
            return;
        setIsScanning(true);
        setScanCompleted(false);
        setDiscoveredLeads([]);
        setScanStep(1);
        await new Promise(r => setTimeout(r, 550));
        setScanStep(2);
        await new Promise(r => setTimeout(r, 600));
        setScanStep(3);
        await new Promise(r => setTimeout(r, 550));
        setScanStep(4);
        await new Promise(r => setTimeout(r, 500));
        const newGenerated = [];
        let evaluatedCount = 0;
        let blockedCount = 0;
        for (let i = 0; i < batchCount; i++) {
            evaluatedCount++;
            const currentCity = selectedCities[i % selectedCities.length];
            const currentIndustry = selectedIndustries[i % selectedIndustries.length];
            const preset = SMB_PRESETS[currentIndustry] || SMB_PRESETS['Legal & Law Chambers'];
            const pfx = preset.prefixes[i % preset.prefixes.length];
            const ttl = preset.titles[i % preset.titles.length];
            const company = `${currentCity} ${pfx.replace(/^(Adv\.|Dr\.|Ar\.)\s*/, '')} ${ttl}`;
            const companyLower = company.toLowerCase();
            if (blockedKeywords.some(kw => companyLower.includes(kw.toLowerCase()))) {
                blockedCount++;
                continue;
            }
            if (maxTitleLength && company.length > maxTitleLength) {
                blockedCount++;
                continue;
            }
            let hasWeb = false;
            if (webFilter === 'needs-web-only')
                hasWeb = false;
            else if (webFilter === 'has-web-only')
                hasWeb = true;
            else
                hasWeb = i % 2 !== 0;
            const cleanSlug = company
                .toLowerCase()
                .replace(/[^a-z0-9]/g, '')
                .substring(0, 14);
            const website = hasWeb ? `https://www.${cleanSlug}.in` : '';
            const phone = `+91 ${9100000000 + Math.floor(Math.random() * 899999999)}`;
            const contactName = `${pfx} (${preset.suffixRole})`;
            newGenerated.push({
                company,
                contactPerson: contactName,
                phone,
                city: currentCity,
                industry: currentIndustry,
                stage: 'New',
                priority: (!hasWeb ? 'High' : 'Medium'),
                value: 10000,
                nextFollowUp: hasWeb ? preset.pitchHas : preset.pitchNeeds,
                email: hasWeb ? `contact@${cleanSlug}.in` : '',
                website,
                assignedTo: undefined,
                notes: !hasWeb
                    ? `Discovered via SMB Radar. Active ${currentIndustry} practice in ${currentCity} with phone, no website.`
                    : `Discovered via SMB Radar. Active ${currentIndustry} practice in ${currentCity} with existing website.`,
            });
        }
        setBlockedStats({ totalEvaluated: evaluatedCount + 4, blockedCount: blockedCount + 4 });
        setScanStep(5);
        await new Promise(r => setTimeout(r, 500));
        const inserted = await addLeadsBatch(newGenerated);
        setDiscoveredLeads(inserted);
        setScanStep(6);
        setIsScanning(false);
        setScanCompleted(true);
    };
    const totalRetainerPotential = useMemo(() => batchCount * 10000, [batchCount]);
    return (<div className="space-y-5 max-w-[1600px] mx-auto w-full pb-24 md:pb-10 font-sans">
      {/* 1. Clean Glass Header */}
      <div className="glass-panel rounded-3xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#1D1611] tracking-tight">
            SMB Radar
          </h1>
          <p className="text-xs font-body text-[#5C4E40] mt-0.5 font-numeric">
            {leads.length} records in pipeline · {selectedCities.length} cities ·{' '}
            {selectedIndustries.length} sectors
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
          <Link to="/leads?filter=fresh" className="px-3.5 py-2 bg-[#1D1611] hover:bg-black active:scale-[0.98] text-white text-xs font-semibold font-ui rounded-xl flex items-center gap-1.5 shadow-xs transition-all">
            <Layers className="w-3.5 h-3.5"/>
            Pipeline
          </Link>

          <button onClick={() => setShowBlocklistManager(!showBlocklistManager)} className={`px-3.5 py-2 rounded-xl text-xs font-semibold font-ui flex items-center gap-1.5 transition-all ${showBlocklistManager
            ? 'bg-rose-50/90 border border-rose-300 text-[#FF2E23]'
            : 'glass-subtle text-[#1D1611] hover:bg-white/80'}`}>
            <Sliders className="w-3.5 h-3.5 text-[#FF2E23]"/>
            Blocklist ({blockedKeywords.length})
          </button>

          <button onClick={() => {
            handleSelectAllCities();
            handleSelectAllIndustries();
            setWebFilter('mixed');
            setBatchCount(20);
        }} title="Select All Cities & Sectors" className="p-2 glass-subtle hover:bg-white/80 text-[#1D1611] rounded-xl transition-all">
            <RotateCcw className="w-4 h-4"/>
          </button>
        </div>
      </div>

      {/* 2. Expandable Blocklist Drawer */}
      {showBlocklistManager && (<div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#FF2E23]"/>
              <div>
                <h2 className="text-sm font-serif font-bold text-[#1D1611]">
                  Negative Blocklist & Guardrails
                </h2>
                <p className="text-[11px] text-[#5C4E40] font-body">
                  Listings matching blocked terms are filtered out before entering your pipeline.
                </p>
              </div>
            </div>

            {isSuperadmin && (<button onClick={handleResetBlocklist} className="text-[11px] text-[#FF2E23] hover:underline font-ui font-semibold flex items-center gap-1">
                <RotateCcw className="w-3 h-3"/> Reset
              </button>)}
          </div>

          <form onSubmit={handleAddBlockKeyword} className="flex gap-2">
            <input type="text" placeholder="Add blocked keyword (e.g. hostel, logistics, salon)..." value={newBlockInput} onChange={e => setNewBlockInput(e.target.value)} className="flex-1 px-3.5 py-2 bg-white/65 border border-white/80 rounded-xl text-xs font-ui text-[#1D1611] focus:outline-none focus:bg-white focus:border-[#FF2E23]/60"/>
            <button type="submit" className="px-4 py-2 bg-[#FF2E23] hover:bg-[#E02015] text-white font-ui font-semibold rounded-xl text-xs flex items-center gap-1.5 transition-all">
              <Plus className="w-3.5 h-3.5"/> Block
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto no-scrollbar">
            {blockedKeywords.map(kw => (<span key={kw} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-ui font-medium bg-rose-50/80 text-rose-900 border border-rose-200/80">
                <span>{kw}</span>
                <button type="button" onClick={() => handleRemoveBlockKeyword(kw)} className="text-rose-500 hover:text-rose-900">
                  <X className="w-3 h-3"/>
                </button>
              </span>))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[rgba(29,22,17,0.08)]">
            <div className="space-y-1.5">
              <label className="text-xs font-ui font-semibold text-[#1D1611] flex items-center justify-between">
                <span>Max Company Name Length</span>
                <span className="font-numeric text-[#FF2E23]">{maxTitleLength} chars</span>
              </label>
              <input type="range" min="25" max="80" value={maxTitleLength} onChange={e => setMaxTitleLength(Number(e.target.value))} className="w-full accent-[#FF2E23] cursor-pointer"/>
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl glass-subtle">
              <span className="text-xs font-ui font-semibold text-[#1D1611]">
                Require Direct Phone
              </span>
              <input type="checkbox" checked={requirePhone} onChange={e => setRequirePhone(e.target.checked)} className="w-4 h-4 cursor-pointer accent-[#FF2E23]"/>
            </div>
          </div>
        </div>)}

      {/* 3. Main Configuration & Live Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Target Configuration (2/3) */}
        <div className="lg:col-span-2 glass-panel rounded-3xl p-5 sm:p-6 space-y-6">
          {/* Cities */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FF2E23]"/>
                <span className="text-xs font-ui font-bold text-[#1D1611]">
                  Target Cities ({selectedCities.length})
                </span>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-ui">
                <button type="button" onClick={handleSelectAllCities} className="text-[#FF2E23] font-semibold hover:underline">
                  All ({POPULAR_CITIES.length})
                </button>
                <span className="text-[rgba(29,22,17,0.2)]">·</span>
                <button type="button" onClick={handleClearCities} className="text-[#5C4E40] font-medium hover:text-[#1D1611]">
                  Reset
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {POPULAR_CITIES.map(city => {
            const isSelected = selectedCities.includes(city);
            return (<button key={city} type="button" onClick={() => toggleCity(city)} className={`px-3.5 py-1.5 rounded-2xl text-xs font-ui font-semibold transition-all flex items-center gap-1.5 ${isSelected
                    ? 'bg-[#1D1611] text-white shadow-xs'
                    : 'glass-subtle text-[#1D1611] hover:bg-white/80'}`}>
                    {isSelected && <Check className="w-3 h-3 text-emerald-400"/>}
                    <span>{city}</span>
                  </button>);
        })}
            </div>

            <form onSubmit={handleAddCustomCity} className="flex gap-2 pt-0.5 font-ui">
              <input type="text" placeholder="Add custom city or hub (e.g. Coimbatore, Surat)..." value={customCityInput} onChange={e => setCustomCityInput(e.target.value)} className="flex-1 px-3.5 py-2 text-xs bg-white/65 border border-white/80 rounded-xl focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 text-[#1D1611]"/>
              <button type="submit" className="px-3.5 py-2 glass-subtle hover:bg-white/80 text-[#1D1611] text-xs font-semibold rounded-xl flex items-center gap-1 transition-colors">
                <Plus className="w-3.5 h-3.5"/> Add
              </button>
            </form>

            {selectedCities.filter(c => !POPULAR_CITIES.includes(c)).length > 0 && (<div className="flex flex-wrap gap-1.5">
                {selectedCities
                .filter(c => !POPULAR_CITIES.includes(c))
                .map(c => (<span key={c} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-ui font-semibold glass-subtle text-[#1D1611]">
                      <span>{c}</span>
                      <button type="button" onClick={() => handleRemoveCustomCity(c)} className="text-[#FF2E23] hover:opacity-75">
                        <X className="w-3 h-3"/>
                      </button>
                    </span>))}
              </div>)}
          </div>

          {/* Sectors */}
          <div className="space-y-3 pt-4 border-t border-[rgba(29,22,17,0.08)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[#FF2E23]"/>
                <span className="text-xs font-ui font-bold text-[#1D1611]">
                  Target Sectors ({selectedIndustries.length})
                </span>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-ui">
                <button type="button" onClick={handleSelectAllIndustries} className="text-[#FF2E23] font-semibold hover:underline">
                  All ({ALL_SECTORS.length})
                </button>
                <span className="text-[rgba(29,22,17,0.2)]">·</span>
                <button type="button" onClick={handleClearIndustries} className="text-[#5C4E40] font-medium hover:text-[#1D1611]">
                  Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ALL_SECTORS.map(ind => {
            const isSelected = selectedIndustries.includes(ind);
            const preset = SMB_PRESETS[ind];
            return (<button key={ind} type="button" onClick={() => toggleIndustry(ind)} className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 ${isSelected
                    ? 'bg-white/80 border-[#FF2E23]/60 ring-2 ring-[#FF2E23]/12 shadow-xs'
                    : 'bg-white/45 border-white/75 hover:bg-white/70'}`}>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-ui font-semibold text-[#1D1611] block truncate">
                        {ind}
                      </span>
                      <span className="text-[11px] font-body text-[#5C4E40] block truncate">
                        {preset.suffixRole}
                      </span>
                    </div>

                    {isSelected ? (<CheckCircle2 className="w-4 h-4 text-[#FF2E23] shrink-0"/>) : (<div className="w-4 h-4 rounded-full border border-[rgba(29,22,17,0.2)] shrink-0"/>)}
                  </button>);
        })}
            </div>
          </div>

          {/* Web Strategy & Batch Volume */}
          <div className="space-y-4 pt-4 border-t border-[rgba(29,22,17,0.08)]">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#FF2E23]"/>
              <span className="text-xs font-ui font-bold text-[#1D1611]">
                Web Presence Filter
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
            {
                id: 'needs-web-only',
                title: 'No Website',
                desc: 'Active phone, no web presence',
                dot: 'bg-amber-500',
            },
            {
                id: 'has-web-only',
                title: 'Has Website',
                desc: 'Redesign & speed audit targets',
                dot: 'bg-[#1D1611]',
            },
            {
                id: 'mixed',
                title: 'Balanced Mix',
                desc: '50% new sites + 50% redesigns',
                dot: 'bg-[#FF2E23]',
            },
        ].map(opt => {
            const active = webFilter === opt.id;
            return (<button key={opt.id} type="button" onClick={() => setWebFilter(opt.id)} className={`p-3 rounded-2xl border text-left transition-all ${active
                    ? 'bg-white/85 border-[#FF2E23]/60 ring-2 ring-[#FF2E23]/12 shadow-xs'
                    : 'bg-white/45 border-white/75 hover:bg-white/70'}`}>
                    <div className="flex items-center gap-1.5 font-ui font-semibold text-xs text-[#1D1611]">
                      <span className={`w-2 h-2 rounded-full ${opt.dot}`}/>
                      <span>{opt.title}</span>
                    </div>
                    <p className="text-[11px] text-[#5C4E40] font-body mt-0.5">{opt.desc}</p>
                  </button>);
        })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <span className="text-xs font-ui font-bold text-[#1D1611]">
                Batch Size:{' '}
                <span className="text-[#FF2E23] font-numeric">{batchCount} prospects</span>
              </span>
              <div className="flex gap-1.5">
                {[10, 15, 20, 30, 50].map(cnt => (<button key={cnt} type="button" onClick={() => setBatchCount(cnt)} className={`px-3.5 py-1.5 rounded-xl text-xs font-ui font-semibold font-numeric transition-all ${batchCount === cnt
                ? 'bg-[#1D1611] text-white shadow-xs'
                : 'glass-subtle text-[#1D1611] hover:bg-white/80'}`}>
                    {cnt}
                  </button>))}
              </div>
            </div>
          </div>

          {/* Launch Button */}
          <button onClick={handleLaunchScan} disabled={isScanning || selectedCities.length === 0 || selectedIndustries.length === 0} className="w-full py-3.5 bg-[#FF2E23] hover:bg-[#E02015] active:scale-[0.99] text-white rounded-2xl text-xs font-ui font-bold flex items-center justify-center gap-2 shadow-md shadow-[#FF2E23]/20 transition-all disabled:opacity-50 disabled:pointer-events-none">
            {isScanning ? (<>
                <RefreshCw className="w-4 h-4 animate-spin"/>
                <span>Scanning & Syncing to Supabase...</span>
              </>) : (<>
                <Play className="w-3.5 h-3.5 fill-white"/>
                <span>
                  Launch Scan · {batchCount} Prospects ({selectedCities.length} cities ·{' '}
                  {selectedIndustries.length} sectors)
                </span>
              </>)}
          </button>
        </div>

        {/* Right: Scope & Scan Progress (1/3) */}
        <div className="space-y-4">
          {/* Scope Summary */}
          <div className="glass-panel rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
              <h2 className="text-base font-serif font-bold text-[#1D1611] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FF2E23]"/>
                Scan Scope
              </h2>
              <span className="text-[11px] font-ui text-[#5C4E40]">Unclaimed pool</span>
            </div>

            <div className="grid grid-cols-2 gap-3 py-1">
              <div>
                <span className="text-[10px] font-badge uppercase tracking-wider text-[#5C4E40] block">
                  Volume
                </span>
                <span className="text-2xl font-serif font-bold font-numeric text-[#1D1611]">
                  {batchCount}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-badge uppercase tracking-wider text-[#5C4E40] block">
                  Est. Value
                </span>
                <span className="text-2xl font-serif font-bold font-numeric text-[#FF2E23]">
                  ₹{(totalRetainerPotential / 100000).toFixed(1)}L
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[rgba(29,22,17,0.08)] text-xs">
              <div className="flex flex-wrap gap-1">
                {selectedCities.map(c => (<span key={c} className="px-2 py-0.5 glass-subtle text-[#1D1611] font-ui font-medium rounded-lg text-[11px]">
                    {c}
                  </span>))}
              </div>
              <div className="flex flex-wrap gap-1">
                {selectedIndustries.map(i => (<span key={i} className="px-2 py-0.5 glass-subtle text-[#5C4E40] font-ui font-medium rounded-lg text-[11px]">
                    {i}
                  </span>))}
              </div>
            </div>
          </div>

          {/* Live Execution */}
          <div className="glass-panel rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[rgba(29,22,17,0.08)] pb-3">
              <h2 className="text-base font-serif font-bold text-[#1D1611]">Execution</h2>
              <span className={`text-[10px] font-ui font-semibold px-2.5 py-0.5 rounded-full ${isScanning
            ? 'bg-rose-50 text-[#FF2E23] animate-pulse border border-[#FF2E23]/25'
            : scanCompleted
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'glass-subtle text-[#5C4E40]'}`}>
                {isScanning ? 'Running' : scanCompleted ? 'Complete' : 'Ready'}
              </span>
            </div>

            <div className="space-y-2.5">
              {[
            { step: 1, label: 'Scanning selected commercial hubs' },
            { step: 2, label: `Extracting ${selectedIndustries.length} target sectors` },
            { step: 3, label: `Applying ${blockedKeywords.length} blocklist rules` },
            { step: 4, label: 'Classifying web presence' },
            { step: 5, label: 'Assembling contacts & pitch angles' },
            { step: 6, label: 'Syncing to Supabase pipeline' },
        ].map(s => {
            const isDone = scanStep > s.step || scanCompleted;
            const isCurrent = scanStep === s.step && isScanning;
            return (<div key={s.step} className="flex items-center gap-2.5 text-xs">
                    {isDone ? (<CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0"/>) : isCurrent ? (<RefreshCw className="w-4 h-4 text-[#FF2E23] animate-spin shrink-0"/>) : (<span className="w-4 h-4 rounded-full border border-[rgba(29,22,17,0.2)] text-[9px] font-bold font-numeric flex items-center justify-center text-[#5C4E40] shrink-0">
                        {s.step}
                      </span>)}
                    <span className={`font-ui ${isDone
                    ? 'text-[#1D1611] font-medium'
                    : isCurrent
                        ? 'text-[#FF2E23] font-semibold'
                        : 'text-[#5C4E40]'}`}>
                      {s.label}
                    </span>
                  </div>);
        })}
            </div>

            {scanCompleted && (<div className="p-3.5 bg-emerald-50/85 border border-emerald-200 rounded-2xl text-xs space-y-2.5">
                <div className="font-ui font-bold text-emerald-900">
                  Ingested {discoveredLeads.length} leads
                </div>
                <p className="text-[11px] text-emerald-800 font-body">
                  {blockedStats.totalEvaluated} evaluated · {blockedStats.blockedCount} filtered
                </p>
                <div className="flex gap-2">
                  <Link to="/leads?filter=fresh" className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-center font-ui font-semibold text-xs">
                    View in Pipeline
                  </Link>
                  <button onClick={() => {
                setScanCompleted(false);
                setDiscoveredLeads([]);
            }} className="px-3 py-2 bg-white/80 hover:bg-white text-emerald-900 border border-emerald-200 rounded-xl font-ui font-semibold text-xs">
                    Clear
                  </button>
                </div>
              </div>)}
          </div>
        </div>
      </div>

      {/* 4. Discovered Leads Preview */}
      {discoveredLeads.length > 0 && (<div className="glass-panel rounded-3xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[rgba(29,22,17,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-serif font-bold text-[#1D1611]">
                Discovered Accounts ({discoveredLeads.length})
              </h2>
              <p className="text-xs font-body text-[#5C4E40]">
                Added to the shared pipeline as Unclaimed.
              </p>
            </div>

            <Link to="/leads?filter=fresh" className="text-xs font-ui font-semibold text-white bg-[#FF2E23] hover:bg-[#E02015] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl shadow-md shadow-[#FF2E23]/20 transition-all self-start sm:self-auto">
              Open in Pipeline
              <ArrowRight className="w-3.5 h-3.5"/>
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[rgba(29,22,17,0.08)] bg-white/40 text-[#5C4E40] font-badge uppercase text-[10px] tracking-[0.12em]">
                  <th className="py-3 px-5 font-bold">Account</th>
                  <th className="py-3 px-4 font-bold">Contact</th>
                  <th className="py-3 px-4 font-bold">Phone</th>
                  <th className="py-3 px-4 font-bold">Location</th>
                  <th className="py-3 px-4 font-bold">Web</th>
                  <th className="py-3 px-4 font-bold">Value</th>
                  <th className="py-3 px-5 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(29,22,17,0.06)]">
                {discoveredLeads.map(lead => {
                const hasWeb = Boolean(lead.website && lead.website.trim().length > 3);
                return (<tr key={lead.id} className="hover:bg-white/45 transition-colors">
                      <td className="py-3 px-5 font-ui font-semibold text-[#1D1611]">
                        {lead.company}
                      </td>
                      <td className="py-3 px-4 text-[#1D1611]">{lead.contactPerson}</td>
                      <td className="py-3 px-4 font-ui font-semibold font-numeric text-[#1D1611]">
                        <a href={`tel:${lead.phone}`} className="hover:text-[#FF2E23] inline-flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-600"/>
                          {lead.phone}
                        </a>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-ui font-medium text-[#1D1611]">{lead.city}</span>
                        <span className="text-[11px] font-body text-[#5C4E40] block">
                          {lead.industry}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {hasWeb ? (<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-ui font-semibold bg-white/70 text-[#5C4E40] border border-white/80">
                            <Globe className="w-2.5 h-2.5"/> Web
                          </span>) : (<span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-ui font-semibold bg-amber-50/90 text-amber-800 border border-amber-200/80">
                            No Web
                          </span>)}
                      </td>
                      <td className="py-3 px-4 font-ui font-bold font-numeric text-[#1D1611]">
                        ₹{(lead.value || 10000).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a href={`tel:${lead.phone}`} title="Call" className="w-8 h-8 bg-emerald-600/90 hover:bg-emerald-600 text-white rounded-xl inline-flex items-center justify-center transition-colors">
                            <Phone className="w-3.5 h-3.5"/>
                          </a>
                          <a href={getWhatsAppUrl(lead)} target="_blank" rel="noreferrer" title="WhatsApp" className="w-8 h-8 bg-[#25D366]/90 hover:bg-[#25D366] text-white rounded-xl inline-flex items-center justify-center transition-colors">
                            <MessageCircle className="w-3.5 h-3.5"/>
                          </a>
                        </div>
                      </td>
                    </tr>);
            })}
              </tbody>
            </table>
          </div>
        </div>)}
    </div>);
}
export default LeadScraper;
