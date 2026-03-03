"use client";
import React, { useState } from 'react';
import { Shield, Lock, User, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function OnboardingPage() {
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    const handleOnboard = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }
        if (password.length < 8) {
            setError("Password must be at least 8 characters");
            return;
        }

        setIsLoading(true);

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/users/me/onboard`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ first_name: firstName, last_name: lastName, password }),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.detail || 'Failed to update account');
            }

            setSuccess(true);
            setTimeout(() => {
                window.location.href = '/';
            }, 2000);
        } catch (err: any) {
            setError(err.message);
            setIsLoading(false);
        }
    };

    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-quantem-red-600 px-6 animate-in fade-in duration-500">
                <div className="text-center space-y-6 text-white animate-in slide-in-from-bottom-5 duration-700">
                    <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-8 backdrop-blur-sm border border-white/20">
                        <CheckCircle2 size={40} className="text-white" />
                    </div>
                    <h1 className="text-4xl font-black tracking-tighter uppercase leading-none">Account Secured</h1>
                    <p className="text-[10px] font-bold uppercase tracking-[0.4em] opacity-80 mt-2">Welcome to Quantem</p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-white px-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-quantem-red-50 rounded-full blur-[100px] -mr-64 -mt-64 opacity-60"></div>
            <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-slate-50 rounded-full blur-[80px] -ml-40 -mb-40 opacity-80"></div>

            <div className="max-w-md w-full animate-in slide-in-from-bottom-5 duration-500 relative z-10">
                <div className="text-center mb-10 flex flex-col items-center">
                    <div className="bg-[#1a1a1a] rounded-2xl px-8 py-5 mb-6 shadow-xl inline-block">
                        <img src="/quantem_logo.png" alt="Quantem Logo" className="h-8 w-auto object-contain" />
                    </div>
                    <div className="space-y-2">
                        <h1 className="text-2xl font-black text-slate-900 tracking-tighter uppercase">Account Setup</h1>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.4em]">Set your permanent credentials</p>
                    </div>
                </div>

                <div className="bg-white border border-slate-200 p-10 rounded-2xl shadow-lg relative overflow-hidden">
                    <form onSubmit={handleOnboard} className="space-y-6 relative z-10">
                        {error && (
                            <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-[10px] font-bold uppercase tracking-widest text-center">
                                {error}
                            </div>
                        )}

                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">First Name</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-300 group-focus-within:text-quantem-red-600 transition-colors">
                                            <User size={16} />
                                        </div>
                                        <input
                                            type="text"
                                            value={firstName}
                                            onChange={(e) => setFirstName(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-100 rounded-xl pl-11 pr-4 py-3.5 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-quantem-red-600/5 focus:border-quantem-red-600 focus:bg-white placeholder-slate-300 transition-all font-bold"
                                            placeholder="John"
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">Last Name</label>
                                    <div className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-300 group-focus-within:text-quantem-red-600 transition-colors">
                                            <User size={16} />
                                        </div>
                                        <input
                                            type="text"
                                            value={lastName}
                                            onChange={(e) => setLastName(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-100 rounded-xl pl-11 pr-4 py-3.5 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-quantem-red-600/5 focus:border-quantem-red-600 focus:bg-white placeholder-slate-300 transition-all font-bold"
                                            placeholder="Doe"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">New Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-300 group-focus-within:text-quantem-red-600 transition-colors">
                                        <Lock size={16} />
                                    </div>
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-xl pl-11 pr-4 py-3.5 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-quantem-red-600/5 focus:border-quantem-red-600 focus:bg-white placeholder-slate-300 transition-all font-bold"
                                        placeholder="••••••••"
                                        required
                                        minLength={8}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">Confirm Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-300 group-focus-within:text-quantem-red-600 transition-colors">
                                        <Lock size={16} />
                                    </div>
                                    <input
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-xl pl-11 pr-4 py-3.5 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-quantem-red-600/5 focus:border-quantem-red-600 focus:bg-white placeholder-slate-300 transition-all font-bold"
                                        placeholder="••••••••"
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-4 mt-2 bg-slate-900 text-white font-bold rounded-xl flex items-center justify-center gap-3 shadow-md hover:bg-slate-800 transition-all active:scale-[0.98] uppercase tracking-[0.2em] text-[11px]"
                        >
                            <span>{isLoading ? 'Saving...' : 'Complete Setup'}</span>
                            {!isLoading && <ArrowRight size={14} />}
                        </button>
                    </form>
                </div>

                <div className="mt-12 text-center">
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-[0.3em] flex items-center justify-center">
                        <Shield className="w-3 h-3 mr-2 text-quantem-red-300" />
                        SECURE PROJECT INTERFACE
                    </p>
                </div>
            </div>

            <div className="absolute bottom-10 left-0 right-0 text-center opacity-40">
                <p className="text-[8px] font-black uppercase tracking-[0.5em] text-slate-300">Quantem Digital © 2026</p>
            </div>
        </div>
    );
}
