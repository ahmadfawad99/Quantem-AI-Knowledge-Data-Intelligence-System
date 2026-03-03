"use client";
import React, { useState, useEffect } from 'react';
import { Building2, Globe, Mail, Phone, Save, CheckCircle2, AlertCircle } from 'lucide-react';

export default function CompanyProfile() {
    const [isLoading, setIsLoading] = useState(false);
    const [saved, setSaved] = useState(false);

    const handleSave = () => {
        setIsLoading(true);
        setTimeout(() => {
            setIsLoading(false);
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        }, 1200);
    };

    return (
        <div className="page-container py-12 animate-in max-w-4xl">
            <header className="border-b border-slate-100 pb-8 mb-10">
                <div className="flex items-center gap-3 text-quantem-red-600 mb-2">
                    <Building2 size={20} />
                    <span className="text-[11px] font-black uppercase tracking-[0.2em]">Partner Infrastructure</span>
                </div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Acme Developments Profile</h1>
                <p className="text-slate-500 text-sm mt-2 italic">Manage your company's global metadata and digital identity on the Quantem Portal.</p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
                <div className="md:col-span-2 space-y-8">
                    <section className="card-light p-8 space-y-6">
                        <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Core Identity</h3>

                        <div className="space-y-4">
                            <div>
                                <label className="label-upper block mb-2">Company Legal Name</label>
                                <input type="text" defaultValue="Acme Developments Ltd" className="w-full bg-slate-50 border border-slate-100 rounded-lg py-3 px-4 text-sm font-bold text-slate-400 cursor-not-allowed" disabled />
                                <p className="text-[9px] text-slate-400 mt-1 italic">* Legal names can only be changed by Quantem Admin.</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="label-upper block mb-2">Primary Industry</label>
                                    <input type="text" defaultValue="Real Estate & Infrastructure" className="w-full bg-white border border-slate-200 rounded-lg py-3 px-4 text-sm focus:ring-2 focus:ring-quantem-red-500/20 outline-none transition-all" />
                                </div>
                                <div>
                                    <label className="label-upper block mb-2">Registration ID</label>
                                    <input type="text" defaultValue="UK-12345678" className="w-full bg-white border border-slate-200 rounded-lg py-3 px-4 text-sm focus:ring-2 focus:ring-quantem-red-500/20 outline-none transition-all" />
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="card-light p-8 space-y-6">
                        <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.3em]">Contact Points</h3>

                        <div className="space-y-4">
                            <div className="flex gap-4">
                                <div className="flex-1">
                                    <label className="label-upper block mb-2">Website</label>
                                    <div className="relative">
                                        <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                                        <input type="text" defaultValue="https://acme-developments.com" className="w-full bg-white border border-slate-200 rounded-lg py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-quantem-red-500/20 outline-none transition-all" />
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <label className="label-upper block mb-2">General Email</label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                                        <input type="text" defaultValue="hq@acme-dev.com" className="w-full bg-white border border-slate-200 rounded-lg py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-quantem-red-500/20 outline-none transition-all" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                <div className="space-y-8">
                    <section className="card-light p-6 text-center space-y-4">
                        <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Company Logo</h3>
                        <div className="w-24 h-24 bg-slate-100 rounded-2xl mx-auto flex items-center justify-center border-2 border-dashed border-slate-200 group cursor-pointer hover:border-quantem-red-400 transition-colors">
                            <Building2 className="text-slate-300 group-hover:text-quantem-red-400" size={32} />
                        </div>
                        <button className="text-[10px] text-quantem-red-600 font-bold uppercase tracking-widest hover:underline">Update Asset</button>
                    </section>

                    <button
                        onClick={handleSave}
                        disabled={isLoading}
                        className="w-full btn-primary-light flex items-center justify-center gap-3 py-4 shadow-lg shadow-quantem-red-200"
                    >
                        {isLoading ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        ) : saved ? (
                            <CheckCircle2 size={18} />
                        ) : (
                            <Save size={18} />
                        )}
                        <span className="text-[12px]">{isLoading ? 'Synchronizing...' : saved ? 'Infrastructure Updated' : 'Save Changes'}</span>
                    </button>

                    <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 flex gap-3">
                        <AlertCircle className="text-amber-500 shrink-0" size={16} />
                        <p className="text-[10px] text-amber-800 leading-relaxed font-medium">Changes made here will be visible to all client users under your mandate.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
