"use client";

import React, { useState, useEffect } from 'react';
import {
    ChevronLeft,
    Download,
    FileText,
    TrendingUp,
    Calendar,
    ArrowUpRight,
    Search,
    Filter,
    ArrowLeft
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

interface MarketReport {
    id: number;
    title: string;
    report_type: string;
    quarter: string;
    file_path: string;
    is_featured: number;
    created_at: string;
}

export default function MarketHub() {
    const [reports, setReports] = useState<MarketReport[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const router = useRouter();

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        const token = localStorage.getItem('token');
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/market-reports`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setReports(data);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async (reportId: number, filePath: string) => {
        window.open(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/${filePath}`, '_blank');
    };

    const categories = ['All', 'RICS Monitor', 'Gleeds Report', 'Sector Analysis'];

    const filteredReports = reports.filter(r => {
        const matchesTab = activeTab === 'All' || r.report_type === activeTab;
        const matchesSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesTab && matchesSearch;
    });

    if (loading) return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-quantem-red-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
    );

    const featuredReport = reports.find(r => r.is_featured === 1);

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <div className="bg-white border-b border-slate-200 px-8 py-6 sticky top-0 z-30">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <button
                            onClick={() => router.push('/')}
                            className="w-10 h-10 rounded-xl bg-slate-50 text-slate-400 hover:bg-slate-900 hover:text-white transition-all flex items-center justify-center"
                        >
                            <ArrowLeft size={18} />
                        </button>
                        <div>
                            <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none uppercase">Market Hub</h1>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-2">RICS & Gleeds Construction Intelligence</p>
                        </div>
                    </div>
                    <div className="hidden md:flex items-center gap-4">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                            <input
                                type="text"
                                placeholder="Search intelligence..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="bg-slate-50 border border-slate-100 rounded-2xl py-3 pl-10 pr-6 text-[11px] font-bold w-64 outline-none focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 transition-all"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto p-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-12"
                >
                    {/* Featured Insights - Only show in 'All' or if it matches tab */}
                    {activeTab === 'All' && featuredReport && searchQuery === '' && (
                        <section>
                            <h3 className="text-[11px] font-black text-slate-900 uppercase tracking-[0.3em] mb-8 text-center underline decoration-quantem-red-500 decoration-2 underline-offset-8">Featured Intelligence</h3>
                            <div className="bg-slate-900 rounded-[3rem] p-12 text-white relative overflow-hidden group shadow-2xl shadow-slate-900/20">
                                <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:scale-110 transition-transform duration-700">
                                    <TrendingUp size={300} />
                                </div>
                                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                                    <div className="space-y-8">
                                        <span className="px-5 py-2 bg-quantem-red-500 rounded-full text-[11px] font-black uppercase tracking-[0.2em]">Latest Release • {featuredReport.quarter}</span>
                                        <h2 className="text-5xl font-black tracking-tighter leading-[0.9]">{featuredReport.title}</h2>
                                        <p className="text-slate-400 text-sm font-medium leading-relaxed max-w-md">
                                            Comprehensive overview of construction market trends, inflation forecasting, and regional procurement strategies.
                                        </p>
                                        <div className="flex gap-4">
                                            <button
                                                onClick={() => handleDownload(featuredReport.id, featuredReport.file_path)}
                                                className="px-12 py-5 bg-white text-slate-900 rounded-3xl font-black uppercase text-xs tracking-widest hover:bg-slate-100 transition-all flex items-center gap-3 shadow-xl"
                                            >
                                                <Download size={18} /> Download Insight
                                            </button>
                                        </div>
                                    </div>
                                    <div className="hidden lg:grid grid-cols-2 gap-6">
                                        {[
                                            { label: 'Market Sentiment', val: '+4.2%', icon: TrendingUp },
                                            { label: 'Forecast Period', val: featuredReport.quarter, icon: Calendar },
                                            { label: 'Access Level', val: 'Premium', icon: FileText },
                                            { label: 'Regional Focus', val: 'United Kingdom', icon: Search },
                                        ].map((stat, i) => (
                                            <div key={i} className="bg-white/5 border border-white/10 p-6 rounded-3xl backdrop-blur-sm">
                                                <stat.icon className="text-quantem-red-400 mb-4" size={20} />
                                                <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-1">{stat.label}</p>
                                                <p className="text-lg font-black">{stat.val}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Tab Navigation */}
                    <div className="flex p-1 bg-white rounded-2xl border border-slate-200 self-start inline-flex">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                onClick={() => setActiveTab(cat)}
                                className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === cat
                                        ? 'bg-slate-900 text-white shadow-lg'
                                        : 'text-slate-400 hover:text-slate-600'
                                    }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>

                    {/* Report Grid */}
                    <section>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {filteredReports.map((rep) => (
                                <div key={rep.id} className="bg-white rounded-[2.5rem] border border-slate-200 p-8 hover:border-quantem-red-200 hover:shadow-2xl transition-all group relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-500">
                                        <FileText size={80} />
                                    </div>
                                    <div className="relative z-10">
                                        <div className="w-14 h-14 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center group-hover:bg-quantem-red-50 group-hover:text-quantem-red-500 transition-all mb-6">
                                            <FileText size={24} />
                                        </div>
                                        <div className="flex items-center justify-between mb-3">
                                            <p className="text-[9px] font-black text-quantem-red-500 uppercase tracking-[0.2em]">{rep.quarter}</p>
                                            <span className="text-[8px] font-black text-slate-400 uppercase bg-slate-100 px-2 py-0.5 rounded-md">
                                                {rep.report_type}
                                            </span>
                                        </div>
                                        <h4 className="text-lg font-black text-slate-900 leading-tight mb-6 group-hover:text-quantem-red-600 transition-all min-h-[3.5rem]">{rep.title}</h4>
                                        <button
                                            onClick={() => handleDownload(rep.id, rep.file_path)}
                                            className="w-full bg-slate-50 text-slate-900 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 group-hover:bg-slate-900 group-hover:text-white transition-all shadow-sm"
                                        >
                                            <Download size={14} /> Download PDF
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                        {filteredReports.length === 0 && (
                            <div className="py-20 text-center bg-white rounded-[3rem] border border-slate-100">
                                <FileText size={48} className="mx-auto text-slate-200 mb-4" />
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">No intelligence found matching your criteria</p>
                            </div>
                        )}
                    </section>
                </motion.div>
            </div>
        </div>
    );
}
