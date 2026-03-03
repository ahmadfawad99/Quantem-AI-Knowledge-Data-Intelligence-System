"use client";

import React, { useState, useEffect } from 'react';
import {
    ChevronLeft,
    ChevronRight,
    Calendar,
    TrendingUp,
    PieChart,
    FileText,
    Users,
    Download,
    Eye,
    Clock,
    ArrowUpRight,
    ArrowDownRight,
    Search,
    Mail,
    Phone,
    MapPin,
    AlertCircle,
    Box,
    Flag,
    AlertTriangle,
    Activity,
    Layers,
    Construction,
    Building2,
    Square,
    Circle
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    LineChart,
    Line,
    Cell,
    Legend,
    PieChart as RechartsPieChart,
    Pie,
} from 'recharts';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';

interface TimelineEvent {
    id: number;
    date: string;
    type: 'MATERIAL_DELIVERY' | 'MILESTONE' | 'DELAY' | 'INSPECTION';
    title: string;
    description?: string;
    material?: string;
    quantity?: string;
}

interface ProjectData {
    id: number;
    name: string;
    stage: string;
    approved_budget: number;
    total_forecast: number;
    spend_to_date: number;
    total_contingency: number;
    contingency_remaining: number;
    planned_start_date?: string;
    planned_finish_date?: string;
    actual_start_date?: string;
    actual_finish_date?: string;
    last_updated?: string;
    last_updated_by?: string;
    elemental_costs: { category: string; amount: number }[];
    contacts: { id: number; name: string; role: string; email: string; phone: string }[];
    reports: { id: number; title: string; file_path: string; report_type: string; size_mb: number; created_at: string }[];
    timeline_events: TimelineEvent[];
}

export default function ProjectDetail({ params }: { params: { id: string } }) {
    const { id } = params;
    const [project, setProject] = useState<ProjectData | null>(null);
    const [activeTab, setActiveTab] = useState('Summary');
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const { setTheme } = useTheme();

    useEffect(() => {
        setTheme('light');
        fetchProject();
    }, [id, setTheme]);

    const fetchProject = async () => {
        const token = localStorage.getItem('token');
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/projects/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setProject(data);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return (
        <div className="min-h-screen bg-slate-50 animate-pulse">
            <div className="bg-white border-b border-slate-200 px-8 py-5 h-[100px]">
                <div className="max-w-7xl mx-auto flex items-center gap-6 h-full">
                    <div className="w-10 h-10 rounded-xl bg-slate-200"></div>
                    <div>
                        <div className="w-20 h-4 bg-slate-200 rounded-full mb-2"></div>
                        <div className="w-64 h-8 bg-slate-200 rounded-xl"></div>
                    </div>
                </div>
            </div>
            <div className="max-w-7xl mx-auto p-8 mt-4 grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="lg:col-span-3 space-y-8">
                    <div className="h-[400px] bg-slate-200 rounded-[2rem]"></div>
                    <div className="h-[200px] bg-slate-200 rounded-[2rem]"></div>
                </div>
                <div className="space-y-8">
                    <div className="h-[250px] bg-slate-200 rounded-[2.5rem]"></div>
                    <div className="h-[300px] bg-slate-200 rounded-[2.5rem]"></div>
                </div>
            </div>
        </div>
    );

    if (!project) return <div>Project not found</div>;

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(val);
    };

    const tabs = [
        { id: 'Summary', icon: PieChart },
        { id: 'Timeline', icon: Clock },
        { id: 'Costs', label: 'Costs & Tracking', icon: TrendingUp },
        { id: 'Reports', icon: FileText },
        { id: 'Members', icon: Users },
    ];

    const getStatusColor = (stage: string) => {
        switch (stage) {
            case 'Construction': return 'bg-amber-50 text-amber-600 border-amber-100';
            case 'Complete': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
            default: return 'bg-slate-100 text-slate-600 border-slate-200';
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="min-h-screen bg-slate-50 pb-20"
        >
            {/* Header Strip */}
            <div className="bg-white border-b border-slate-200 sticky top-0 z-40 px-8 py-5">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-6">
                        <button
                            onClick={() => router.push('/projects')}
                            className="p-2.5 hover:bg-slate-50 rounded-xl transition-all border border-transparent hover:border-slate-200 text-slate-400 hover:text-slate-900 group"
                        >
                            <ChevronLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                        </button>
                        <div>
                            <div className="flex items-center gap-3 mb-1">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusColor(project.stage)}`}>
                                    {project.stage}
                                </span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none">REF: {id.padStart(3, '0')}</span>
                            </div>
                            <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase">{project.name}</h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="hidden lg:block text-right pr-4 border-r border-slate-100">
                            <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest mb-0.5">Governance Stripe</p>
                            <p className="text-[10px] font-bold text-slate-500 uppercase">Updated: {project.last_updated ? new Date(project.last_updated).toLocaleString('en-GB') : 'N/A'}</p>
                        </div>
                        <button className="bg-slate-900 text-white px-6 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center gap-2 shadow-sm">
                            <Download size={14} />
                            Full Monthly Report
                        </button>
                    </div>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="bg-white border-b border-slate-200 px-8">
                <div className="max-w-7xl mx-auto flex gap-8">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`py-4 px-2 text-[11px] font-black uppercase tracking-widest border-b-2 transition-all flex items-center gap-2.5 group ${activeTab === tab.id
                                ? 'border-quantem-red-600 text-quantem-red-600'
                                : 'border-transparent text-slate-400 hover:text-slate-600'
                                }`}
                        >
                            <tab.icon size={14} className={activeTab === tab.id ? 'text-quantem-red-500' : 'text-slate-300 group-hover:text-slate-400'} />
                            {tab.label || tab.id}
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Content Areas */}
            <div className="p-8 max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                {activeTab === 'Summary' && <SummaryView project={project} formatCurrency={formatCurrency} />}
                {activeTab === 'Timeline' && <TimelineView project={project} />}
                {activeTab === 'Costs' && <CostsTrackingView project={project} formatCurrency={formatCurrency} />}
                {activeTab === 'Reports' && <ReportsView project={project} formatCurrency={formatCurrency} />}
                {activeTab === 'Members' && <MembersView project={project} />}
            </div>
        </motion.div>
    );
}

function SummaryView({ project, formatCurrency }: { project: ProjectData, formatCurrency: (v: number) => string }) {
    const variance = project.total_forecast - project.approved_budget;
    const variancePct = (variance / project.approved_budget) * 100;

    return (
        <div className="space-y-8">
            {/* Financial Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Original Budget</p>
                    <div className="flex items-end justify-between">
                        <h4 className="text-2xl font-black text-slate-900 leading-none">{formatCurrency(project.approved_budget)}</h4>
                        <div className="bg-slate-50 p-2 rounded-xl">
                            <FileText size={16} className="text-slate-300" />
                        </div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
                    <div className={`absolute top-0 right-0 w-1 pt-0 h-full ${variance > 0 ? 'bg-red-500' : 'bg-emerald-500'}`}></div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Latest Forecast</p>
                    <div className="flex items-end justify-between">
                        <div>
                            <h4 className="text-2xl font-black text-slate-900 leading-none">{formatCurrency(project.total_forecast)}</h4>
                            <div className={`flex items-center gap-1 mt-2 text-[10px] font-black uppercase tracking-widest ${variance > 0 ? 'text-red-500' : 'text-emerald-500'}`}>
                                {variance > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                                {Math.abs(variancePct).toFixed(1)}% {variance > 0 ? 'above' : 'below'} budget
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Spend to Date</p>
                    <div className="flex items-end justify-between">
                        <h4 className="text-2xl font-black text-slate-900 leading-none">{formatCurrency(project.spend_to_date)}</h4>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{((project.spend_to_date / project.total_forecast) * 100).toFixed(0)}% Utilised</p>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Contingency</p>
                    <div className="flex items-end justify-between">
                        <div>
                            <h4 className="text-2xl font-black text-slate-900 leading-none">{formatCurrency(project.contingency_remaining)}</h4>
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mt-2">Rem. from {formatCurrency(project.total_contingency)}</p>
                        </div>
                        <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center">
                            <span className="text-xs font-black text-slate-300 tracking-tighter">{((project.contingency_remaining / project.total_contingency) * 100).toFixed(0)}%</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Project Details */}
                <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Project Overview</h3>
                        <Calendar size={18} className="text-slate-200" />
                    </div>
                    <div className="p-8 grid grid-cols-2 gap-10">
                        <div className="space-y-6">
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                                    <MapPin size={12} className="text-quantem-red-500" /> Location
                                </p>
                                <p className="text-sm font-bold text-slate-800">12 - 16 Blackfriars Road, London SE1</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                                    <Clock size={12} className="text-quantem-red-500" /> Timeline Status
                                </p>
                                <p className="text-sm font-bold text-slate-800">On-Track - Phase 2 Core Structure</p>
                            </div>
                        </div>

                        <div className="space-y-6 p-6 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-black text-quantem-red-600 uppercase tracking-[0.2em] mb-3">Critical Dates Summary</p>
                            <div className="flex justify-between items-center py-2 border-b border-slate-200/50">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Planned Start</span>
                                <span className="text-xs font-black text-slate-700">{project.planned_start_date ? new Date(project.planned_start_date).toLocaleDateString('en-GB') : 'TBC'}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-slate-200/50">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Planned Finish</span>
                                <span className="text-xs font-black text-slate-700">{project.planned_finish_date ? new Date(project.planned_finish_date).toLocaleDateString('en-GB') : 'TBC'}</span>
                            </div>
                            <div className="flex justify-between items-center py-2">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Forecast End</span>
                                <span className="text-xs font-black text-emerald-600">Stable</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Elemental Breakdown */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden h-fit">
                    <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Elemental Forecast</h3>
                        <PieChart size={16} className="text-slate-200" />
                    </div>
                    <div className="p-6 space-y-4">
                        {project.elemental_costs?.map((ec, idx) => (
                            <div key={idx} className="flex items-center justify-between group">
                                <div className="flex items-center gap-3">
                                    <div className="w-1.5 h-1.5 rounded-full bg-quantem-red-600"></div>
                                    <span className="text-[11px] font-bold text-slate-500 group-hover:text-slate-900 transition-colors uppercase tracking-tight">{ec.category}</span>
                                </div>
                                <span className="text-xs font-black text-slate-900">{formatCurrency(ec.amount)}</span>
                            </div>
                        ))}
                    </div>
                    <div className="p-6 bg-slate-50 border-t border-slate-100 mt-2">
                        <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Forecast</span>
                            <span className="text-sm font-black text-slate-900 underline underline-offset-4 decoration-quantem-red-200">{formatCurrency(project.total_forecast)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function TimelineView({ project }: { project: ProjectData }) {
    const months = ['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];

    const start = new Date('2025-03-01');
    const end = new Date('2026-06-30');
    const totalDuration = end.getTime() - start.getTime();
    const today = new Date();
    const todayProgress = ((today.getTime() - start.getTime()) / totalDuration) * 100;

    const getXPosition = (dateStr: string | null) => {
        if (!dateStr) return 0;
        const cleanStr = dateStr.replace(' ', 'T');
        const d = new Date(cleanStr);
        if (isNaN(d.getTime())) return 0;
        return ((d.getTime() - start.getTime()) / totalDuration) * 100;
    };

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(val);
    };

    const getMaterialIcon = (title: string) => {
        const t = title.toLowerCase();
        if (t.includes('wood') || t.includes('timber') || t.includes('plywood')) return <Layers size={18} />;
        if (t.includes('steel') || t.includes('structural')) return <Construction size={18} />;
        if (t.includes('concrete') || t.includes('cement')) return <Building2 size={18} />;
        if (t.includes('glass') || t.includes('facade')) return <Square size={18} />;
        return <Box size={18} />;
    };

    return (
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-1000">
            {/* Context Header */}
            <div className="flex flex-col md:flex-row justify-between items-end gap-6 px-4">
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <div className="px-3 py-1 bg-slate-900 rounded-full shadow-lg shadow-slate-200">
                            <span className="text-[10px] font-black text-white uppercase tracking-widest leading-none">
                                {project.stage || 'STAGE: CONSTRUCTION'}
                            </span>
                        </div>
                        <div className="h-0.5 w-12 bg-slate-200"></div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Timeline Overview</span>
                    </div>
                    <h2 className="text-5xl font-black text-slate-900 tracking-tighter">Project Timeline</h2>
                </div>

                <div className="flex gap-4">
                    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-2xl shadow-slate-200/50 flex flex-col min-w-[200px] hover:scale-105 transition-transform">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Approved Budget</span>
                        <span className="text-2xl font-black text-slate-900">{formatCurrency(project.approved_budget)}</span>
                    </div>
                    <div className="bg-slate-900 p-6 rounded-3xl shadow-2xl shadow-slate-100 flex flex-col min-w-[200px] hover:scale-105 transition-transform">
                        <span className="text-[9px] font-black text-white/70 uppercase tracking-widest mb-2">Remaining Contingency</span>
                        <span className="text-2xl font-black text-white">{formatCurrency(project.contingency_remaining)}</span>
                    </div>
                </div>
            </div>

            {/* Interactive Workspace Area with 2D Scroll */}
            <div className="bg-white rounded-[4rem] border border-slate-200 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] h-[850px] relative flex flex-col overflow-hidden group/workspace">
                {/* Scrollable Container */}
                <div className="flex-1 overflow-auto custom-scrollbar relative">
                    {/* Month Ruler - Sticky to the top of the scroll container */}
                    <div className="sticky top-0 w-full h-20 bg-slate-50/95 backdrop-blur-md border-b border-slate-100 flex items-center px-24 z-[60] min-w-[2000px]">
                        <div className="flex w-full justify-between items-center gap-4">
                            {months.map((m, i) => (
                                <span key={i} className="text-[11px] font-black text-slate-400 uppercase tracking-widest w-10 text-center">{m}</span>
                            ))}
                        </div>
                    </div>

                    {/* Stretched Canvas Wrapper */}
                    <div className="relative bg-white px-24 py-[500px] min-w-[2000px] min-h-[1200px] overflow-visible">
                        {/* Professional Dotted Grid Background */}
                        <div className="absolute inset-0 opacity-[0.2]"
                            style={{ backgroundImage: 'radial-gradient(#64748b 0.5px, transparent 0.5px)', backgroundSize: '32px 32px' }}></div>

                        {/* Subtle Gradient Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-b from-slate-50/50 via-transparent to-slate-50/50 pointer-events-none z-0"></div>

                        {/* Background Grid */}
                        <div className="absolute inset-0 flex justify-between px-24 pointer-events-none opacity-[0.03] z-0">
                            {months.map((_, i) => (
                                <div key={i} className="w-px h-full bg-slate-900 border-r border-dashed border-slate-900/50"></div>
                            ))}
                        </div>

                        {/* The Linear Programme Core */}
                        <div className="relative w-full z-10">
                            {/* Shadow Rail (Future) */}
                            <div className="absolute inset-0 h-4 bg-slate-100 rounded-full -translate-y-1/2 z-10 border border-slate-200/50"></div>

                            {/* Progress Tracker (Past) */}
                            <div
                                className="absolute h-4 bg-slate-800 rounded-full -translate-y-1/2 z-20 transition-all duration-1000 shadow-[0_0_20px_rgba(15,23,42,0.1)] border border-slate-700"
                                style={{ width: `${todayProgress}%` }}
                            ></div>

                            {/* Today Line */}
                            <div
                                className="absolute -top-[500px] w-px h-[1000px] bg-blue-500/30 z-30 transition-all duration-1000 border-r border-dashed border-blue-500/40"
                                style={{ left: `${todayProgress}%` }}
                            >
                                <div className="absolute top-[40px] left-1/2 -translate-x-1/2 flex flex-col items-center">
                                    <div className="bg-white/80 backdrop-blur-md text-slate-900 text-[10px] font-semibold px-4 py-1.5 rounded-full border border-slate-200 flex items-center gap-2 tracking-wider mb-2">
                                        <Clock size={12} className="text-blue-500" /> TODAY
                                    </div>
                                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 border-2 border-white shadow-sm ring-1 ring-blue-100"></div>
                                </div>
                            </div>

                            {/* Start Date Label */}
                            <div className="absolute left-0 top-[40px] -translate-x-6 flex flex-col items-end z-40 bg-white/50 backdrop-blur-sm px-4 py-3 rounded-2xl border border-slate-100/50">
                                <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-[0.2em] mb-1">Start Date</span>
                                <div className="text-xs font-semibold text-slate-600 tracking-tight">
                                    {start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </div>
                            </div>

                            {/* End Date Label */}
                            <div className="absolute right-0 top-[40px] translate-x-6 flex flex-col items-start z-40 bg-white/50 backdrop-blur-sm px-4 py-3 rounded-2xl border border-slate-100/50">
                                <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-[0.2em] mb-1">End Date</span>
                                <div className="text-xs font-semibold text-slate-600 tracking-tight">
                                    {end.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </div>
                            </div>

                            {/* SVG Mind Map Paths */}
                            <svg className="absolute inset-x-0 -top-[500px] w-full h-[1000px] pointer-events-none z-30" viewBox="0 0 100 1000" preserveAspectRatio="none">
                                {project.timeline_events?.map((event, i) => {
                                    const x = getXPosition(event.date);
                                    const isTop = i % 2 === 0;
                                    const yStart = 500;
                                    const yEnd = isTop ? 220 : 780; // 280px offset

                                    return (
                                        <path
                                            key={`path-${event.id}`}
                                            d={`M ${x} ${yStart} C ${x} ${isTop ? yStart - 120 : yStart + 120}, ${x} ${isTop ? yEnd + 80 : yEnd - 80}, ${x} ${yEnd}`}
                                            fill="none"
                                            stroke={new Date(event.date.replace(' ', 'T')) < today ? '#334155' : '#cbd5e1'}
                                            strokeWidth="1.5"
                                            strokeDasharray="4 4"
                                            className="transition-all duration-1000 opacity-40"
                                        />
                                    );
                                })}
                            </svg>

                            {/* Material Nodes & Popups */}
                            {project.timeline_events?.map((event, i) => {
                                const x = getXPosition(event.date);
                                const isTop = i % 2 === 0;
                                const isPast = new Date(event.date.replace(' ', 'T')) < today;

                                return (
                                    <div key={event.id} className="contents">
                                        {/* Rail Anchor */}
                                        <div
                                            className={`absolute top-0 w-3 h-3 rounded-full border-[2.5px] border-white shadow-md transition-all z-40 ${isPast ? 'bg-slate-800' : 'bg-slate-300'}`}
                                            style={{ left: `${x}%`, transform: 'translate(-50%, -50%)' }}
                                        ></div>

                                        {/* Event Node and Popup Container */}
                                        <div
                                            className="absolute z-50 group flex flex-col items-center justify-center cursor-pointer pointer-events-auto"
                                            style={{
                                                left: `${x}%`,
                                                top: isTop ? '-280px' : '280px',
                                                transform: 'translate(-50%, -50%)'
                                            }}
                                        >
                                            {/* Material Icon Circle */}
                                            <div className={`w-14 h-14 rounded-[1.5rem] border-2 flex items-center justify-center shadow-lg transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6 ${isPast
                                                ? 'bg-slate-900 border-slate-800 text-white shadow-slate-300/50'
                                                : 'bg-white border-slate-200 text-slate-400 shadow-slate-100'
                                                }`}>
                                                <div className={isPast ? 'drop-shadow-[0_0_8px_rgba(255,255,255,0.2)]' : ''}>
                                                    {getMaterialIcon(event.title)}
                                                </div>
                                            </div>

                                            {/* Exact Zero-Clipping Popup using Natural Flow */}
                                            <div className={`absolute ${isTop ? 'bottom-full mb-6 origin-bottom' : 'top-full mt-6 origin-top'} left-1/2 -translate-x-1/2 w-80 bg-white/95 backdrop-blur-md p-6 rounded-[2rem] shadow-[0_30px_60px_rgba(0,0,0,0.12)] border border-slate-200/60 opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none z-[100] scale-95 group-hover:scale-100`}>
                                                <div className="flex items-center justify-between mb-4">
                                                    <div className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${isPast ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>
                                                        {isPast ? 'Arrived' : 'Planned'}
                                                    </div>
                                                    <span className="text-[11px] font-bold text-slate-400">{new Date(event.date.replace(' ', 'T')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                                </div>
                                                <h5 className="text-xl font-black text-slate-900 leading-tight mb-2 tracking-tight">{event.title}</h5>
                                                <p className="text-[12px] font-bold text-slate-500 uppercase tracking-tighter mb-5 opacity-80 italic border-b border-slate-50 pb-4">Spec: {event.material}</p>

                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-100">
                                                        <TrendingUp size={16} className="text-slate-400" />
                                                    </div>
                                                    <div>
                                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1.5">Quantity</p>
                                                        <p className="text-sm font-black text-slate-900">{event.quantity || 'N/A'}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Legend & Summary - Staying at the bottom of the card, not the scroll content */}
                    <div className="bg-slate-50/80 backdrop-blur-md p-10 border-t border-slate-100 flex items-center justify-between z-[70]">
                        <div className="flex gap-16">
                            <div className="flex items-center gap-5 group">
                                <div className="w-8 h-8 rounded-xl bg-slate-900 flex items-center justify-center text-white shadow-lg shadow-slate-200 group-hover:scale-110 transition-transform"><Circle size={10} /></div>
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Completed</span>
                                    <span className="text-xs font-bold text-slate-900">Past Record</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-5 group">
                                <div className="w-8 h-8 rounded-xl bg-white border-2 border-slate-200 flex items-center justify-center text-slate-400 group-hover:scale-110 transition-transform"><Circle size={10} /></div>
                                <div className="flex flex-col">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Upcoming</span>
                                    <span className="text-xs font-bold text-slate-900">Planned Milestone</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <style jsx>{`
                .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
            </div>
        </div>
    );
}

function CostsTrackingView({ project, formatCurrency }: { project: ProjectData, formatCurrency: (v: number) => string }) {
    const barData = [
        { name: 'Original Budget', value: project.approved_budget, fill: '#64748b' },
        { name: 'Current Forecast', value: project.total_forecast, fill: '#4f46e5' },
        { name: 'Spend to Date', value: project.spend_to_date, fill: '#f59e0b' },
    ];

    const pieData = project.elemental_costs?.map(ec => ({
        name: ec.category,
        value: ec.amount
    })) || [];

    const totalPieValue = pieData.reduce((sum, item) => sum + item.value, 0);

    const timelineData = [
        { month: 'Jan', value: project.approved_budget * 0.95 },
        { month: 'Mid-Feb', value: project.approved_budget * 0.96 }, // Curve driver
        { month: 'Feb', value: project.approved_budget * 0.98 },
        { month: 'Mid-Mar', value: project.approved_budget * 1.05 }, // Curve driver
        { month: 'Mar', value: project.approved_budget * 1.02 },
        { month: 'Mid-Apr', value: project.total_forecast * 0.99 }, // Curve driver
        { month: 'Apr', value: project.total_forecast },
    ];

    const PIE_COLORS = ['#334155', '#4f46e5', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#ec4899'];

    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Budget vs Spend Charts */}
                <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 flex flex-col">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest leading-none mb-1">Budget vs Spend</h3>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Financial metrics comparison</p>
                        </div>
                    </div>
                    <div className="flex-1 min-h-[400px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={barData} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis
                                    dataKey="name"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                                    tickFormatter={(v) => `£${(v / 1000000).toFixed(1)}M`}
                                />
                                <Tooltip
                                    cursor={{ fill: '#f8fafc' }}
                                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px' }}
                                    formatter={(v: number) => [formatCurrency(v), 'Value']}
                                />
                                <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={40} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Material Utilization Cost Pie Chart */}
                <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 flex flex-col relative">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest leading-none mb-1">Resource Utilization</h3>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Material budget breakdown</p>
                        </div>
                    </div>
                    <div className="flex-1 min-h-[400px] w-full relative">
                        {pieData.length > 0 ? (
                            <>
                                {/* Center Total Overlay */}
                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total Limit</span>
                                    <span className="text-xl font-black text-slate-800">{formatCurrency(totalPieValue)}</span>
                                </div>
                                <ResponsiveContainer width="100%" height="100%">
                                    <RechartsPieChart>
                                        <Pie
                                            data={pieData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={80}
                                            outerRadius={110}
                                            paddingAngle={4}
                                            dataKey="value"
                                            label={({ cx, cy, midAngle, outerRadius, name, value }: any) => {
                                                const RADIAN = Math.PI / 180;
                                                const radius = outerRadius * 1.15;
                                                const x = cx + radius * Math.cos(-midAngle * RADIAN);
                                                const y = cy + radius * Math.sin(-midAngle * RADIAN);
                                                return (
                                                    <text x={x} y={y} fill="#475569" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize="9" fontWeight="bold">
                                                        {`${name} - ${formatCurrency(value)}`}
                                                    </text>
                                                );
                                            }}
                                            labelLine={{ stroke: '#cbd5e1', strokeWidth: 1 }}
                                        >
                                            {pieData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            formatter={(value: number) => {
                                                const percent = totalPieValue > 0 ? ((value / totalPieValue) * 100).toFixed(1) : 0;
                                                return [`${formatCurrency(value)} (${percent}%)`, 'Amount'];
                                            }}
                                            contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', fontSize: '11px', fontWeight: 'bold' }}
                                        />
                                    </RechartsPieChart>
                                </ResponsiveContainer>
                            </>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center text-slate-300 gap-4">
                                <Box size={40} className="opacity-20 stroke-[1.5]" />
                                <div className="text-center">
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-1">No Data Detected</p>
                                    <p className="text-[9px] font-medium opacity-60">Please verify seeding status</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Forecast Evolution LineChart */}
                <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm p-8 flex flex-col lg:col-span-2">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest leading-none mb-1">Forecast Evolution</h3>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Trend analysis over periods</p>
                        </div>
                    </div>
                    <div className="flex-1 min-h-[400px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={timelineData} margin={{ top: 20, right: 30, left: 10, bottom: 20 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis
                                    dataKey="month"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 'bold' }}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                                    tickFormatter={(v) => `£${(v / 1000000).toFixed(1)}M`}
                                />
                                <Tooltip
                                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px' }}
                                    formatter={(v: number) => [formatCurrency(v), 'Forecast']}
                                />
                                <Line
                                    type="monotoneX"
                                    dataKey="value"
                                    stroke="#4f46e5"
                                    strokeWidth={3}
                                    dot={{ fill: '#4f46e5', r: 4, strokeWidth: 2, stroke: '#ffffff' }}
                                    activeDot={{ r: 6, strokeWidth: 0, fill: '#4f46e5' }}
                                    isAnimationActive={true}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Contingency Tracking */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-8 border-b border-slate-100">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Contingency Utilisation</h3>
                </div>
                <div className="p-8">
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Budget Remaining ({formatCurrency(project.contingency_remaining)})</span>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Fund ({formatCurrency(project.total_contingency)})</span>
                    </div>
                    <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden flex">
                        <div
                            className="bg-emerald-500 h-full border-r border-white/20 transition-all duration-1000"
                            style={{ width: `${(project.contingency_remaining / project.total_contingency) * 100}%` }}
                        ></div>
                        <div
                            className="bg-slate-200 h-full transition-all duration-1000"
                            style={{ width: `${((project.total_contingency - project.contingency_remaining) / project.total_contingency) * 100}%` }}
                        ></div>
                    </div>
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Approved Fund</p>
                            <p className="text-sm font-black text-slate-800">{formatCurrency(project.total_contingency)}</p>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Drawdowns to Date</p>
                            <p className="text-sm font-black text-slate-800">{formatCurrency(project.total_contingency - project.contingency_remaining)}</p>
                        </div>
                        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                            <p className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1">Balance Available</p>
                            <p className="text-sm font-black text-emerald-700">{formatCurrency(project.contingency_remaining)}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ReportsView({ project, formatCurrency }: { project: ProjectData, formatCurrency: (v: number) => string }) {
    const [reportTab, setReportTab] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');

    const handleDownload = async (reportId: number, filePath: string) => {
        const token = localStorage.getItem('token');
        try {
            await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/clients/me/downloads/${reportId}`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            window.open(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/${filePath}`, '_blank');
        } catch (e) {
            console.error("Download error:", e);
        }
    };

    const reportCategories = ['All', 'Cost Report', 'Progress Report', 'Site Inspection', 'Archive'];

    const filteredReports = project.reports?.filter(r => {
        const matchesTab = reportTab === 'All' || r.report_type === reportTab;
        const matchesSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesTab && matchesSearch;
    }) || [];

    const latestReport = project.reports?.find(r => r.report_type === 'Cost Report');

    return (
        <div className="space-y-8">
            {/* Featured Highlight for latest Cost Report */}
            {reportTab === 'All' && latestReport && (
                <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white shadow-2xl shadow-slate-900/20 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:scale-110 transition-transform duration-700">
                        <FileText size={200} />
                    </div>
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-10">
                        <div className="space-y-6">
                            <span className="px-4 py-1.5 bg-quantem-red-500 rounded-full text-[10px] font-black uppercase tracking-[0.2em]">Latest Financial Review</span>
                            <h2 className="text-4xl font-black tracking-tight">{latestReport.title}</h2>
                            <div className="flex gap-8">
                                <div>
                                    <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">Date Issued</p>
                                    <p className="font-bold">{new Date(latestReport.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</p>
                                </div>
                                <div>
                                    <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">Forecast Point</p>
                                    <p className="text-emerald-400 font-bold">{formatCurrency(project.total_forecast)}</p>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <button
                                onClick={() => handleDownload(latestReport.id, latestReport.file_path)}
                                className="px-10 py-5 bg-white text-slate-900 rounded-3xl font-black uppercase text-[11px] tracking-widest hover:bg-slate-100 transition-all flex items-center justify-center gap-2 shadow-xl"
                            >
                                <Eye size={16} /> View Document
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab Navigation and Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-4 rounded-[2rem] border border-slate-200">
                <div className="flex p-1 bg-slate-50 rounded-2xl gap-1">
                    {reportCategories.map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setReportTab(cat)}
                            className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${reportTab === cat
                                    ? 'bg-white text-quantem-red-600 shadow-sm'
                                    : 'text-slate-400 hover:text-slate-600'
                                }`}
                        >
                            {cat === 'Site Inspection' ? 'Site Logs' : cat}
                        </button>
                    ))}
                </div>
                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input
                        type="text"
                        placeholder="Search reports..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="bg-slate-50 border border-slate-100 rounded-2xl py-3 pl-10 pr-6 text-[11px] font-bold w-full md:w-64 outline-none focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 transition-all"
                    />
                </div>
            </div>

            {/* Reports List */}
            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
                <div className="divide-y divide-slate-100">
                    {filteredReports.length > 0 ? filteredReports.map((report) => (
                        <div key={report.id} className="p-8 hover:bg-slate-50 transition-all group flex items-center justify-between">
                            <div className="flex items-center gap-6">
                                <div className="w-14 h-14 rounded-2xl bg-white border border-slate-100 text-slate-400 flex items-center justify-center group-hover:bg-quantem-red-50 group-hover:text-quantem-red-500 group-hover:border-quantem-red-100 transition-all shadow-sm">
                                    <FileText size={24} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-3 mb-1.5">
                                        <p className="text-xs font-black text-slate-900 uppercase tracking-tight group-hover:text-quantem-red-600 transition-all">{report.title}</p>
                                        <span className={`px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-widest ${report.report_type === 'Cost Report' ? 'bg-emerald-50 text-emerald-600' :
                                                report.report_type === 'Progress Report' ? 'bg-blue-50 text-blue-600' :
                                                    'bg-slate-100 text-slate-500'
                                            }`}>
                                            {report.report_type}
                                        </span>
                                    </div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                        {report.size_mb} MB • Issued {new Date(report.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => handleDownload(report.id, report.file_path)}
                                    className="px-6 py-3 bg-slate-50 text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-900 hover:text-white transition-all shadow-sm"
                                >
                                    Download PDF
                                </button>
                            </div>
                        </div>
                    )) : (
                        <div className="p-20 text-center">
                            <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center mx-auto mb-6 text-slate-200">
                                <FileText size={40} />
                            </div>
                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">No reports found in this category</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function MembersView({ project }: { project: ProjectData }) {
    const [selectedMember, setSelectedMember] = useState(project.contacts[0]);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Members List */}
            <div className="lg:col-span-2 bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Project Team</h3>
                    <div className="bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-emerald-100">Active Team</div>
                </div>
                <div className="p-4 grid grid-cols-1 gap-1">
                    {project.contacts?.map((m) => (
                        <button
                            key={m.id}
                            onClick={() => setSelectedMember(m)}
                            className={`flex items-center justify-between p-5 rounded-2xl transition-all text-left group ${selectedMember?.id === m.id
                                ? 'bg-slate-900 text-white shadow-xl shadow-slate-200'
                                : 'hover:bg-slate-50 text-slate-600'
                                }`}
                        >
                            <div className="flex items-center gap-6">
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-lg transition-all ${selectedMember?.id === m.id ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-white group-hover:shadow-md'
                                    }`}>
                                    {m.name.split(' ').map(n => n[0]).join('')}
                                </div>
                                <div>
                                    <p className={`text-base font-black tracking-tight ${selectedMember?.id === m.id ? 'text-white' : 'text-slate-900'}`}>{m.name}</p>
                                    <p className={`text-[10px] font-black uppercase tracking-widest mt-0.5 ${selectedMember?.id === m.id ? 'text-slate-400' : 'text-slate-400'}`}>{m.role}</p>
                                </div>
                            </div>
                            <ChevronRight size={18} className={selectedMember?.id === m.id ? 'text-white' : 'text-slate-200 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all'} />
                        </button>
                    ))}
                </div>
            </div>

            {/* Selected Member Detail Card */}
            <div className="space-y-6">
                <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden sticky top-32">
                    <div className="h-24 bg-gradient-to-br from-quantem-red-600 to-quantem-red-400 p-8"></div>
                    <div className="p-8 -mt-16">
                        <div className="w-20 h-20 rounded-3xl bg-white border-8 border-white shadow-xl mb-6 mx-auto flex items-center justify-center font-black text-2xl text-quantem-red-600">
                            {selectedMember?.name.split(' ').map(n => n[0]).join('')}
                        </div>
                        <div className="text-center mb-8">
                            <h4 className="text-xl font-black text-slate-900 leading-none">{selectedMember?.name}</h4>
                            <p className="text-[10px] font-black text-quantem-red-500 uppercase tracking-widest mt-2">{selectedMember?.role}</p>
                        </div>

                        <div className="space-y-4">
                            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-quantem-red-200 transition-all cursor-pointer">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                                    <Mail size={12} className="text-quantem-red-500" /> Email
                                </p>
                                <p className="text-xs font-bold text-slate-900 break-all">{selectedMember?.email}</p>
                            </div>
                            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 group hover:border-quantem-red-200 transition-all cursor-pointer">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-2">
                                    <Phone size={12} className="text-quantem-red-500" /> Phone
                                </p>
                                <p className="text-xs font-bold text-slate-900">{selectedMember?.phone}</p>
                            </div>
                            <div className="flex gap-3 mt-8">
                                <a
                                    href={`mailto:${selectedMember?.email}`}
                                    className="flex-1 bg-slate-900 text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-center hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                                >
                                    Send Email
                                </a>
                                <button className="w-14 bg-white border border-slate-200 rounded-2xl flex items-center justify-center text-slate-400 hover:bg-slate-50 hover:text-slate-900 transition-all">
                                    <AlertCircle size={18} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
