"use client";

import React from 'react';
import { LayoutDashboard, LogOut, ChevronRight, FileText, BarChart3, Users, ClipboardList, Shield, Building2 } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export default function Sidebar() {
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();

    const [user, setUser] = React.useState<{ username: string; role: string } | null>(null);

    React.useEffect(() => {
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

    // Detect if we are in a project detail page
    const projectMatch = pathname.match(/\/projects\/(\d+)/);
    const projectId = projectMatch ? projectMatch[1] : null;
    const currentTab = searchParams.get('tab') || 'Project Overview';

    const navItems = [
        { label: 'Dashboard', href: '/', icon: LayoutDashboard },
    ];

    if (user?.role === 'Quantem_Admin') {
        navItems.push({ label: 'Admin Console', href: '/admin', icon: Shield });
    } else if (user?.role === 'Company_Owner') {
        navItems.push({ label: 'Company Profile', href: '/profile', icon: Building2 });
    }

    const projectNavItems = [
        { label: 'Project Overview', icon: ClipboardList },
        { label: 'Visual Tracking', icon: BarChart3 },
        { label: 'Reports Access', icon: FileText },
        { label: 'Project Contacts', icon: Users },
    ];

    const handleTabChange = (tab: string) => {
        router.push(`/projects/${projectId}?tab=${encodeURIComponent(tab)}`);
    };

    return (
        <aside className="w-64 bg-white border-r border-slate-200 p-6 flex flex-col min-h-screen shadow-sidebar sticky top-0">
            <div className="mb-10 px-2">
                <div
                    className="flex items-center space-x-2 group cursor-pointer"
                    onClick={() => router.push('/')}
                >
                    <div className="w-8 h-8 bg-quantem-red-600 rounded-lg flex items-center justify-center font-black italic text-white text-xl shadow-sm group-hover:bg-quantem-red-700 transition-colors">Q</div>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight leading-none text-slate-900">Quantem</h1>
                        <p className="text-[9px] text-quantem-red-500 font-bold uppercase tracking-widest mt-0.5">Project Portal</p>
                    </div>
                </div>
            </div>

            <nav className="flex-1 space-y-6 overflow-y-auto pr-2 custom-scrollbar">
                <div className="space-y-1">
                    <p className="px-3 text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] mb-2">Main</p>
                    {navItems.map((item) => (
                        <a
                            key={item.label}
                            href={item.href}
                            className={`flex items-center justify-between py-2.5 px-3 rounded-lg transition-all group ${pathname === item.href
                                ? 'text-quantem-red-600 bg-slate-50 border border-slate-100'
                                : 'text-slate-600 hover:text-quantem-red-600 hover:bg-slate-50'
                                }`}
                        >
                            <div className="flex items-center space-x-3">
                                <item.icon size={16} className={pathname === item.href ? 'text-quantem-red-500' : 'text-slate-400 group-hover:text-quantem-red-500'} />
                                <span className="text-[11px] font-bold tracking-wide uppercase">{item.label}</span>
                            </div>
                            <ChevronRight size={14} className={`transition-all ${pathname === item.href ? 'opacity-100 translate-x-1' : 'opacity-0 group-hover:opacity-100 group-hover:translate-x-1'}`} />
                        </a>
                    ))}
                </div>

                {projectId && (
                    <div className="space-y-1 animate-in">
                        <p className="px-3 text-[9px] font-black text-slate-300 uppercase tracking-[0.2em] mb-2">Mandate Explorer</p>
                        {projectNavItems.map((item) => (
                            <button
                                key={item.label}
                                onClick={() => handleTabChange(item.label)}
                                className={`w-full flex items-center justify-between py-2 px-3 rounded-lg transition-all group ${currentTab === item.label
                                    ? 'text-quantem-red-600 bg-slate-100 border border-slate-200/50'
                                    : 'text-slate-500 hover:text-quantem-red-600 hover:bg-slate-50'
                                    }`}
                            >
                                <div className="flex items-center space-x-3">
                                    <item.icon size={16} className={currentTab === item.label ? 'text-quantem-red-500' : 'text-slate-400 group-hover:text-quantem-red-500'} />
                                    <span className="text-[11px] font-bold tracking-wide uppercase">{item.label}</span>
                                </div>
                                {currentTab === item.label && <div className="w-1.5 h-1.5 bg-quantem-red-600 rounded-full"></div>}
                            </button>
                        ))}
                    </div>
                )}
            </nav>

            <div className="pt-6 border-t border-slate-100 space-y-4">
                <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mb-0.5">{user?.role?.replace('_', ' ') || 'Authenticating...'}</p>
                    <p className="text-xs font-bold text-slate-900">{user?.username || '...'}</p>
                </div>

                <button
                    onClick={() => { localStorage.removeItem('token'); window.location.href = '/login'; }}
                    className="w-full flex items-center space-x-3 py-2 px-3 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition-all group font-bold tracking-widest text-[10px] uppercase"
                >
                    <LogOut size={16} />
                    <span>Sign Out</span>
                </button>
            </div>
        </aside>
    );
}
