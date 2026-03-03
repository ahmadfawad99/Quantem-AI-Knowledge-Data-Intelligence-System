"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const [isAuthorized, setIsAuthorized] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/login');
            return;
        }

        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = JSON.parse(atob(base64));

            if (jsonPayload.role !== 'Quantem_Admin') {
                router.push('/'); // Redirect unauthorized users to client dashboard
                return;
            }
            setIsAuthorized(true);
        } catch (e) {
            console.error(e);
            router.push('/login');
        }
    }, [router]);

    if (!isAuthorized) {
        return <div className="min-h-screen bg-slate-50 flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-quantem-red-600"></div>
        </div>;
    }

    return (
        <div className="min-h-screen bg-slate-50 w-full">
            {children}
        </div>
    );
}
