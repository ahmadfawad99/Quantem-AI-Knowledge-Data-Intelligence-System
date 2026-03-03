"use client";
import React, { useState, useEffect } from 'react';
import { Building2, Briefcase, Users, Plus, Edit2, ShieldCheck, Search, X, Check, AlertCircle, CheckCircle2, Trash2, Mail, TrendingUp, ArrowRight } from 'lucide-react';

export default function AdminConsole() {
    const [activeTab, setActiveTab] = useState('Companies');
    const [data, setData] = useState<any[]>([]);
    const [clients, setClients] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [toastMessage, setToastMessage] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<any>(null);
    const [quickAssignProject, setQuickAssignProject] = useState<any>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [allProjects, setAllProjects] = useState<any[]>([]);
    const [allUsers, setAllUsers] = useState<any[]>([]);
    const [onboardingFlow, setOnboardingFlow] = useState<{ active: boolean, step: number, companyId?: number, projectId?: number }>({ active: false, step: 0 });
    const [modalClientId, setModalClientId] = useState<number | string | null>(null);

    const tabs = [
        { name: 'Companies', icon: Building2 },
        { name: 'Projects', icon: Briefcase },
        { name: 'Market Hub', icon: TrendingUp },
        { name: 'User Management', icon: Users },
    ];

    const fetchData = async () => {
        setIsLoading(true);
        setError('');
        const token = localStorage.getItem('token');
        if (!token) { window.location.href = '/login'; return; }

        try {
            let endpoint = '';
            if (activeTab === 'Companies') endpoint = `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/clients`;
            else if (activeTab === 'Projects') endpoint = `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/projects`;
            else if (activeTab === 'User Management') endpoint = `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/users`;
            else if (activeTab === 'Market Hub') endpoint = `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/market-reports`;

            console.log(`Polling: ${endpoint}`);

            const response = await fetch(endpoint, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            if (!response.ok) {
                const text = await response.text();
                throw new Error(`Failed to fetch ${activeTab}: ${response.status} ${text}`);
            }
            const result = await response.json();
            setData(result);

            // If we are in Projects or Users tab, we also need the full list of clients for the dropdowns
            if (activeTab !== 'Companies') {
                const cRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/clients`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (cRes.ok) setClients(await cRes.json());
            }

            if (activeTab === 'User Management') {
                const pRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/projects`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (pRes.ok) setAllProjects(await pRes.json());
            }

            if (activeTab === 'Projects') {
                const uRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/users`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (uRes.ok) setAllUsers(await uRes.json());
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        // Handle action=new from dashboard
        const params = new URLSearchParams(window.location.search);
        if (params.get('action') === 'new' && params.get('tab') === activeTab) {
            setEditingItem(null);
            setIsModalOpen(true);
            // Clear param so it doesn't reopen on refresh
            const newUrl = window.location.pathname + (activeTab !== 'Companies' ? `?tab=${activeTab}` : '');
            window.history.replaceState({}, '', newUrl);
        }
    }, [activeTab]);

    const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const token = localStorage.getItem('token');
        const formData = new FormData(e.currentTarget);
        const payload: any = {};
        formData.forEach((value, key) => {
            if (key !== 'project_ids' && key !== 'user_ids') payload[key] = value;
        });

        if (activeTab === 'User Management') {
            const projectIds = formData.getAll('project_ids').map(id => parseInt(id as string));
            if (projectIds.length > 0) {
                payload.project_ids = projectIds;
            }
        }

        if (activeTab === 'Projects') {
            const userIds = formData.getAll('user_ids').map(id => parseInt(id as string));
            if (userIds.length > 0) {
                payload.user_ids = userIds;
            }
        }

        // Convert numeric fields
        if (payload.client_id === "" || payload.client_id === "NaN") payload.client_id = null;
        else if (payload.client_id) payload.client_id = parseInt(payload.client_id);

        if (payload.approved_budget) payload.approved_budget = parseFloat(payload.approved_budget) || 0;
        if (payload.total_forecast) payload.total_forecast = parseFloat(payload.total_forecast) || 0;
        if (payload.spend_to_date) payload.spend_to_date = parseFloat(payload.spend_to_date) || 0;
        if (payload.total_contingency) payload.total_contingency = parseFloat(payload.total_contingency) || 0;
        if (payload.contingency_remaining) payload.contingency_remaining = parseFloat(payload.contingency_remaining) || 0;

        try {
            let url = '';
            let method = editingItem?.id ? 'PUT' : 'POST';

            if (activeTab === 'Companies') {
                url = editingItem?.id ? `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/clients/${editingItem.id}` : `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/clients`;
            } else if (activeTab === 'Projects') {
                url = editingItem?.id ? `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/projects/${editingItem.id}` : `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/projects`;
            } else if (activeTab === 'User Management') {
                url = editingItem?.id ? `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/users/${editingItem.id}` : `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/users`;
            } else if (activeTab === 'Market Hub') {
                url = editingItem?.id ? `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/market-reports/${editingItem.id}` : `${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/market-reports`;
            }

            const res = await fetch(url, {
                method,
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            const resData = await res.json();
            if (!res.ok) {
                const errorMsg = typeof resData.detail === 'string'
                    ? resData.detail
                    : Array.isArray(resData.detail)
                        ? resData.detail.map((e: any) => `${e.loc.join('.')}: ${e.msg}`).join(', ')
                        : JSON.stringify(resData.detail || resData);
                throw new Error(errorMsg);
            }

            if (activeTab === 'Companies' && !editingItem?.id && onboardingFlow.active) {
                setOnboardingFlow({ active: true, step: 2, companyId: resData.id });
                setActiveTab('Projects');
                setEditingItem({ client_id: resData.id });
                fetchData();
                return;
            }

            if (activeTab === 'Projects' && !editingItem?.id && onboardingFlow.active) {
                setOnboardingFlow({ ...onboardingFlow, step: 3, projectId: resData.id });
                setActiveTab('User Management');
                setEditingItem({ client_id: onboardingFlow.companyId, assigned_projects: [resData.id] });
                fetchData();
                return;
            }

            if (activeTab === 'User Management' && !editingItem?.id) {
                setToastMessage(resData.email_sent ? "Email Sent Successfully!" : "User created, but email delivery failed.");
                setTimeout(() => setToastMessage(''), 5000);
            }

            setIsModalOpen(false);
            setEditingItem(null);
            setOnboardingFlow({ active: false, step: 0 });
            fetchData();
        } catch (err: any) {
            alert(err.message);
        }
    };
    const handleQuickAssignSave = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!quickAssignProject) return;

        const token = localStorage.getItem('token');
        const formData = new FormData(e.currentTarget);
        const userIds = formData.getAll('user_ids').map(id => parseInt(id as string));

        const payload = {
            ...quickAssignProject,
            user_ids: userIds
        };

        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/projects/${quickAssignProject.id}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });
            const resData = await res.json();
            if (!res.ok) {
                const errorMsg = typeof resData.detail === 'string'
                    ? resData.detail
                    : Array.isArray(resData.detail)
                        ? resData.detail.map((err: any) => `${err.loc?.join('.')}: ${err.msg}`).join(', ')
                        : JSON.stringify(resData.detail || resData);
                throw new Error(errorMsg);
            }
            setToastMessage('Project team updated successfully!');
            setTimeout(() => setToastMessage(''), 3000);
            setQuickAssignProject(null);
            fetchData();
        } catch (err: any) {
            alert(err.message);
        }
    };

    const handleDeleteUser = async (userId: number, username: string) => {
        if (!confirm(`Are you sure you want to delete user ${username}? This action cannot be undone.`)) return;

        setIsLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/users/${userId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.detail || 'Failed to delete user');
            }
            setToastMessage("User deleted successfully.");
            setTimeout(() => setToastMessage(''), 5000);
            fetchData();
        } catch (err: any) {
            alert(err.message);
            setIsLoading(false);
        }
    };

    const handleResendEmail = async (userId: number) => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/users/${userId}/resend-email`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.detail || 'Failed to resend email');
            }
            setToastMessage(data.email_sent ? "New Onboarding Email Sent!" : "Password reset, but email delivery failed.");
            setTimeout(() => setToastMessage(''), 5000);
            fetchData();
        } catch (err: any) {
            alert(err.message);
            setIsLoading(false);
        }
    };

    const filteredData = data.filter(item => {
        const query = searchQuery.toLowerCase();
        if (activeTab === 'Companies') return item.name?.toLowerCase().includes(query);
        if (activeTab === 'Projects') return item.name?.toLowerCase().includes(query) || item.client_name?.toLowerCase().includes(query);
        if (activeTab === 'User Management') return item.username?.toLowerCase().includes(query) || item.client_name?.toLowerCase().includes(query);
        if (activeTab === 'Market Hub') return item.title?.toLowerCase().includes(query) || item.report_type?.toLowerCase().includes(query);
        return true;
    });

    return (
        <div className="max-w-[1600px] mx-auto py-12 px-8 animate-in space-y-12 relative">
            {toastMessage && (
                <div className="fixed top-8 right-8 z-[200] bg-emerald-500 text-white px-8 py-4 rounded-2xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-top-10 duration-500">
                    <CheckCircle2 size={24} />
                    <span className="font-bold uppercase tracking-widest text-sm">{toastMessage}</span>
                </div>
            )}
            <div className="relative rounded-[2.5rem] bg-slate-900 p-12 text-white overflow-hidden shadow-2xl shadow-slate-900/20 group flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                <div className="absolute top-0 right-0 p-20 opacity-5 group-hover:scale-110 transition-transform duration-1000">
                    <ShieldCheck size={300} />
                </div>
                <div className="relative z-10 max-w-2xl space-y-3">
                    <span className="px-4 py-1.5 bg-quantem-red-500 rounded-full text-[10px] font-black uppercase tracking-[0.2em] mb-4 inline-block shadow-lg shadow-quantem-red-500/20">Admin Settings</span>
                    <h1 className="text-5xl font-black tracking-tight mb-4 leading-none">Admin Dashboard</h1>
                    <p className="text-slate-400 text-lg font-medium tracking-tight leading-relaxed">Manage companies, projects, and system users.</p>
                </div>
                <div className="relative z-10">
                    <button
                        onClick={() => {
                            setEditingItem(null);
                            if (activeTab === 'Companies') {
                                setOnboardingFlow({ active: true, step: 1 });
                            } else {
                                setOnboardingFlow({ active: false, step: 0 });
                                if (activeTab === 'User Management') setModalClientId("");
                            }
                            setIsModalOpen(true);
                        }}
                        className="bg-white text-slate-900 px-8 py-4 rounded-[1.5rem] text-[11px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all shadow-xl flex items-center gap-3 group"
                    >
                        <Plus size={18} className="group-hover:rotate-90 transition-transform" />
                        Add {activeTab === 'Companies' ? 'Company' : activeTab === 'Projects' ? 'Project' : activeTab === 'Market Hub' ? 'Market Report' : 'User'}
                    </button>
                </div>
            </div>

            <nav className="flex gap-2 p-1.5 bg-slate-100 rounded-3xl w-fit border border-slate-200/50 mt-6 md:mt-0">
                {tabs.map((tab) => (
                    <button
                        key={tab.name}
                        onClick={() => setActiveTab(tab.name)}
                        className={`flex items-center gap-3 px-8 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === tab.name
                            ? 'bg-white text-quantem-red-600 shadow-xl shadow-slate-200/50 border border-slate-100 ring-4 ring-quantem-red-500/5'
                            : 'text-slate-400 hover:text-slate-700'
                            }`}
                    >
                        <tab.icon size={16} />
                        {tab.name}
                    </button>
                ))}
            </nav>

            <section className="bg-white border border-slate-100 rounded-[3rem] shadow-2xl shadow-slate-200/40 overflow-hidden min-h-[500px]">
                <div className="p-6 border-b border-slate-50 bg-slate-50/20 flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="relative w-full md:w-96 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-quantem-red-500 transition-colors" size={16} />
                        <input
                            type="text"
                            placeholder={`Search ${activeTab.toLowerCase()}...`}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white border border-slate-100 rounded-2xl py-3.5 pl-12 pr-6 text-sm font-bold shadow-sm focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all placeholder:text-slate-200"
                        />
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="px-4 py-1.5 bg-slate-100 text-slate-500 text-[9px] font-black uppercase tracking-widest rounded-full">Records found</span>
                        <p className="text-[10px] text-slate-900 font-black uppercase tracking-widest">{filteredData.length} Total</p>
                    </div>
                </div>

                {isLoading ? (
                    <div className="h-96 flex flex-col items-center justify-center space-y-4">
                        <div className="w-10 h-10 border-4 border-quantem-red-600 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Loading...</p>
                    </div>
                ) : error ? (
                    <div className="h-96 flex flex-col items-center justify-center text-center px-12 space-y-4">
                        <AlertCircle size={48} className="text-red-300" />
                        <div>
                            <p className="text-lg font-black text-slate-900 uppercase">Error</p>
                            <p className="text-sm text-slate-500 max-w-xs">{error}</p>
                        </div>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        {filteredData.length === 0 ? (
                            <div className="h-96 flex flex-col items-center justify-center text-center px-6 animate-in fade-in duration-500">
                                <div className="w-24 h-24 bg-slate-50 flex items-center justify-center rounded-full mb-6 relative">
                                    <div className="absolute inset-0 bg-quantem-red-500/10 rounded-full animate-ping opacity-50"></div>
                                    <AlertCircle className="text-quantem-red-500" size={32} />
                                </div>
                                <h3 className="text-2xl font-black text-slate-900 tracking-tight mb-3">
                                    {activeTab === 'Companies' ? 'No Companies Present' :
                                        activeTab === 'Projects' ? 'No Projects Assigned' : 'No Users Created'}
                                </h3>
                                <p className="text-slate-500 max-w-sm mb-8 font-medium">
                                    {activeTab === 'Companies' ? "Start by adding a client organization. Every project must belong to a company in this database." :
                                        activeTab === 'Projects' ? (clients.length === 0 ? "You need to create a Company first before you can add a Project to it." : "Create the first project and assign it to an existing client company.") :
                                            "System is empty. Invite human beings (Managers or Clients) so they can access the platform."}
                                </p>
                                <button
                                    onClick={() => {
                                        if (activeTab === 'Projects' && clients.length === 0) {
                                            setActiveTab('Companies');
                                        } else {
                                            setEditingItem(null);
                                            if (activeTab === 'Companies') {
                                                setOnboardingFlow({ active: true, step: 1 });
                                            } else {
                                                setOnboardingFlow({ active: false, step: 0 });
                                            }
                                            setIsModalOpen(true);
                                        }
                                    }}
                                    className="px-8 py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-[1.5rem] text-[11px] font-black uppercase tracking-widest transition-all shadow-xl shadow-slate-900/20 group flex items-center gap-3"
                                >
                                    <Plus size={18} className="group-hover:rotate-90 transition-transform" />
                                    {activeTab === 'Projects' && clients.length === 0 ? 'Go Create a Company' : `Add First ${activeTab === 'Companies' ? 'Company' : activeTab === 'Projects' ? 'Project' : 'User'}`}
                                </button>
                            </div>
                        ) : (
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-slate-50/50 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 border-b border-slate-100">
                                        <th className="px-10 py-5">{activeTab === 'Market Hub' ? 'Report Title' : 'Name'}</th>
                                        {activeTab === 'Projects' && <th className="px-10 py-5">Assigned Team</th>}
                                        {activeTab === 'Market Hub' && <th className="px-10 py-5">Intelligence Type</th>}
                                        <th className="px-10 py-5">Status / Period</th>
                                        <th className="px-10 py-5">Details</th>
                                        <th className="px-10 py-5 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {filteredData.map((item) => (
                                        <tr key={item.id} className="hover:bg-slate-50/50 transition-all group">
                                            <td className="px-10 py-8">
                                                <div className="flex items-center gap-5">
                                                    <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-400 uppercase text-sm border border-slate-50 shrink-0">
                                                        {(item.name || item.first_name || item.username || item.title).substring(0, 2)}
                                                    </div>
                                                    <div>
                                                        <p className="text-[15px] font-black text-slate-900 leading-none mb-1.5 group-hover:text-quantem-red-600 transition-colors">
                                                            {activeTab === 'Companies' ? item.name : activeTab === 'Projects' ? item.name : activeTab === 'Market Hub' ? item.title : `${item.first_name || ''} ${item.last_name || ''}`.trim() || item.username}
                                                        </p>
                                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-2">
                                                            {activeTab === 'Companies' ? 'Company' : activeTab === 'Projects' ? `QTM-${item.id}` : activeTab === 'Market Hub' ? item.quarter : item.role}
                                                            {item.client_name && <><span className="w-1 h-1 bg-slate-100 rounded-full"></span> {item.client_name}</>}
                                                        </p>
                                                        {activeTab === 'User Management' && item.requires_password_change === 1 && (
                                                            <span className="mt-2 inline-block px-3 py-1 bg-amber-100 text-amber-700 text-[9px] font-black uppercase tracking-widest rounded-full">Pending Onboarding</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            {activeTab === 'Projects' && (
                                                <td className="px-10 py-8">
                                                    {(() => {
                                                        const pUsers = allUsers.filter(u => item.assigned_users?.includes(u.id));
                                                        return (
                                                            <div className="flex -space-x-2 items-center">
                                                                {pUsers.map((u, i) => {
                                                                    const initials = ((u.first_name?.[0] || '') + (u.last_name?.[0] || '')).toUpperCase() || u.username.substring(0, 2).toUpperCase();
                                                                    const colors = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-purple-500', 'bg-pink-500', 'bg-indigo-500'];
                                                                    const bgColor = colors[u.id % colors.length];
                                                                    return (
                                                                        <div key={u.id} className={`w-8 h-8 rounded-full ${bgColor} border-2 border-white flex items-center justify-center text-[10px] font-black text-white shrink-0 shadow-sm transition-transform hover:scale-110 hover:z-50`} style={{ zIndex: 20 - i }} title={`${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username}>
                                                                            {initials}
                                                                        </div>
                                                                    );
                                                                })}
                                                                <button onClick={(e) => { e.stopPropagation(); setQuickAssignProject(item); }} className="w-8 h-8 rounded-full bg-slate-50 border-2 border-white flex items-center justify-center text-slate-400 hover:text-quantem-red-500 hover:bg-quantem-red-50 transition-all shrink-0 shadow-sm relative hover:scale-110 z-0" title="Assign users to project">
                                                                    <Plus size={14} />
                                                                </button>
                                                            </div>
                                                        );
                                                    })()}
                                                </td>
                                            )}
                                            {activeTab === 'Market Hub' && (
                                                <td className="px-10 py-8">
                                                    <span className="px-3 py-1.5 bg-quantem-red-50 text-quantem-red-600 text-[9px] font-black uppercase tracking-widest rounded-lg border border-quantem-red-100">
                                                        {item.report_type}
                                                    </span>
                                                </td>
                                            )}
                                            <td className="px-10 py-8">
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-2 h-2 rounded-full ${item.is_active !== 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`}></div>
                                                    <span className={`${item.is_active !== 0 ? 'text-emerald-600' : 'text-slate-400'} text-[10px] font-black uppercase tracking-widest`}>
                                                        {activeTab === 'Market Hub' ? (item.is_featured ? 'Pinned' : 'Standard') : (item.is_active !== 0 ? 'Active' : 'Inactive')}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-10 py-8">
                                                <p className="text-[10px] text-slate-900 font-bold tracking-tight">
                                                    {activeTab === 'Companies' ? `Added: ${new Date(item.created_at).toLocaleDateString()}` :
                                                        activeTab === 'Projects' ? `Stage: ${item.stage}` : activeTab === 'Market Hub' ? `Published: ${item.quarter}` : 'User Account'}
                                                </p>
                                                <p className="text-[9px] text-slate-400 italic font-medium">System Record</p>
                                            </td>
                                            <td className="px-10 py-8 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    {activeTab === 'Market Hub' && (
                                                        <button
                                                            onClick={async (e) => {
                                                                e.stopPropagation();
                                                                if (!confirm('Delete this market report?')) return;
                                                                const token = localStorage.getItem('token');
                                                                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/market-reports/${item.id}`, {
                                                                    method: 'DELETE',
                                                                    headers: { 'Authorization': `Bearer ${token}` }
                                                                });
                                                                if (res.ok) fetchData();
                                                            }}
                                                            className="p-3 bg-slate-50 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all border border-transparent hover:border-red-100 group/btn shadow-sm"
                                                            title="Delete Market Report"
                                                        >
                                                            <Trash2 size={18} className="group-hover/btn:scale-110 transition-transform" />
                                                        </button>
                                                    )}
                                                    {activeTab === 'User Management' && (
                                                        <>
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); handleResendEmail(item.id); }}
                                                                className="p-3 bg-slate-50 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all border border-transparent hover:border-blue-100 group/btn shadow-sm"
                                                                title="Resend Onboarding Email"
                                                            >
                                                                <Mail size={18} className="group-hover/btn:scale-110 transition-transform" />
                                                            </button>
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); handleDeleteUser(item.id, item.username); }}
                                                                className="p-3 bg-slate-50 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all border border-transparent hover:border-red-100 group/btn shadow-sm"
                                                                title="Delete User"
                                                            >
                                                                <Trash2 size={18} className="group-hover/btn:scale-110 transition-transform" />
                                                            </button>
                                                        </>
                                                    )}
                                                    {activeTab === 'Projects' && (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); window.location.href = `/admin/projects/${item.id}`; }}
                                                            className="p-3 bg-slate-50 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all border border-transparent hover:border-blue-100 group/btn shadow-sm"
                                                            title="Open Project Workspace Dashboard"
                                                        >
                                                            <TrendingUp size={18} className="group-hover/btn:scale-110 transition-transform" />
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setEditingItem(item);
                                                            setModalClientId(item.client_id || "");
                                                            setIsModalOpen(true);
                                                        }}
                                                        className="p-3 bg-slate-50 text-slate-400 hover:text-quantem-red-600 hover:bg-quantem-red-50 rounded-2xl transition-all border border-transparent hover:border-quantem-red-100 group/btn shadow-sm"
                                                        title="Edit Settings & Assign Users"
                                                    >
                                                        <Edit2 size={18} className="group-hover/btn:scale-110 transition-transform" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                )}
            </section>

            {/* Management Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-12">
                    <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xl animate-in fade-in" onClick={() => { setIsModalOpen(false); setOnboardingFlow({ active: false, step: 0 }); setModalClientId(null); }}></div>
                    <div className="relative bg-white w-full max-w-2xl rounded-[3rem] shadow-[0_32px_128px_-16px_rgba(0,0,0,0.3)] overflow-hidden animate-in zoom-in duration-300">
                        <header className="px-12 py-10 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
                            <div>
                                <h3 className="text-3xl font-black text-slate-900 tracking-tighter capitalize">
                                    {onboardingFlow.active ? `Setup Step ${onboardingFlow.step}: Add ${activeTab === 'Companies' ? 'Company' : activeTab === 'Projects' ? 'Project' : 'User'}` : `${editingItem ? 'Edit' : 'Add'} ${activeTab === 'Companies' ? 'Company' : activeTab === 'Projects' ? 'Project' : activeTab === 'Market Hub' ? 'Market Report' : 'User'}`}
                                </h3>
                                {onboardingFlow.active ? (
                                    <div className="flex items-center gap-2 mt-4 w-64">
                                        <div className={`h-1.5 flex-1 rounded-full ${onboardingFlow.step >= 1 ? 'bg-quantem-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-slate-200'}`}></div>
                                        <div className={`h-1.5 flex-1 rounded-full ${onboardingFlow.step >= 2 ? 'bg-quantem-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-slate-200'}`}></div>
                                        <div className={`h-1.5 flex-1 rounded-full ${onboardingFlow.step >= 3 ? 'bg-quantem-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-slate-200'}`}></div>
                                    </div>
                                ) : (
                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Admin Access Required</p>
                                )}
                            </div>
                            <button onClick={() => { setIsModalOpen(false); setOnboardingFlow({ active: false, step: 0 }); setModalClientId(null); }} className="p-4 bg-white hover:bg-red-50 text-slate-300 hover:text-red-500 rounded-3xl transition-all border border-slate-100">
                                <X size={24} />
                            </button>
                        </header>

                        <form onSubmit={handleSave} className="p-12 space-y-8">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                {activeTab === 'Companies' && (
                                    <>
                                        <div className="space-y-2 col-span-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Company Name</label>
                                            <input name="name" defaultValue={editingItem?.name} required placeholder="e.g. Acme corp" className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Status</label>
                                            <select name="is_active" defaultValue={editingItem?.is_active ?? 1} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all cursor-pointer text-slate-900">
                                                <option value="1" className="text-slate-900 bg-white">Active</option>
                                                <option value="0" className="text-slate-900 bg-white">Inactive</option>
                                            </select>
                                        </div>
                                    </>
                                )}

                                {activeTab === 'Projects' && (
                                    <>
                                        <div className="space-y-2 col-span-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Project Name</label>
                                            <input name="name" defaultValue={editingItem?.name} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Client Company</label>
                                            <select name="client_id" defaultValue={editingItem?.client_id} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all cursor-pointer text-slate-900">
                                                {clients.map(c => <option key={c.id} value={c.id} className="text-slate-900 bg-white">{c.name}</option>)}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Project Code</label>
                                            <input name="internal_reference" defaultValue={editingItem?.internal_reference} placeholder="e.g. QTM-2024-001" className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Location</label>
                                            <input name="location" defaultValue={editingItem?.location} placeholder="e.g. Central London" className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Project Stage</label>
                                            <select name="stage" defaultValue={editingItem?.stage || 'Feasibility'} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all cursor-pointer text-slate-900">
                                                {['Feasibility', 'Design', 'Tender', 'Construction', 'Completion'].map(s => <option key={s} value={s} className="text-slate-900 bg-white">{s}</option>)}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Approved Budget (£)</label>
                                            <input name="approved_budget" type="number" defaultValue={editingItem?.approved_budget} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Total Forecast (£)</label>
                                            <input name="total_forecast" type="number" defaultValue={editingItem?.total_forecast} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <input type="hidden" name="spend_to_date" value={editingItem?.spend_to_date || 0} />
                                        <input type="hidden" name="total_contingency" value={editingItem?.total_contingency || 0} />
                                        <input type="hidden" name="contingency_remaining" value={editingItem?.contingency_remaining || 0} />

                                        <div className="space-y-2 col-span-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Assign Users</label>
                                            <select name="user_ids" multiple defaultValue={editingItem?.assigned_users || []} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all cursor-pointer text-slate-900 min-h-[100px]">
                                                {allUsers.map(u => <option key={u.id} value={u.id} className="text-slate-900 bg-white p-2">{(u.first_name || u.last_name) ? `${u.first_name} ${u.last_name}`.trim() : u.username} ({u.role})</option>)}
                                            </select>
                                            <p className="text-[9px] text-slate-400 italic">Hold Ctrl/Cmd to select multiple</p>
                                        </div>
                                    </>
                                )}

                                {activeTab === 'User Management' && (
                                    <>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Username</label>
                                            <input name="username" defaultValue={editingItem?.username} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Role</label>
                                            <select name="role" defaultValue={editingItem?.role || 'Client_User'} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all cursor-pointer text-slate-900">
                                                <option value="Quantem_Admin" className="text-slate-900 bg-white">Quantem_Admin</option>
                                                <option value="Company_Owner" className="text-slate-900 bg-white">Company_Owner</option>
                                                <option value="Project_Owner" className="text-slate-900 bg-white">Project_Owner</option>
                                                <option value="Project_Assistant" className="text-slate-900 bg-white">Project_Assistant</option>
                                                <option value="Client_User" className="text-slate-900 bg-white">Client_User</option>
                                            </select>
                                            <p className="text-[9px] text-slate-400 italic">Quantem_Admin (global), Company_Owner (Manager w/ write access to assigned projects), Client_User (read-only view for their company only).</p>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">First Name</label>
                                            <input name="first_name" defaultValue={editingItem?.first_name} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Last Name</label>
                                            <input name="last_name" defaultValue={editingItem?.last_name} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2 col-span-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email</label>
                                            <input name="email" type="email" defaultValue={editingItem?.email} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2 col-span-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{editingItem?.id ? 'New Password (leave blank to keep current)' : 'Password'}</label>
                                            <input name="password" type="password" required={!editingItem?.id} placeholder={editingItem?.id ? "••••••••" : "Enter password"} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Company</label>
                                            <select
                                                name="client_id"
                                                value={modalClientId || ""}
                                                onChange={(e) => setModalClientId(e.target.value)}
                                                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all cursor-pointer text-slate-900"
                                            >
                                                <option value="" className="text-slate-900 bg-white">Quantem Internal</option>
                                                {clients.map(c => <option key={c.id} value={c.id} className="text-slate-900 bg-white">{c.name}</option>)}
                                            </select>
                                            <p className="text-[9px] text-slate-400 italic">Leave as "Quantem Internal" for Admin and Manager roles. Select a Company for Client Users to grant them read-only access to that company's entire project portfolio.</p>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Assign Projects</label>
                                            <div className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 min-h-[160px] max-h-[220px] overflow-y-auto space-y-2">
                                                {allProjects
                                                    .filter(p => !modalClientId || p.client_id === parseInt(modalClientId as string))
                                                    .map(p => (
                                                        <label key={p.id} className="flex items-center gap-3 p-2 hover:bg-white rounded-xl transition-all cursor-pointer group">
                                                            <input
                                                                type="checkbox"
                                                                name="project_ids"
                                                                value={p.id}
                                                                defaultChecked={editingItem?.assigned_projects?.includes(p.id)}
                                                                className="w-4 h-4 rounded border-slate-300 text-quantem-red-600 focus:ring-quantem-red-500"
                                                            />
                                                            <div className="flex flex-col">
                                                                <span className="text-xs font-bold text-slate-700 group-hover:text-quantem-red-600 transition-colors">{p.name}</span>
                                                                <span className="text-[9px] text-slate-400 font-medium uppercase tracking-wider">{p.client_name}</span>
                                                            </div>
                                                        </label>
                                                    ))
                                                }
                                                {allProjects.filter(p => !modalClientId || p.client_id === parseInt(modalClientId as string)).length === 0 && (
                                                    <p className="text-[10px] text-slate-400 italic text-center py-8">No projects found for this company.</p>
                                                )}
                                            </div>
                                            <p className="text-[9px] text-slate-400 italic">Toggle projects to assign this user to specific project dashboards.</p>
                                        </div>
                                    </>
                                )}

                                {activeTab === 'Market Hub' && (
                                    <>
                                        <div className="space-y-2 col-span-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Report Title</label>
                                            <input name="title" defaultValue={editingItem?.title} required placeholder="e.g. Q1 2024 Market Overview" className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Report Type</label>
                                            <select name="report_type" defaultValue={editingItem?.report_type || 'RICS Monitor'} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all cursor-pointer text-slate-900">
                                                {['RICS Monitor', 'Gleeds Report', 'Sector Analysis', 'Market Insights'].map(t => <option key={t} value={t} className="text-slate-900 bg-white">{t}</option>)}
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Publishing Period</label>
                                            <input name="quarter" defaultValue={editingItem?.quarter} required placeholder="e.g. Q1 2024" className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2 col-span-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Attachment Path</label>
                                            <input name="file_path" defaultValue={editingItem?.file_path || "market/reports/report.pdf"} required className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Featured</label>
                                            <select name="is_featured" defaultValue={editingItem?.is_featured ?? 0} className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all cursor-pointer text-slate-900">
                                                <option value="1" className="text-slate-900 bg-white">Yes - Pin to Head</option>
                                                <option value="0" className="text-slate-900 bg-white">No - Standard List</option>
                                            </select>
                                        </div>
                                    </>
                                )}
                            </div>

                            <div className="pt-8 border-t border-slate-100 flex gap-4">
                                <button type="submit" className="flex-1 btn-primary-light py-5 rounded-[2rem] flex items-center justify-center gap-3 group">
                                    <Check size={20} />
                                    <span className="text-[11px] font-black uppercase tracking-widest">
                                        {onboardingFlow.active && onboardingFlow.step < 3 ? 'Save & Continue Setup' : 'Save Changes'}
                                    </span>
                                </button>
                                <button type="button" onClick={() => { setIsModalOpen(false); setOnboardingFlow({ active: false, step: 0 }); }} className="px-10 py-5 bg-slate-100 text-slate-500 font-bold uppercase tracking-widest text-[10px] rounded-[2rem] hover:bg-slate-200 transition-all">
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Quick Assign Modal */}
            {quickAssignProject && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 sm:p-12">
                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-md animate-in fade-in" onClick={() => setQuickAssignProject(null)}></div>
                    <div className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <header className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                            <div>
                                <h3 className="text-xl font-black text-slate-900 tracking-tight">Assign Team</h3>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 text-quantem-red-500">{quickAssignProject.name}</p>
                            </div>
                            <button onClick={() => setQuickAssignProject(null)} className="p-2 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-xl transition-all">
                                <X size={20} />
                            </button>
                        </header>

                        <form onSubmit={handleQuickAssignSave} className="p-8 space-y-6">
                            <div className="space-y-4">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Select Members</label>
                                <div className="space-y-1 max-h-[280px] overflow-y-auto border border-slate-100 rounded-2xl p-2 bg-slate-50/50">
                                    {allUsers.map(u => {
                                        const isSelected = quickAssignProject.assigned_users?.includes(u.id);
                                        const name = (u.first_name || u.last_name) ? `${u.first_name} ${u.last_name}`.trim() : u.username;
                                        return (
                                            <label key={u.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-white cursor-pointer transition-all border border-transparent hover:border-slate-100 group hover:shadow-sm">
                                                <div className="relative flex items-center justify-center">
                                                    <input
                                                        type="checkbox"
                                                        name="user_ids"
                                                        value={u.id}
                                                        defaultChecked={isSelected}
                                                        className="peer appearance-none w-5 h-5 border-2 border-slate-300 rounded focus:ring-4 focus:ring-quantem-red-500/20 checked:bg-quantem-red-500 checked:border-quantem-red-500 transition-all cursor-pointer"
                                                    />
                                                    <Check size={14} className="absolute text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none stroke-[3]" />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-[13px] font-black text-slate-900 truncate">{name}</p>
                                                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest truncate">{u.role.replace('_', ' ')}</p>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="pt-2 flex gap-3">
                                <button type="submit" className="flex-1 bg-slate-900 text-white py-4 rounded-xl flex items-center justify-center gap-2 font-black uppercase tracking-widest text-[10px] hover:bg-slate-800 transition-all">
                                    <Check size={16} /> Save Team
                                </button>
                                <button type="button" onClick={() => setQuickAssignProject(null)} className="px-6 py-4 bg-slate-50 text-slate-500 font-bold uppercase tracking-widest text-[10px] rounded-xl hover:bg-slate-100 transition-all">
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
