"use client";

import { usePathname } from "next/navigation";
import Navbar from "./Navbar";
import AIChatbot from "./AIChatbot";

export default function LayoutWrapper({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const isLoginPage = pathname === "/login";

    return (
        <div className="flex flex-col bg-slate-50 min-h-screen text-slate-900 transition-colors duration-300">
            {!isLoginPage && <Navbar />}
            <main className="flex-1 bg-white transition-colors duration-300">
                {children}
            </main>
            {!isLoginPage && <AIChatbot />}
        </div>
    );
}
