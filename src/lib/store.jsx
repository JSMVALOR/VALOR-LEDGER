import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import { buildUsWhatsAppMessage, normalizePhoneToE164 } from './outreach/us-templates.js';
export const INITIAL_USERS = [
    {
        id: 'admin',
        username: 'admin',
        name: 'Swaroop (Superadmin)',
        password: 'admin',
        pin: '1234',
        role: 'superadmin',
        avatar: 'A',
        status: 'active',
        mustChangeCredentials: false,
        createdAt: Date.now() - 30 * 86400000,
    },
    {
        id: 'swaroop',
        username: 'swaroop',
        name: 'Swaroop',
        password: 'valor',
        pin: '1234',
        role: 'superadmin',
        avatar: 'S',
        status: 'active',
        mustChangeCredentials: false,
        createdAt: Date.now() - 20 * 86400000,
    },
    {
        id: 'vijay',
        username: 'vijay',
        name: 'Vijay',
        password: 'valor',
        pin: '1234',
        role: 'user',
        avatar: 'V',
        status: 'active',
        mustChangeCredentials: true,
        createdAt: Date.now() - 10 * 86400000,
    },
    {
        id: 'nithish',
        username: 'nithish',
        name: 'Nithish',
        password: 'valor',
        pin: '1234',
        role: 'user',
        avatar: 'N',
        status: 'active',
        mustChangeCredentials: true,
        createdAt: Date.now() - 5 * 86400000,
    },
];
// Dynamic exported TEAM_MEMBERS for backward-compatibility with direct imports
export let TEAM_MEMBERS = INITIAL_USERS.map(u => ({
    id: u.username,
    name: u.name,
    role: u.role === 'superadmin' ? 'Superadmin / Sales Director' : 'Sales Representative',
    avatar: u.avatar,
    status: (u.status === 'active' ? 'active' : 'offline'),
}));
export function getWhatsAppUrl(lead) {
    const e164 = normalizePhoneToE164(lead.phone || '', '1').replace(/^\+/, '');
    const pitch = buildUsWhatsAppMessage(lead);
    return `https://wa.me/${e164}?text=${encodeURIComponent(pitch)}`;
}
const StoreContext = createContext(null);
export const useStore = () => {
    const ctx = useContext(StoreContext);
    if (!ctx)
        throw new Error('useStore must be used within StoreProvider');
    return ctx;
};
export const StoreProvider = ({ children }) => {
    const [isLoadingCloud, setIsLoadingCloud] = useState(true);
    const [isCloudSynced, setIsCloudSynced] = useState(false);
    // Users state
    const [users, setUsers] = useState(() => {
        const saved = localStorage.getItem('valor_users_v2');
        if (saved) {
            try {
                return JSON.parse(saved);
            }
            catch (e) { /* fallback */ }
        }
        return INITIAL_USERS;
    });
    // Current session user
    const [currentUser, setCurrentUser] = useState(() => {
        const saved = localStorage.getItem('valor_active_session') || sessionStorage.getItem('valor_active_session');
        if (saved) {
            try {
                return JSON.parse(saved);
            }
            catch (e) { /* fallback */ }
        }
        return null;
    });
    // Pipeline Collections (initialized from local storage cache if available)
    const [leads, setLeads] = useState(() => {
        const saved = localStorage.getItem('valor_leads_cache');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                return parsed.map(l => ({
                    ...l,
                    assignedTo: l.stage === 'New' ? undefined : (l.assignedTo || undefined)
                }));
            }
            catch (e) { /* fallback */ }
        }
        return [];
    });
    const [companies, setCompanies] = useState(() => {
        const saved = localStorage.getItem('valor_companies_cache');
        if (saved) {
            try {
                return JSON.parse(saved);
            }
            catch (e) { /* fallback */ }
        }
        return [];
    });
    const [tasks, setTasks] = useState(() => {
        const saved = localStorage.getItem('valor_tasks_cache');
        if (saved) {
            try {
                return JSON.parse(saved);
            }
            catch (e) { /* fallback */ }
        }
        return [];
    });
    const [events, setEvents] = useState(() => {
        const saved = localStorage.getItem('valor_events_cache');
        if (saved) {
            try {
                return JSON.parse(saved);
            }
            catch (e) { /* fallback */ }
        }
        return [];
    });
    const [activities, setActivities] = useState(() => {
        const saved = localStorage.getItem('valor_activity_audit');
        if (saved) {
            try {
                return JSON.parse(saved);
            }
            catch (e) { /* fallback */ }
        }
        return [];
    });
    const [selectedItem, setSelectedItem] = useState(null);
    // Dynamically update exported TEAM_MEMBERS whenever users change
    useEffect(() => {
        TEAM_MEMBERS = users.map(u => ({
            id: u.username,
            name: u.name,
            role: u.role === 'superadmin' ? 'Superadmin / Sales Director' : 'Sales Representative',
            avatar: u.avatar,
            status: (u.status === 'active' ? 'active' : 'offline'),
        }));
    }, [users]);
    // Sync to local caches for instant offline fallback
    useEffect(() => {
        try {
            localStorage.setItem('valor_users_v2', JSON.stringify(users));
        }
        catch (e) { }
    }, [users]);
    useEffect(() => {
        try {
            localStorage.setItem('valor_leads_cache', JSON.stringify(leads));
        }
        catch (e) { }
    }, [leads]);
    useEffect(() => {
        try {
            localStorage.setItem('valor_companies_cache', JSON.stringify(companies));
        }
        catch (e) { }
    }, [companies]);
    useEffect(() => {
        try {
            localStorage.setItem('valor_tasks_cache', JSON.stringify(tasks));
        }
        catch (e) { }
    }, [tasks]);
    useEffect(() => {
        try {
            localStorage.setItem('valor_events_cache', JSON.stringify(events));
        }
        catch (e) { }
    }, [events]);
    useEffect(() => {
        try {
            localStorage.setItem('valor_activity_audit', JSON.stringify(activities));
        }
        catch (e) { }
    }, [activities]);
    // Initial Data Fetch from Supabase Cloud
    const fetchAllData = async () => {
        if (!isSupabaseConfigured || !supabase) {
            setIsLoadingCloud(false);
            return;
        }
        setIsLoadingCloud(true);
        try {
            const client = supabase;
            if (!client)
                return;
            // Fetch all in parallel with expanded limit
            const [usersRes, leadsRes, companiesRes, tasksRes, eventsRes, activitiesRes,] = await Promise.all([
                client.from('users').select('*'),
                client.from('leads').select('*').order('createdAt', { ascending: false }).limit(3000),
                client.from('companies').select('*'),
                client.from('tasks').select('*'),
                client.from('events').select('*'),
                client.from('activities').select('*').order('timestamp', { ascending: false }).limit(60),
            ]);
            if (usersRes.data && usersRes.data.length > 0) {
                setUsers(usersRes.data);
            }
            if (leadsRes.data) {
                // Enforce strict claiming invariant: If stage is 'New', it is strictly UNCLAIMED
                const sanitizedLeads = leadsRes.data.map(l => ({
                    ...l,
                    assignedTo: l.stage === 'New' ? undefined : (l.assignedTo || undefined)
                }));
                setLeads(sanitizedLeads);
            }
            if (companiesRes.data) {
                setCompanies(companiesRes.data);
            }
            if (tasksRes.data) {
                setTasks(tasksRes.data);
            }
            if (eventsRes.data) {
                setEvents(eventsRes.data);
            }
            if (activitiesRes.data && activitiesRes.data.length > 0) {
                setActivities(activitiesRes.data);
            }
            setIsCloudSynced(true);
        }
        catch (err) {
            console.warn('Supabase fetch error, using cache:', err);
        }
        finally {
            setIsLoadingCloud(false);
        }
    };
    useEffect(() => {
        if (!isSupabaseConfigured || !supabase) {
            setIsLoadingCloud(false);
            return;
        }
        fetchAllData();
        // Setup Supabase Realtime multi-client live sync
        const realtimeChannel = supabase
            .channel('valor-realtime-channel')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, payload => {
            if (payload.eventType === 'INSERT') {
                const raw = payload.new;
                const inserted = { ...raw, assignedTo: raw.stage === 'New' ? undefined : (raw.assignedTo || undefined) };
                setLeads(prev => prev.some(l => l.id === inserted.id) ? prev : [inserted, ...prev]);
            }
            else if (payload.eventType === 'UPDATE') {
                const raw = payload.new;
                const updated = { ...raw, assignedTo: raw.stage === 'New' ? undefined : (raw.assignedTo || undefined) };
                setLeads(prev => prev.map(l => l.id === updated.id ? { ...l, ...updated } : l));
            }
            else if (payload.eventType === 'DELETE') {
                const oldId = payload.old?.id;
                if (oldId)
                    setLeads(prev => prev.filter(l => l.id !== oldId));
            }
        })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, payload => {
            if (payload.eventType === 'INSERT') {
                const inserted = payload.new;
                setTasks(prev => prev.some(t => t.id === inserted.id) ? prev : [inserted, ...prev]);
            }
            else if (payload.eventType === 'UPDATE') {
                const updated = payload.new;
                setTasks(prev => prev.map(t => t.id === updated.id ? { ...t, ...updated } : t));
            }
        })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'activities' }, payload => {
            if (payload.eventType === 'INSERT') {
                const inserted = payload.new;
                setActivities(prev => prev.some(a => a.id === inserted.id) ? prev : [inserted, ...prev]);
            }
        })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'companies' }, payload => {
            if (payload.eventType === 'INSERT') {
                const inserted = payload.new;
                setCompanies(prev => prev.some(c => c.id === inserted.id) ? prev : [inserted, ...prev]);
            }
        })
            .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, payload => {
            if (payload.eventType === 'INSERT') {
                const inserted = payload.new;
                setUsers(prev => prev.some(u => u.id === inserted.id) ? prev : [...prev, inserted]);
            }
            else if (payload.eventType === 'UPDATE') {
                const updated = payload.new;
                setUsers(prev => prev.map(u => u.id === updated.id ? { ...u, ...updated } : u));
            }
        })
            .subscribe();
        return () => {
            if (supabase) {
                supabase.removeChannel(realtimeChannel);
            }
        };
    }, []);
    const logActivity = (action, target) => {
        const actorName = currentUser ? currentUser.name : 'System';
        const newAct = {
            id: Math.random().toString(36).substr(2, 9),
            time: 'Just now',
            action,
            target,
            user: actorName,
            timestamp: Date.now(),
        };
        setActivities(prev => [newAct, ...prev]);
        if (isSupabaseConfigured && supabase) {
            supabase.from('activities').insert([newAct]).then();
        }
    };
    // Step 1: Username & Password Verification
    const verifyFirstFactor = (username, pass) => {
        const found = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === pass);
        if (found && found.status === 'active') {
            return found;
        }
        return null;
    };
    // Step 2: Security PIN Verification
    const verifySecondFactorPin = (user, pin, remember = true) => {
        if (user.pin === pin.trim()) {
            setCurrentUser(user);
            const serialized = JSON.stringify(user);
            if (remember) {
                localStorage.setItem('valor_active_session', serialized);
            }
            else {
                sessionStorage.setItem('valor_active_session', serialized);
            }
            logActivity('User authenticated:', `${user.name} (${user.role}) logged in`);
            return true;
        }
        return false;
    };
    // Mandatory / Settings Credential Update
    const updateCredentials = (userId, newPassword, newPin) => {
        setUsers(prev => prev.map(u => {
            if (u.id === userId) {
                const updated = {
                    ...u,
                    password: newPassword,
                    pin: newPin,
                    mustChangeCredentials: false,
                };
                if (currentUser && currentUser.id === userId) {
                    setCurrentUser(updated);
                    localStorage.setItem('valor_active_session', JSON.stringify(updated));
                }
                return updated;
            }
            return u;
        }));
        if (isSupabaseConfigured && supabase) {
            supabase.from('users').update({
                password: newPassword,
                pin: newPin,
                mustChangeCredentials: false
            }).eq('id', userId).then();
        }
        logActivity('Security credential updated:', `Password & PIN updated for user ID ${userId}`);
    };
    // Superadmin creates user with assigned role & PIN
    const createUser = (userData) => {
        const newUser = {
            ...userData,
            id: Math.random().toString(36).substr(2, 9),
            avatar: (userData.name || 'U').charAt(0).toUpperCase(),
            status: 'active',
            mustChangeCredentials: true,
            createdAt: Date.now(),
        };
        setUsers(prev => [...prev, newUser]);
        if (isSupabaseConfigured && supabase) {
            supabase.from('users').insert([newUser]).then();
        }
        logActivity('User account created:', `Created user ${newUser.username} as ${newUser.role}`);
    };
    const updateUser = (userId, updates) => {
        if (!isSuperadmin)
            return;
        setUsers(prev => prev.map(u => {
            if (u.id === userId) {
                const updated = { ...u, ...updates };
                if (currentUser?.id === userId) {
                    setCurrentUser(updated);
                    localStorage.setItem('valor_active_session', JSON.stringify(updated));
                }
                return updated;
            }
            return u;
        }));
        if (isSupabaseConfigured && supabase) {
            supabase.from('users').update(updates).eq('id', userId).then();
        }
        logActivity('User account updated:', `Updated settings for user ID ${userId}`);
    };
    const deleteUser = (userId) => {
        if (!isSuperadmin)
            return;
        const target = users.find(u => u.id === userId);
        setUsers(prev => prev.filter(u => u.id !== userId));
        if (isSupabaseConfigured && supabase) {
            supabase.from('users').delete().eq('id', userId).then();
        }
        logActivity('User account deleted:', `Removed user ${target?.username || userId}`);
    };
    const logout = () => {
        if (currentUser) {
            logActivity('User logout:', `${currentUser.name} signed out`);
        }
        setCurrentUser(null);
        localStorage.removeItem('valor_active_session');
        sessionStorage.removeItem('valor_active_session');
    };
    const addLead = (leadData) => {
        const defaultRep = currentUser ? currentUser.username : 'swaroop';
        const newLead = {
            ...leadData,
            id: Math.random().toString(36).substr(2, 9),
            createdAt: Date.now(),
            // Strict Invariant: Stage 'New' implies Unclaimed
            assignedTo: leadData.stage === 'New' ? undefined : (leadData.assignedTo || defaultRep),
        };
        setLeads(prev => [newLead, ...prev]);
        logActivity('Created prospect:', newLead.company);
        if (isSupabaseConfigured && supabase) {
            supabase.from('leads').insert([{
                    ...newLead,
                    assignedTo: newLead.assignedTo || null
                }]).then();
        }
    };
    const addLeadsBatch = async (newLeadsData) => {
        const defaultRep = currentUser ? currentUser.username : 'swaroop';
        const newLeads = newLeadsData.map((l, idx) => ({
            ...l,
            id: Math.random().toString(36).substr(2, 9),
            createdAt: Date.now() - (idx * 500),
            // Strict Invariant: Stage 'New' implies Unclaimed
            assignedTo: l.stage === 'New' ? undefined : (l.assignedTo || defaultRep),
        }));
        setLeads(prev => [...newLeads, ...prev]);
        logActivity('Batch Lead Scrape:', `Discovered & integrated ${newLeads.length} new prospects into pipeline`);
        if (isSupabaseConfigured && supabase) {
            try {
                const supabaseRows = newLeads.map(l => ({
                    ...l,
                    assignedTo: l.assignedTo || null
                }));
                await supabase.from('leads').insert(supabaseRows);
            }
            catch (err) {
                console.error('Supabase batch insert error:', err);
            }
        }
        return newLeads;
    };
    const updateLeadStage = (id, stage) => {
        const caller = currentUser ? currentUser.username : 'swaroop';
        // If status is marked 'New', it is UNCLAIMED. Otherwise claimed by active user if unassigned.
        const newAssignedTo = stage === 'New' ? undefined : caller;
        setLeads(prev => prev.map(l => {
            if (l.id === id) {
                logActivity(`Moved deal to ${stage}:`, l.company);
                return {
                    ...l,
                    stage,
                    assignedTo: stage === 'New' ? undefined : (l.assignedTo || newAssignedTo),
                    lastContactedAt: Date.now()
                };
            }
            return l;
        }));
        if (isSupabaseConfigured && supabase) {
            const updates = { stage, lastContactedAt: Date.now() };
            if (stage === 'New') {
                updates.assignedTo = null;
            }
            else {
                const currentTarget = leads.find(l => l.id === id);
                if (!currentTarget?.assignedTo) {
                    updates.assignedTo = newAssignedTo;
                }
            }
            supabase.from('leads').update(updates).eq('id', id).then();
        }
    };
    const isSuperadmin = currentUser?.role === 'superadmin';
    const assignLead = (id, rep) => {
        // Superadmin can reassign to anyone; reps can self-assign when claiming outreach
        if (!isSuperadmin && currentUser && currentUser.username.toLowerCase() !== rep.toLowerCase())
            return;
        setLeads(prev => prev.map(l => {
            if (l.id === id) {
                logActivity(`Assigned prospect to ${rep}:`, l.company);
                return { ...l, assignedTo: rep };
            }
            return l;
        }));
        if (isSupabaseConfigured && supabase) {
            supabase.from('leads').update({ assignedTo: rep }).eq('id', id).then();
        }
    };
    const recordCallOutcome = (leadId, outcome, notes, newStage, followUp) => {
        const caller = currentUser ? currentUser.username : 'swaroop';
        const callerName = currentUser ? currentUser.name : 'Sales Rep';
        const now = Date.now();
        const stageMap = {
            'interested': 'Meeting Scheduled',
            'demo': 'Meeting Scheduled',
            'callback': 'Contacted',
            'no-answer': 'Contacted',
            'rejected': 'Lost',
            'wrong-number': 'Lost',
        };
        const finalStage = newStage || stageMap[outcome] || 'Contacted';
        setLeads(prev => prev.map(l => {
            if (l.id === leadId) {
                const outcomeHeader = `[${new Date(now).toLocaleDateString()} ${callerName}] ${outcome.toUpperCase()}`;
                const newNoteEntry = notes ? `${outcomeHeader}: ${notes}` : outcomeHeader;
                const combinedNotes = l.notes ? `${newNoteEntry}\n${l.notes}` : newNoteEntry;
                const updated = {
                    ...l,
                    assignedTo: finalStage === 'New' ? undefined : caller, // automatically claimed when status changes!
                    stage: finalStage,
                    lastContactedAt: now,
                    notes: combinedNotes,
                    ...(followUp ? { nextFollowUp: followUp } : {})
                };
                logActivity(`Call Outcome (${outcome}):`, `${l.company} claimed & updated by ${callerName}`);
                return updated;
            }
            return l;
        }));
        if (isSupabaseConfigured && supabase) {
            const target = leads.find(l => l.id === leadId);
            const outcomeHeader = `[${new Date(now).toLocaleDateString()} ${callerName}] ${outcome.toUpperCase()}`;
            const newNoteEntry = notes ? `${outcomeHeader}: ${notes}` : outcomeHeader;
            const combinedNotes = target?.notes ? `${newNoteEntry}\n${target.notes}` : newNoteEntry;
            supabase.from('leads').update({
                assignedTo: finalStage === 'New' ? null : caller,
                stage: finalStage,
                lastContactedAt: now,
                notes: combinedNotes,
                ...(followUp ? { nextFollowUp: followUp } : {})
            }).eq('id', leadId).then();
        }
    };
    const deleteLead = (id) => {
        if (!isSuperadmin)
            return; // Only superadmin can permanently delete leads
        const target = leads.find(l => l.id === id);
        setLeads(prev => prev.filter(l => l.id !== id));
        logActivity('Deleted prospect:', target ? target.company : id);
        if (isSupabaseConfigured && supabase) {
            supabase.from('leads').delete().eq('id', id).then();
        }
    };
    const updateLeadNotes = (id, notes, nextFollowUp) => {
        setLeads(prev => prev.map(l => {
            if (l.id === id) {
                const updated = {
                    ...l,
                    notes,
                    ...(nextFollowUp ? { nextFollowUp } : {}),
                    lastContactedAt: Date.now()
                };
                logActivity('Updated call note:', l.company);
                return updated;
            }
            return l;
        }));
        if (isSupabaseConfigured && supabase) {
            supabase.from('leads').update({
                notes,
                ...(nextFollowUp ? { nextFollowUp } : {}),
                lastContactedAt: Date.now()
            }).eq('id', id).then();
        }
    };
    const updateLead = (id, updates) => {
        setLeads(prev => prev.map(l => {
            if (l.id === id) {
                const updated = { ...l, ...updates };
                logActivity('Updated prospect details:', updated.company);
                return updated;
            }
            return l;
        }));
        if (isSupabaseConfigured && supabase) {
            supabase.from('leads').update(updates).eq('id', id).then();
        }
    };
    const recordCommsOutreach = (leadId, channel, summary) => {
        const caller = currentUser ? currentUser.username : 'swaroop';
        const now = Date.now();
        const label = channel === 'whatsapp' ? 'WhatsApp outreach:' : 'Email outreach:';
        setLeads(prev => prev.map(l => {
            if (l.id !== leadId)
                return l;
            const nextStage = l.stage === 'New' ? 'Contacted' : l.stage;
            const nextAssigned = l.assignedTo || caller;
            logActivity(label, summary ? `${l.company} — ${summary}` : l.company);
            return {
                ...l,
                stage: nextStage,
                assignedTo: nextAssigned,
                lastContactedAt: now,
            };
        }));
        if (isSupabaseConfigured && supabase) {
            const target = leads.find(l => l.id === leadId);
            const nextStage = !target || target.stage === 'New' ? 'Contacted' : target.stage;
            supabase
                .from('leads')
                .update({
                stage: nextStage,
                assignedTo: target?.assignedTo || caller,
                lastContactedAt: now,
            })
                .eq('id', leadId)
                .then();
        }
    };
    const addCompany = (companyData) => {
        const newCompany = { ...companyData, id: Math.random().toString(36).substr(2, 9) };
        setCompanies(prev => [newCompany, ...prev]);
        logActivity('Added organization:', companyData.name);
        if (isSupabaseConfigured && supabase) {
            supabase.from('companies').insert([newCompany]).then();
        }
    };
    const addTask = (taskData) => {
        const newTask = { ...taskData, id: Math.random().toString(36).substr(2, 9), completed: false };
        setTasks(prev => [newTask, ...prev]);
        logActivity('Added action item:', taskData.title);
        if (isSupabaseConfigured && supabase) {
            supabase.from('tasks').insert([newTask]).then();
        }
    };
    const toggleTask = (id) => {
        let nextCompleted = false;
        let taskTitle = '';
        setTasks(prev => prev.map(t => {
            if (t.id === id) {
                nextCompleted = !t.completed;
                taskTitle = t.title;
                return { ...t, completed: nextCompleted };
            }
            return t;
        }));
        if (taskTitle) {
            logActivity(nextCompleted ? 'Completed task:' : 'Reopened task:', taskTitle);
        }
        if (isSupabaseConfigured && supabase) {
            supabase.from('tasks').update({ completed: nextCompleted }).eq('id', id).then();
        }
    };
    const addEvent = (eventData) => {
        const newEvent = { ...eventData, id: Math.random().toString(36).substr(2, 9) };
        setEvents(prev => [newEvent, ...prev]);
        logActivity('Scheduled event:', eventData.title);
        if (isSupabaseConfigured && supabase) {
            supabase.from('events').insert([newEvent]).then();
        }
    };
    const hasContactInfo = (l) => Boolean((l.phone && l.phone !== 'N/A') || (l.website && l.website !== '') || (l.email && l.email !== ''));
    const validLeads = leads.filter(hasContactInfo);
    const incompleteLeads = leads.filter(l => !hasContactInfo(l));
    // Role-Scoped Leads:
    // Superadmin sees all 800+ leads across the company.
    // Regular Sales Reps strictly see leads assigned to them.
    const scopedLeads = useMemo(() => {
        if (!currentUser)
            return [];
        if (isSuperadmin)
            return validLeads;
        return validLeads.filter(l => (l.assignedTo || 'swaroop').toLowerCase() === currentUser.username.toLowerCase());
    }, [validLeads, currentUser, isSuperadmin]);
    const teamMembers = users.map(u => ({
        id: u.username,
        name: u.name,
        role: u.role === 'superadmin' ? 'Superadmin / Sales Director' : 'Sales Representative',
        avatar: u.avatar,
        status: (u.status === 'active' ? 'active' : 'offline'),
    }));
    return (<StoreContext.Provider value={{
            users,
            currentUser,
            isSuperadmin,
            verifyFirstFactor,
            verifySecondFactorPin,
            updateCredentials,
            createUser,
            updateUser,
            deleteUser,
            logout,
            teamMembers,
            leads: scopedLeads,
            allLeads: validLeads,
            incompleteLeads,
            addLead,
            addLeadsBatch,
            updateLeadStage,
            assignLead,
            recordCallOutcome,
            recordCommsOutreach,
            updateLead,
            updateLeadNotes,
            deleteLead,
            companies,
            addCompany,
            tasks,
            addTask,
            toggleTask,
            events,
            addEvent,
            activities,
            logActivity,
            selectedItem,
            setSelectedItem,
            isCloudSynced,
            isLoadingCloud,
            refreshData: fetchAllData,
        }}>
      {children}
    </StoreContext.Provider>);
};
