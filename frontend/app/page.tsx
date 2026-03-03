"use client";

import React, { useState, useEffect } from 'react';
import {
    LayoutDashboard,
    TrendingUp,
    Users,
    FileText,
    ArrowRight,
    Activity,
    Calendar,
    Briefcase,
    Building2,
    PieChart as LucidePieChart,
    Moon,
    Sun
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

interface Stat {
    label: string;
    value: string;
    sub: string;
    icon: any;
    color: string;
}

export default function Dashboard() {
    const [stats, setStats] = useState<Stat[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [user, setUser] = useState<{ username: string; role: string } | null>(null);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const router = useRouter();

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        // Simple decode
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = JSON.parse(atob(base64));
            setUser({ username: jsonPayload.sub, role: jsonPayload.role });
        } catch (e) {
            console.error(e);
        }

        // Fetch real stats
        const fetchStats = async () => {
            try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/dashboard/stats`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setStats([
                        { label: 'Active Projects', value: data.active_projects.toString(), sub: 'In progress', icon: Briefcase, color: 'text-quantem-red-600' },
                        { label: 'Total Managed Value', value: data.total_value, sub: 'Portfolio Value', icon: TrendingUp, color: 'text-emerald-600' },
                        { label: 'Reports', value: data.reports.toString(), sub: 'Available files', icon: FileText, color: 'text-amber-600' },
                        { label: 'Team Members', value: data.team_size.toString(), sub: 'Across projects', icon: Users, color: 'text-blue-600' },
                    ]);
                }
            } catch (err) {
                console.error("Failed to fetch dashboard stats", err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchStats();
    }, []);

    const actions = [
        { title: 'My Projects', desc: 'Track your active project portfolio', icon: Building2, href: '/projects' },
        { title: 'Financial Reports', desc: 'Access latest cost and audit files', icon: FileText, href: '/projects?tab=Reports' },
        { title: 'Project Team', desc: 'Contact your dedicated delivery team', icon: Users, href: '/projects?tab=Members' },
    ];


    if (isLoading) return (
        <div className="p-8 max-w-7xl mx-auto space-y-12 animate-pulse">
            <div className="h-[300px] bg-slate-200 rounded-[2.5rem] w-full"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map(i => <div key={i} className="h-40 bg-slate-200 rounded-[2rem]"></div>)}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 space-y-8">
                    <div className="h-[200px] bg-slate-200 rounded-[2rem] w-full"></div>
                </div>
                <div className="space-y-8">
                    <div className="h-[300px] bg-slate-200 rounded-[2.5rem] w-full"></div>
                    <div className="h-[200px] bg-slate-200 rounded-[2.5rem] w-full"></div>
                </div>
            </div>
        </div>
    );

    return (
        <div className={`transition-colors duration-500 min-h-[calc(100vh-80px)] ${isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
                className="p-8 max-w-7xl mx-auto space-y-12"
            >
                {/* Theme Toggle */}
                <div className="flex justify-end mb-[-2rem]">
                    <button
                        onClick={() => setIsDarkMode(!isDarkMode)}
                        className={`p-3 rounded-2xl flex items-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all ${isDarkMode ? 'bg-slate-900 text-quantem-red-500 border border-slate-800' : 'bg-white text-slate-400 border border-slate-200 shadow-sm hover:text-quantem-red-600'}`}
                    >
                        {isDarkMode ? <Sun size={14} /> : <Moon size={14} />}
                        {isDarkMode ? 'Light Mode' : 'Dark Mode'}
                    </button>
                </div>

                {/* Hero Section */}
                <div className="relative rounded-[2.5rem] bg-slate-900 p-12 text-white overflow-hidden shadow-2xl shadow-slate-900/20 group">
                    <div className="absolute top-0 right-0 p-20 opacity-5 group-hover:scale-110 transition-transform duration-1000">
                        <LayoutDashboard size={300} />
                    </div>
                    <div className="relative z-10 max-w-2xl">
                        <span className="px-4 py-1.5 bg-quantem-red-500 rounded-full text-[10px] font-black uppercase tracking-[0.2em] mb-6 inline-block shadow-lg shadow-quantem-red-500/20">Client Overview</span>
                        <h1 className="text-5xl font-black tracking-tight mb-4 leading-none">Welcome back, <span className="text-quantem-red-400 capitalize">{user?.username || 'Guest'}</span></h1>
                        <p className="text-slate-400 text-lg font-medium tracking-tight mb-10 leading-relaxed">
                            Your project portfolio status is healthy. There are <span className="text-white font-bold underline decoration-quantem-red-500 underline-offset-4">{stats.find(s => s.label === 'Active Projects')?.value || '...'} projects</span> currently in active construction with no critical delays reported.
                        </p>
                        <div className="flex gap-4">
                            <button
                                onClick={() => router.push('/projects')}
                                className="bg-white text-slate-900 px-8 py-4 rounded-[1.5rem] text-[11px] font-black uppercase tracking-widest hover:bg-slate-100 transition-all shadow-xl flex items-center gap-2"
                            >
                                Explore Projects
                                <ArrowRight size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {stats.map((stat, i) => (
                        <div key={i} className={`${isDarkMode ? 'bg-slate-900 border-slate-800 hover:shadow-slate-900/50' : 'bg-white border-slate-200 hover:shadow-slate-200/50'} p-8 rounded-[2rem] border shadow-sm hover:shadow-xl transition-all group`}>
                            <div className="flex items-center justify-between mb-6">
                                <div className={`p-3 rounded-2xl ${isDarkMode ? 'bg-slate-800 group-hover:bg-slate-700' : 'bg-slate-50 group-hover:bg-slate-100'} transition-colors ${stat.color}`}>
                                    <stat.icon size={22} />
                                </div>
                                <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">+2.4%</span>
                            </div>
                            <h4 className="text-3xl font-black text-slate-900 mb-1">{stat.value}</h4>
                            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
                            <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{stat.sub}</p>
                        </div>
                    ))}
                </div>

                {/* Main Dashboard Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                    {/* Recent Activity */}
                    <div className="lg:col-span-2 space-y-8">

                        {/* Recent Activity */}
                        <div className="space-y-6">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-[0.2em] flex items-center gap-3">
                                    <Activity size={18} className="text-quantem-red-500" /> Recent Portfolio Activity
                                </h3>
                                <button className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-900 transition-colors">View All Logs</button>
                            </div>

                            <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
                                {[
                                    { project: 'London Office Fit-out', action: 'Cost Report Published', time: '2 hours ago', user: 'Sarah Jones', type: 'report' },
                                    { project: 'Manchester Reno', action: 'Tender Documents Released', time: '5 hours ago', user: 'Admin', type: 'milestone' },
                                    { project: 'Avengers Campus', action: 'Material Delivery: Cladding', time: 'Yesterday', user: 'Pepper Potts', type: 'material' },
                                ].map((log, i) => (
                                    <div key={i} className="p-6 hover:bg-slate-50/50 transition-all flex items-center justify-between group">
                                        <div className="flex items-center gap-6">
                                            <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 group-hover:text-quantem-red-500 transition-colors">
                                                {log.type === 'report' ? <FileText size={20} /> : log.type === 'milestone' ? <Calendar size={20} /> : <Activity size={20} />}
                                            </div>
                                            <div>
                                                <p className="text-sm font-black text-slate-900">{log.action}</p>
                                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{log.project} • {log.user}</p>
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{log.time}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Quick Access Sidebar */}
                    <div className="space-y-8">
                        <div className="bg-slate-50 border border-slate-200 p-8 rounded-[2.5rem]">
                            <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.3em] mb-8 text-center underline decoration-quantem-red-500 decoration-2 underline-offset-8">Quick Navigation</h3>
                            <div className="space-y-4">
                                {actions.map((act, i) => (
                                    <button
                                        key={i}
                                        onClick={() => router.push(act.href)}
                                        className="w-full text-left bg-white p-5 rounded-2xl border border-slate-100 hover:border-quantem-red-200 hover:shadow-lg transition-all group flex items-center gap-5"
                                    >
                                        <div className="w-12 h-12 rounded-xl bg-slate-50 text-slate-300 group-hover:bg-quantem-red-50 group-hover:text-quantem-red-600 transition-all flex items-center justify-center">
                                            <act.icon size={20} />
                                        </div>
                                        <div>
                                            <p className="text-xs font-black text-slate-900 uppercase tracking-tight group-hover:text-quantem-red-600 transition-all">{act.title}</p>
                                            <p className="text-[10px] font-bold text-slate-400 mt-0.5">{act.desc}</p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="bg-gradient-to-br from-quantem-red-600 to-quantem-red-400 p-8 rounded-[2.5rem] text-white shadow-xl shadow-quantem-red-200/50">
                            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-6">
                                <LucidePieChart size={24} />
                            </div>
                            <h4 className="text-xl font-black tracking-tight mb-2 uppercase">Market Insights</h4>
                            <p className="text-white/70 text-xs font-medium leading-relaxed mb-8">Access latest Gleeds and RICS market monitor reports directly.</p>
                            <button
                                onClick={() => router.push('/market-hub')}
                                className="w-full bg-white text-quantem-red-600 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all"
                            >
                                View Market Hub
                            </button>
                        </div>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
