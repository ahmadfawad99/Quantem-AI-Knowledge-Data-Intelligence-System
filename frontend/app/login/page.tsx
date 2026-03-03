"use client";
import React, { useState } from 'react';
import { Shield, Lock, User, ArrowRight } from 'lucide-react';

export default function LoginPage() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const formData = new URLSearchParams();
            formData.append('username', username);
            formData.append('password', password);

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}`}/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: formData.toString(),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.detail || 'Access Denied. Integrity check failed.');
            }

            const data = await response.json();
            localStorage.setItem('token', data.access_token);
            if (data.requires_password_change) {
                window.location.href = '/onboarding';
            } else {
                window.location.href = '/';
            }
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-white px-6 relative overflow-hidden">
            {/* Minimalist Background Accents */}
            <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-quantem-red-50 rounded-full blur-[100px] -mr-64 -mt-64 opacity-60"></div>
            <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-slate-50 rounded-full blur-[80px] -ml-40 -mb-40 opacity-80"></div>

            <div className="max-w-md w-full animate-in relative z-10">
                <div className="text-center mb-12 flex flex-col items-center">
                    <div className="bg-[#1a1a1a] rounded-2xl px-8 py-6 mb-6 shadow-xl inline-block">
                        <img
                            src="/quantem_logo.png"
                            alt="Quantem Logo"
                            className="h-10 w-auto object-contain"
                        />
                    </div>
                    <div className="space-y-2">
                        <h1 className="text-2xl font-black text-slate-900 tracking-tighter uppercase">Client Access</h1>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.4em]">Secure Project Portal</p>
                    </div>
                </div>

                <div className="bg-white border border-slate-200 p-10 lg:p-12 rounded-2xl shadow-lg relative overflow-hidden">
                    <form onSubmit={handleLogin} className="space-y-8 relative z-10">
                        {error && (
                            <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-xl text-[10px] font-bold uppercase tracking-widest text-center animate-in">
                                {error}
                            </div>
                        )}

                        <div className="space-y-6">
                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">Username</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-300 group-focus-within:text-quantem-red-600 transition-colors">
                                        <User size={18} />
                                    </div>
                                    <input
                                        type="text"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-xl pl-12 pr-4 py-4 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-quantem-red-600/5 focus:border-quantem-red-600 focus:bg-white placeholder-slate-300 transition-all font-bold"
                                        placeholder="Username"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-1">Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-300 group-focus-within:text-quantem-red-600 transition-colors">
                                        <Lock size={18} />
                                    </div>
                                    <input
                                        type="password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-100 rounded-xl pl-12 pr-4 py-4 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-quantem-red-600/5 focus:border-quantem-red-600 focus:bg-white placeholder-slate-300 transition-all font-bold"
                                        placeholder="••••••••"
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full py-5 bg-quantem-red-600 text-white font-bold rounded-xl flex items-center justify-center gap-3 shadow-md hover:bg-quantem-red-700 transition-all active:scale-[0.98] uppercase tracking-[0.2em] text-xs"
                        >
                            <span>{isLoading ? 'Logging In...' : 'Log In'}</span>
                            {!isLoading && <ArrowRight size={16} />}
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
