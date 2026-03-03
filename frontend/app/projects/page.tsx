"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    LayoutDashboard,
    ArrowRight,
    Users,
    Calendar,
    Search,
    Filter,
    ChevronRight,
    Building2,
    X,
    Mail,
    Phone,
    MapPin
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';

interface Project {
    id: number;
    name: string;
    client_name: string;
    stage: string;
    approved_budget: number;
    total_forecast: number;
    spend_to_date: number;
    contingency_remaining: number;
    planned_start_date: string;
    planned_finish_date: string;
    last_updated: string;
}

interface Member {
    id: number;
    name: string;
    role: string;
    email: string;
    phone: string;
}

export default function MyProjectsPage() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedProject, setSelectedProject] = useState<Project | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [isMembersOpen, setIsMembersOpen] = useState(false);
    const [selectedMember, setSelectedMember] = useState<Member | null>(null);
    const router = useRouter();
    const { setTheme } = useTheme();

    useEffect(() => {
        setTheme('light');
        fetchProjects();
    }, [setTheme]);

    const fetchProjects = async () => {
        const token = localStorage.getItem('token');
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/projects`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setProjects(data);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const fetchMembers = async (projectId: number) => {
        const token = localStorage.getItem('token');
        // Since we don't have a dedicated /members endpoint yet that only returns members,
        // we can use the /projects/{id} endpoint which already returns contacts.
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/projects/${projectId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setMembers(data.contacts || []);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleViewMembers = (project: Project) => {
        setSelectedProject(project);
        fetchMembers(project.id);
        setIsMembersOpen(true);
        setSelectedMember(null);
    };

    const filteredProjects = projects.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.client_name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(val);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="p-8 max-w-7xl mx-auto"
        >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">My Projects</h1>
                    <p className="text-slate-500 font-medium mt-1 text-sm">Review and manage your active projects</p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative group w-full md:w-80">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-quantem-red-500 transition-colors" size={16} />
                        <input
                            type="text"
                            placeholder="Find projects..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-10 pr-4 text-sm font-medium outline-none focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 transition-all shadow-sm placeholder:text-slate-300"
                        />
                    </div>
                </div>
            </div>

            {
                loading ? (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 animate-pulse">
                        {[1, 2, 3, 4].map(i => (
                            <div key={i} className="h-[320px] bg-slate-200 rounded-[2rem] w-full border border-slate-100"></div>
                        ))}
                    </div>
                ) : filteredProjects.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-3xl p-20 text-center shadow-sm">
                        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <Building2 size={32} className="text-slate-300" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900">No projects found</h3>
                        <p className="text-slate-500 mt-2 max-w-xs mx-auto text-sm font-medium">We couldn't find any projects matching your current view or search.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                        {filteredProjects.map((p) => (
                            <div key={p.id} className="bg-white border border-slate-200 rounded-3xl p-6 hover:shadow-xl hover:shadow-slate-200/50 transition-all group border-b-4 border-b-slate-50 active:scale-[0.99]">
                                <div className="flex justify-between items-start mb-6">
                                    <div>
                                        <div className="flex items-center gap-3 mb-2">
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${p.stage === 'Construction' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                                                p.stage === 'Complete' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                                                    'bg-slate-100 text-slate-600 border border-slate-200'
                                                }`}>
                                                {p.stage}
                                            </span>
                                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">REF: {p.id.toString().padStart(3, '0')}</span>
                                        </div>
                                        <h3 className="text-xl font-bold text-slate-900 group-hover:text-quantem-red-600 transition-colors uppercase tracking-tight">{p.name}</h3>
                                        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">{p.client_name}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Forecast</p>
                                        <p className="text-lg font-black text-slate-900">{formatCurrency(p.total_forecast)}</p>
                                        <p className={`text-[10px] font-bold mt-1 ${p.total_forecast > p.approved_budget ? 'text-red-500' : 'text-emerald-500'}`}>
                                            {p.total_forecast > p.approved_budget ? '+' : ''}{(((p.total_forecast - p.approved_budget) / p.approved_budget) * 100).toFixed(1)}% vs budget
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-4 mb-8">
                                    <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                                            <Calendar size={10} /> PLANNED START
                                        </p>
                                        <p className="text-xs font-bold text-slate-700">{p.planned_start_date ? new Date(p.planned_start_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'TBC'}</p>
                                    </div>
                                    <div className="bg-slate-50/50 rounded-2xl p-4 border border-slate-100">
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                                            <Calendar size={10} /> PLANNED FINISH
                                        </p>
                                        <p className="text-xs font-bold text-slate-700">{p.planned_finish_date ? new Date(p.planned_finish_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'TBC'}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 mt-auto">
                                    <button
                                        onClick={() => router.push(`/projects/${p.id}`)}
                                        className="flex-1 bg-slate-900 text-white py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                                    >
                                        View Details
                                        <ArrowRight size={14} />
                                    </button>
                                    <button
                                        onClick={() => handleViewMembers(p)}
                                        className="px-6 bg-white border border-slate-200 text-slate-600 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2 group/btn"
                                    >
                                        <Users size={14} className="group-hover/btn:text-quantem-red-500 transition-colors" />
                                        Members
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )
            }

            {/* Members Side Panel */}
            {
                isMembersOpen && (
                    <div className="fixed inset-0 z-[60] flex justify-end animate-in fade-in duration-300">
                        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsMembersOpen(false)}></div>
                        <div className="relative w-full max-w-md bg-white h-screen shadow-2xl flex flex-col animate-in slide-in-from-right duration-500">
                            <div className="p-8 border-b border-slate-100">
                                <div className="flex items-center justify-between mb-6">
                                    <button onClick={() => setIsMembersOpen(false)} className="p-2 hover:bg-slate-50 rounded-xl transition-all">
                                        <X size={20} className="text-slate-400" />
                                    </button>
                                    <span className="text-[10px] font-black text-quantem-red-500 border border-quantem-red-100 bg-quantem-red-50 px-3 py-1 rounded-full uppercase tracking-widest">Project Team</span>
                                </div>
                                <h2 className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-1 uppercase">{selectedProject?.name}</h2>
                                <p className="text-slate-400 text-[11px] font-black uppercase tracking-widest">Members</p>
                            </div>

                            <div className="flex-1 overflow-y-auto p-6 space-y-3">
                                {members.length === 0 ? (
                                    <div className="text-center py-20">
                                        <Users size={40} className="text-slate-100 mx-auto mb-4" />
                                        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">No members assigned yet</p>
                                    </div>
                                ) : (
                                    members.map((m) => (
                                        <div
                                            key={m.id}
                                            onClick={() => setSelectedMember(selectedMember?.id === m.id ? null : m)}
                                            className={`p-4 rounded-2xl border transition-all cursor-pointer group ${selectedMember?.id === m.id
                                                ? 'bg-quantem-red-600 border-quantem-red-600 shadow-lg shadow-quantem-red-200'
                                                : 'bg-white border-slate-100 hover:border-quantem-red-200 hover:bg-slate-50'
                                                }`}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm shadow-sm transition-colors ${selectedMember?.id === m.id ? 'bg-white/20 text-white' : 'bg-slate-50 text-quantem-red-600 group-hover:bg-white'
                                                        }`}>
                                                        {m.name.split(' ').map(n => n[0]).join('')}
                                                    </div>
                                                    <div>
                                                        <p className={`text-sm font-black transition-colors ${selectedMember?.id === m.id ? 'text-white' : 'text-slate-900'}`}>{m.name}</p>
                                                        <p className={`text-[10px] font-bold uppercase tracking-widest transition-colors ${selectedMember?.id === m.id ? 'text-white/70' : 'text-slate-400'}`}>{m.role}</p>
                                                    </div>
                                                </div>
                                                <ChevronRight size={16} className={`transition-all ${selectedMember?.id === m.id ? 'text-white rotate-90' : 'text-slate-300'}`} />
                                            </div>

                                            {selectedMember?.id === m.id && (
                                                <div className="mt-6 pt-6 border-t border-white/10 space-y-4 animate-in slide-in-from-top-2 duration-300">
                                                    <a href={`mailto:${m.email}`} className="flex items-center gap-4 p-4 rounded-xl bg-white/10 hover:bg-white/20 transition-all group/link">
                                                        <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                                                            <Mail size={14} className="text-white" />
                                                        </div>
                                                        <div>
                                                            <p className="text-[9px] font-black text-white/50 uppercase tracking-widest leading-none mb-1">Email Address</p>
                                                            <p className="text-xs font-bold text-white break-all">{m.email}</p>
                                                        </div>
                                                    </a>
                                                    <a href={`tel:${m.phone}`} className="flex items-center gap-4 p-4 rounded-xl bg-white/10 hover:bg-white/20 transition-all group/link">
                                                        <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
                                                            <Phone size={14} className="text-white" />
                                                        </div>
                                                        <div>
                                                            <p className="text-[9px] font-black text-white/50 uppercase tracking-widest leading-none mb-1">Phone Number</p>
                                                            <p className="text-xs font-bold text-white">{m.phone}</p>
                                                        </div>
                                                    </a>
                                                </div>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="p-8 border-t border-slate-100 bg-slate-50/50">
                                <button
                                    onClick={() => setIsMembersOpen(false)}
                                    className="w-full bg-slate-900 text-white py-4 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </motion.div >
    );
}
