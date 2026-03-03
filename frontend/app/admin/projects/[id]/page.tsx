"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    Save,
    Plus,
    Trash2,
    ArrowLeft,
    TrendingUp,
    Calendar,
    PieChart,
    Box,
    FileText
} from 'lucide-react';

export default function ProjectWorkspace({ params }: { params: { id: string } }) {
    const { id } = params;
    const router = useRouter();
    const [project, setProject] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('Financials');

    // Form States
    const [elementalCosts, setElementalCosts] = useState<{ category: string, amount: number }[]>([]);
    const [timelineEvents, setTimelineEvents] = useState<any[]>([]);

    useEffect(() => {
        fetchProjectData();
    }, [id]);

    const fetchProjectData = async () => {
        const token = localStorage.getItem('token');
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/projects/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setProject(data);
                setElementalCosts(data.elemental_costs || []);
                setTimelineEvents(data.timeline_events || []);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveFinancials = async (e: React.FormEvent) => {
        e.preventDefault();
        const token = localStorage.getItem('token');

        try {
            // 1. Save Base Project Financials (PUT)
            const payload = { ...project }; // Assumes project state is updated via onChange
            await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/projects/${id}`, {
                method: 'PUT',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            // 2. Save Elemental Costs (POST array)
            await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/projects/${id}/elemental-costs`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(elementalCosts)
            });

            alert('Financial data successfully synchronized.');
        } catch (error) {
            console.error(error);
            alert('Error saving data.');
        }
    };

    const handleAddTimelineEvent = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const token = localStorage.getItem('token');
        const formData = new FormData(e.currentTarget);
        const payload = Object.fromEntries(formData.entries());

        // Format date string to ISO
        if (payload.date) {
            payload.date = new Date(payload.date as string).toISOString();
        }

        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/projects/${id}/timeline`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                alert('Event added to project timeline.');
                fetchProjectData(); // Refresh list
                (e.target as HTMLFormElement).reset();
            }
        } catch (error) {
            console.error(error);
        }
    };

    const deleteTimelineEvent = async (eventId: number) => {
        const token = localStorage.getItem('token');
        try {
            await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/projects/${id}/timeline/${eventId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            fetchProjectData();
        } catch (error) {
            console.error(error);
        }
    };

    const [activeReportTab, setActiveReportTab] = useState('All');

    const handleFileUpload = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const token = localStorage.getItem('token');
        const formData = new FormData(e.currentTarget);

        const payload = {
            title: formData.get('title') as string,
            report_type: formData.get('report_type') as string,
            file_path: `reports/p${id}/${(formData.get('title') as string).toLowerCase().replace(/ /g, '_')}.pdf`,
            size_mb: 2.4, // Dummy size
            project_id: parseInt(id)
        };

        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/owner/projects/${id}/reports`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                alert('Report uploaded successfully.');
                fetchProjectData();
                (e.target as HTMLFormElement).reset();
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleDeleteReport = async (reportId: number) => {
        if (!confirm('Are you sure you want to delete this report?')) return;
        const token = localStorage.getItem('token');
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/admin/reports/${reportId}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                fetchProjectData();
            }
        } catch (error) {
            console.error(error);
        }
    };

    if (loading) return <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-quantem-red-600 border-t-transparent rounded-full animate-spin"></div>
    </div>;

    if (!project) return <div className="p-8">Project not found.</div>;

    const tabs = [
        { name: 'Financials', icon: TrendingUp },
        { name: 'Pie Chart Data', icon: PieChart },
        { name: 'Linear Timeline', icon: Calendar },
        { name: 'Reports & Docs', icon: FileText },
    ];

    const reportCategories = ['All', 'Cost Report', 'Progress Report', 'Site Inspection', 'Archive'];
    const filteredReports = (project.reports || []).filter((r: any) =>
        activeReportTab === 'All' || r.report_type === activeReportTab
    );

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-10 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex items-center justify-between bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-12 opacity-5 group-hover:scale-110 transition-transform duration-1000">
                    <TrendingUp size={160} />
                </div>
                <div className="flex items-center gap-8 relative z-10">
                    <button onClick={() => router.push('/admin?tab=Projects')} className="w-12 h-12 flex items-center justify-center bg-slate-50 hover:bg-slate-900 hover:text-white rounded-2xl transition-all shadow-sm">
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <div className="flex items-center gap-3">
                            <span className="text-[10px] font-black text-quantem-red-600 uppercase tracking-widest bg-quantem-red-50 px-3 py-1 rounded-full">{project.stage}</span>
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1 rounded-full">REF: QTM-{id.padStart(3, '0')}</span>
                        </div>
                        <h1 className="text-4xl font-black tracking-tight text-slate-900 mt-3">{project.name}</h1>
                    </div>
                </div>
            </div>

            {/* Layout */}
            <div className="flex flex-col lg:flex-row gap-10">
                {/* Vertical Tabs */}
                <div className="w-full lg:w-72 space-y-3">
                    {tabs.map(tab => (
                        <button
                            key={tab.name}
                            onClick={() => setActiveTab(tab.name)}
                            className={`w-full flex items-center gap-4 px-8 py-5 rounded-[1.5rem] text-[11px] font-black uppercase tracking-widest transition-all ${activeTab === tab.name
                                ? 'bg-slate-900 text-white shadow-2xl shadow-slate-900/20 translate-x-2'
                                : 'bg-white text-slate-400 hover:bg-slate-50 border border-slate-100'
                                }`}
                        >
                            <tab.icon size={18} className={activeTab === tab.name ? 'text-quantem-red-500' : 'text-slate-300'} />
                            {tab.name}
                        </button>
                    ))}
                </div>

                {/* Workspace Content Area */}
                <div className="flex-1 bg-white rounded-[3rem] border border-slate-200 shadow-sm p-10 min-h-[700px] relative overflow-hidden">

                    {/* FINANCIALS TAB */}
                    {activeTab === 'Financials' && (
                        <form onSubmit={handleSaveFinancials} className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="flex items-center justify-between border-b border-slate-50 pb-6">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Core Financials Engine</h3>
                                <div className="text-[9px] font-black text-slate-400 uppercase px-3 py-1 bg-slate-50 rounded-full italic">Manual Override Allowed</div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Approved Budget (£)</label>
                                    <input
                                        type="number"
                                        value={project.approved_budget}
                                        onChange={(e) => setProject({ ...project, approved_budget: parseFloat(e.target.value) || 0 })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-[1.25rem] py-5 px-8 text-sm font-bold focus:ring-8 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all shadow-sm"
                                    />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Current Forecast (£)</label>
                                    <input
                                        type="number"
                                        value={project.total_forecast}
                                        onChange={(e) => setProject({ ...project, total_forecast: parseFloat(e.target.value) || 0 })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-[1.25rem] py-5 px-8 text-sm font-bold focus:ring-8 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all shadow-sm"
                                    />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Spend to Date (£)</label>
                                    <input
                                        type="number"
                                        value={project.spend_to_date}
                                        onChange={(e) => setProject({ ...project, spend_to_date: parseFloat(e.target.value) || 0 })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-[1.25rem] py-5 px-8 text-sm font-bold focus:ring-8 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all shadow-sm"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Total Contingency Pool (£)</label>
                                    <input
                                        type="number"
                                        value={project.total_contingency}
                                        onChange={(e) => setProject({ ...project, total_contingency: parseFloat(e.target.value) || 0 })}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-[1.25rem] py-5 px-8 text-sm font-bold focus:ring-8 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 outline-none transition-all shadow-sm"
                                    />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest ml-1">Remaining Contingency (£)</label>
                                    <input
                                        type="number"
                                        value={project.contingency_remaining}
                                        onChange={(e) => setProject({ ...project, contingency_remaining: parseFloat(e.target.value) || 0 })}
                                        className="w-full bg-emerald-50 text-emerald-900 border border-emerald-100 rounded-[1.25rem] py-5 px-8 text-sm font-bold focus:ring-8 focus:ring-emerald-500/5 focus:border-emerald-500 outline-none transition-all shadow-sm"
                                    />
                                </div>
                            </div>
                            <button type="submit" className="bg-slate-900 text-white rounded-[1.5rem] px-12 py-5 text-[11px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all flex items-center gap-3 shadow-xl shadow-slate-900/10">
                                <Save size={18} /> Save Financials
                            </button>
                        </form>
                    )}

                    {/* PIE CHART DATA TAB (Elemental Costs) */}
                    {activeTab === 'Pie Chart Data' && (
                        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="flex justify-between items-center border-b border-slate-50 pb-6">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Elemental Breakdown Builder</h3>
                                <span className="text-[10px] font-black text-slate-400 uppercase bg-slate-50 px-3 py-1 rounded-full">Powers Financial Distribution Map</span>
                            </div>

                            <div className="space-y-4">
                                {elementalCosts.map((cost, index) => (
                                    <div key={index} className="flex gap-4 items-center group/row">
                                        <div className="flex-1 space-y-1">
                                            <input
                                                value={cost.category}
                                                onChange={(e) => {
                                                    const newCosts = [...elementalCosts];
                                                    newCosts[index].category = e.target.value;
                                                    setElementalCosts(newCosts);
                                                }}
                                                placeholder="Category (e.g., Substructure)"
                                                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold outline-none focus:ring-4 focus:ring-quantem-red-500/5 transition-all"
                                            />
                                        </div>
                                        <div className="flex-1 flex items-center gap-4">
                                            <input
                                                type="number"
                                                value={cost.amount}
                                                onChange={(e) => {
                                                    const newCosts = [...elementalCosts];
                                                    newCosts[index].amount = parseFloat(e.target.value) || 0;
                                                    setElementalCosts(newCosts);
                                                }}
                                                placeholder="Amount (£)"
                                                className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl py-4 px-6 text-sm font-bold outline-none focus:ring-4 focus:ring-quantem-red-500/5 transition-all"
                                            />
                                            <button
                                                onClick={() => setElementalCosts(elementalCosts.filter((_, i) => i !== index))}
                                                className="text-slate-300 hover:text-red-500 p-3 bg-slate-50 hover:bg-red-50 rounded-xl transition-all"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-4 pt-6">
                                <button
                                    onClick={() => setElementalCosts([...elementalCosts, { category: '', amount: 0 }])}
                                    className="bg-slate-100 text-slate-600 rounded-[1.5rem] px-8 py-4 text-[11px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all flex items-center gap-2 border border-slate-200"
                                >
                                    <Plus size={16} /> Add Breakdown Row
                                </button>
                                <button
                                    onClick={handleSaveFinancials}
                                    className="bg-quantem-red-600 text-white rounded-[1.5rem] px-10 py-4 text-[11px] font-black uppercase tracking-widest hover:bg-quantem-red-700 transition-all flex items-center gap-3 shadow-xl shadow-quantem-red-500/20"
                                >
                                    <Save size={18} /> Synchronize to Database
                                </button>
                            </div>
                        </div>
                    )}

                    {/* TIMELINE BUILDER */}
                    {activeTab === 'Linear Timeline' && (
                        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="flex justify-between items-center border-b border-slate-50 pb-6">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Chronological Event Matrix</h3>
                                <span className="text-[10px] font-black text-slate-400 uppercase bg-slate-50 px-3 py-1 rounded-full italic">Powers Interactive Project Scroller</span>
                            </div>

                            {/* Existing Events */}
                            <div className="bg-slate-50/50 p-8 rounded-[2.5rem] border border-slate-100 space-y-6 max-h-[450px] overflow-y-auto">
                                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Logged Timeline Nodes</h4>
                                {timelineEvents.length === 0 ? (
                                    <div className="py-12 text-center">
                                        <Box size={32} className="mx-auto text-slate-200 mb-4" />
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">No timeline nodes constructed.</p>
                                    </div>
                                ) : (
                                    timelineEvents.map((evt) => (
                                        <div key={evt.id} className="flex justify-between items-center bg-white p-6 rounded-3xl border border-slate-200/50 shadow-sm hover:border-quantem-red-100 transition-all">
                                            <div className="flex items-center gap-6">
                                                <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-white shadow-lg"><Box size={18} /></div>
                                                <div>
                                                    <p className="text-[15px] font-black text-slate-900 uppercase tracking-tight leading-none mb-2">{evt.title}</p>
                                                    <div className="flex items-center gap-3">
                                                        <span className="text-[9px] font-black text-quantem-red-500 uppercase tracking-widest px-2 py-0.5 bg-quantem-red-50 rounded italic">{evt.type}</span>
                                                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{new Date(evt.date).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <button onClick={() => deleteTimelineEvent(evt.id)} className="w-10 h-10 flex items-center justify-center text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* Add New Node Form */}
                            <form onSubmit={handleAddTimelineEvent} className="p-10 border border-quantem-red-100 bg-quantem-red-50/10 rounded-[2.5rem] space-y-8">
                                <h4 className="text-[11px] font-black text-quantem-red-600 uppercase tracking-[0.3em] flex items-center gap-3">
                                    <Plus size={16} /> Inject New Timeline Node
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Event Date</label>
                                        <input type="date" name="date" required className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-6 text-sm font-bold shadow-sm outline-none focus:ring-4 focus:ring-quantem-red-500/5 transition-all cursor-pointer" />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Node Type</label>
                                        <select name="type" required className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-6 text-sm font-bold shadow-sm outline-none focus:ring-4 focus:ring-quantem-red-500/5 transition-all cursor-pointer">
                                            <option value="MATERIAL_DELIVERY">Material Delivery</option>
                                            <option value="MILESTONE">Structural Milestone</option>
                                            <option value="INSPECTION">Formal Inspection</option>
                                            <option value="DELAY">Red Flag / Delay</option>
                                        </select>
                                    </div>
                                    <div className="space-y-3 col-span-2">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Headline String</label>
                                        <input type="text" name="title" required placeholder="e.g. Concrete Pour (Level 1)" className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-6 text-sm font-bold shadow-sm outline-none focus:ring-4 focus:ring-quantem-red-500/5 transition-all" />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Material Spec</label>
                                        <input type="text" name="material" placeholder="e.g. C40/50 Ready Mix" className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-6 text-sm font-bold shadow-sm outline-none focus:ring-4 focus:ring-quantem-red-500/5 transition-all" />
                                    </div>
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Logistics Quantity</label>
                                        <input type="text" name="quantity" placeholder="e.g. 1200 m3" className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-6 text-sm font-bold shadow-sm outline-none focus:ring-4 focus:ring-quantem-red-500/5 transition-all" />
                                    </div>
                                </div>
                                <button type="submit" className="w-full bg-quantem-red-600 text-white rounded-[1.5rem] px-10 py-5 text-[11px] font-black uppercase tracking-widest hover:bg-quantem-red-700 transition-all shadow-xl shadow-quantem-red-500/20">
                                    Construct Node
                                </button>
                            </form>
                        </div>
                    )}

                    {/* REPORTS & DOCUMENTS TAB */}
                    {activeTab === 'Reports & Docs' && (
                        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="flex justify-between items-center border-b border-slate-50 pb-6">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Reports & Archive Management</h3>
                                <div className="text-[9px] font-black text-slate-400 uppercase bg-slate-50 px-3 py-1 rounded-full">Secure Document Vault</div>
                            </div>

                            {/* Upload Section */}
                            <form onSubmit={handleFileUpload} className="p-10 bg-slate-50 border border-slate-200 rounded-[2.5rem] space-y-6">
                                <div className="flex items-center gap-4 mb-2">
                                    <div className="w-10 h-10 rounded-xl bg-quantem-red-500 text-white flex items-center justify-center shadow-lg"><Plus size={18} /></div>
                                    <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">Register New Report</h4>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Report Title</label>
                                        <input name="title" required placeholder="e.g. site_inspection_2024_03" className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 transition-all" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Classification Type</label>
                                        <select name="report_type" required className="w-full bg-white border border-slate-200 rounded-2xl py-4 px-6 text-sm font-bold focus:ring-4 focus:ring-quantem-red-500/5 transition-all cursor-pointer">
                                            <option value="Cost Report">Cost Report</option>
                                            <option value="Progress Report">Progress Report</option>
                                            <option value="Site Inspection">Site Inspection</option>
                                            <option value="Archive">Standard Archive</option>
                                        </select>
                                    </div>
                                </div>
                                <button type="submit" className="w-full bg-slate-900 text-white py-5 rounded-[1.5rem] text-[11px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-900/10">
                                    Initialize Secure Document Registration
                                </button>
                            </form>

                            {/* Tab Filtering */}
                            <div className="space-y-8">
                                <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 rounded-[2rem] border border-slate-200/50 w-fit">
                                    {reportCategories.map((cat) => (
                                        <button
                                            key={cat}
                                            onClick={() => setActiveReportTab(cat)}
                                            className={`px-6 py-3 rounded-[1.25rem] text-[10px] font-black uppercase tracking-widest transition-all ${activeReportTab === cat
                                                ? 'bg-white text-slate-900 shadow-xl shadow-slate-200/50'
                                                : 'text-slate-400 hover:text-slate-600'
                                                }`}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>

                                {/* Report Listing */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {filteredReports.map((r: any) => (
                                        <div key={r.id} className="bg-white border border-slate-200 p-6 rounded-[2rem] hover:border-quantem-red-200 transition-all group flex items-center justify-between shadow-sm">
                                            <div className="flex items-center gap-5">
                                                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-300 group-hover:text-quantem-red-500 transition-colors">
                                                    <FileText size={24} />
                                                </div>
                                                <div>
                                                    <p className="text-[14px] font-black text-slate-900 truncate max-w-[180px] leading-tight">{r.title}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[8px] font-black text-quantem-red-500 uppercase tracking-widest px-1.5 py-0.5 bg-quantem-red-50 rounded italic">{r.report_type}</span>
                                                        <span className="text-[8px] font-bold text-slate-400 uppercase">{new Date(r.created_at).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleDeleteReport(r.id)}
                                                className="w-10 h-10 flex items-center justify-center text-slate-200 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                                                title="Revoke Document"
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    ))}
                                    {filteredReports.length === 0 && (
                                        <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-100 rounded-[3rem]">
                                            <FileText size={48} className="mx-auto text-slate-100 mb-4" />
                                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">No classified reports found</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    );
}
