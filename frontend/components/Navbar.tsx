"use client";

import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Shield, Building2, LogOut, User, Bell, Search, ChevronDown, Bot } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';

export default function Navbar() {
    const pathname = usePathname();
    const router = useRouter();
    const [user, setUser] = useState<{ username: string; role: string } | null>(null);
    const [isProfileOpen, setIsProfileOpen] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (token) {
            try {
                const base64Url = token.split('.')[1];
                const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
                const jsonPayload = decodeURIComponent(atob(base64).split('').map((c) => {
                    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
                }).join(''));
                const decoded = JSON.parse(jsonPayload);
                setUser({ username: decoded.sub, role: decoded.role });
            } catch (e) {
                console.error("Failed to decode token", e);
            }
        }
    }, [pathname]);

    const navItems = [
        { label: 'Dashboard', href: '/', icon: LayoutDashboard },
        { label: 'My Projects', href: '/projects', icon: Building2 },
        { label: 'AI Assistant', href: '/ai-assistant', icon: Bot },
    ];

    if (user?.role === 'Quantem_Admin') {
        navItems.push({ label: 'Admin Console', href: '/admin', icon: Shield });
    } else if (user?.role === 'Company_Owner') {
        navItems.push({ label: 'Company Profile', href: '/profile', icon: Building2 });
    }

    const handleSignOut = () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    };

    return (
        <nav className="h-20 bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm px-8 flex items-center justify-between">
            <div className="flex items-center gap-12">
                {/* Brand Logo */}
                <div
                    className="flex items-center cursor-pointer group hover:opacity-90 transition-opacity"
                    onClick={() => router.push('/')}
                >
                    <div className="bg-[#1a1a1a] rounded-xl px-4 py-2 flex items-center justify-center shadow-inner">
                        <img
                            src="/quantem_logo.png"
                            alt="Quantem Logo"
                            className="h-6 w-auto object-contain"
                        />
                    </div>
                </div>

                {/* Primary Nav */}
                <div className="hidden md:flex items-center gap-1">
                    {navItems.map((item) => (
                        <button
                            key={item.label}
                            onClick={() => router.push(item.href)}
                            className={`flex items-center gap-2.5 px-6 py-2 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${pathname === item.href
                                ? 'bg-slate-50 text-quantem-red-600 border border-slate-100 shadow-sm'
                                : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
                                }`}
                        >
                            <item.icon size={14} />
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex items-center gap-6">
                {/* Search Bar - Global */}
                <div className="hidden lg:flex relative group w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-quantem-red-500 transition-colors" size={14} />
                    <input
                        type="text"
                        placeholder="Search projects..."
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 pl-10 pr-4 text-[11px] font-bold outline-none focus:bg-white focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 transition-all placeholder:text-slate-300"
                    />
                </div>

                {/* Notifications & Actions */}
                <div className="flex items-center gap-2 pr-4 border-r border-slate-100">
                    <button className="p-2.5 text-slate-400 hover:text-quantem-red-600 hover:bg-slate-50 rounded-xl transition-all relative">
                        <Bell size={18} />
                        <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                    </button>
                </div>

                {/* User Dropdown */}
                <div className="relative">
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className={`flex items-center gap-3 pl-2 pr-4 py-2 rounded-2xl transition-all ${isProfileOpen ? 'bg-slate-50 ring-1 ring-slate-200' : 'hover:bg-slate-50'}`}
                    >
                        <div className="w-10 h-10 rounded-xl bg-quantem-red-100 text-quantem-red-600 flex items-center justify-center font-black text-sm uppercase">
                            {user?.username?.substring(0, 2) || '...'}
                        </div>
                        <div className="hidden sm:block text-left pr-2">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{user?.role?.replace('_', ' ')}</p>
                            <p className="text-xs font-bold text-slate-900 leading-none">{user?.username}</p>
                        </div>
                        <ChevronDown size={14} className={`text-slate-300 transition-transform duration-300 ${isProfileOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isProfileOpen && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setIsProfileOpen(false)}></div>
                            <div className="absolute right-0 mt-3 w-64 bg-white border border-slate-100 shadow-2xl rounded-2xl py-3 z-50 animate-in">
                                <div className="px-5 py-3 border-b border-slate-50 mb-2">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Signed in as</p>
                                    <p className="text-sm font-bold text-slate-900">{user?.username}</p>
                                </div>
                                <button className="w-full flex items-center gap-3 px-5 py-3 text-slate-600 hover:text-quantem-red-600 hover:bg-slate-50 transition-all group">
                                    <User size={16} className="text-slate-300 group-hover:text-quantem-red-500" />
                                    <span className="text-[11px] font-bold uppercase tracking-widest">Profile</span>
                                </button>
                                <button
                                    onClick={handleSignOut}
                                    className="w-full flex items-center gap-3 px-5 py-3 text-red-400 hover:text-red-500 hover:bg-red-50/50 transition-all group"
                                >
                                    <LogOut size={16} />
                                    <span className="text-[11px] font-bold uppercase tracking-widest">Log Out</span>
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}
