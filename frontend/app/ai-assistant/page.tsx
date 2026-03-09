"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Bot, Send, User, Search, RefreshCw, FileText, Activity, AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    citations?: string[];
    evidence_rows?: any[]; // For the deterministic pandas output
    timestamp: Date;
}

export default function AIAssistant() {
    const [messages, setMessages] = useState<Message[]>([{
        id: 'welcome',
        role: 'assistant',
        content: "Hello! I am your Quantem AI Assistant. You can ask me questions about historical tender records, material rates, and past projects. What would you like to know?",
        timestamp: new Date()
    }]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isIndexing, setIsIndexing] = useState(false);
    const [userRole, setUserRole] = useState<string>('');

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const router = useRouter();
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

    useEffect(() => {
        if (!token) {
            router.push('/login');
            return;
        }
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = JSON.parse(atob(base64));
            setUserRole(jsonPayload.role);
        } catch (e) {
            console.error(e);
        }
    }, [router, token]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, isLoading]);

    const handleSendMessage = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!input.trim() || isLoading) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: input.trim(),
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsLoading(true);

        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}/api/chat`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ query: userMsg.content })
            });

            if (!res.ok) {
                const errorText = await res.text();
                throw new Error(`HTTP ${res.status} - ${errorText}`);
            }

            const data = await res.json();

            const aiMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: data.answer || "I'm sorry, I couldn't generate a response.",
                citations: data.citations || [],
                evidence_rows: data.evidence_rows || [],
                timestamp: new Date()
            };

            setMessages(prev => [...prev, aiMsg]);
        } catch (error: any) {
            console.error("Chat Error Detail:", error);
            setMessages(prev => [...prev, {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: `Error: ${error.message || "Failed to connect to AI engine."}`,
                timestamp: new Date()
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleReindex = async () => {
        if (!confirm("This will rebuild the entire local vector index. Proceed?")) return;
        setIsIndexing(true);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001'}/admin/index-data`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = await res.json();
            alert(data.message || "Re-indexing complete.");
        } catch (error) {
            alert("Error triggering re-index.");
        } finally {
            setIsIndexing(false);
        }
    };

    return (
        <div className="bg-slate-50 min-h-[calc(100vh-80px)] p-8">
            <div className="max-w-5xl mx-auto flex flex-col h-[calc(100vh-140px)]">

                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h1 className="text-4xl font-black tracking-tight text-slate-900 mb-2 flex items-center gap-4">
                            <Bot className="text-quantem-red-500" size={40} />
                            Knowledge Assistant
                        </h1>
                        <p className="text-slate-500 font-medium tracking-tight">Ask questions about historical project and tender data in natural language.</p>
                    </div>
                    {userRole === 'Quantem_Admin' && (
                        <button
                            onClick={handleReindex}
                            disabled={isIndexing}
                            className="flex items-center gap-2 bg-white text-slate-600 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border border-slate-200 shadow-sm hover:border-quantem-red-500 hover:text-quantem-red-600 transition-all disabled:opacity-50"
                        >
                            <RefreshCw size={14} className={isIndexing ? 'animate-spin' : ''} />
                            {isIndexing ? 'Indexing Data...' : 'Rebuild Vector Index'}
                        </button>
                    )}
                </div>

                {/* Chat Container */}
                <div className="flex-1 bg-white rounded-[2.5rem] shadow-xl border border-slate-200 overflow-hidden flex flex-col relative">

                    {/* Privacy Banner */}
                    <div className="bg-slate-900 px-6 py-3 flex items-center justify-between z-10">
                        <div className="flex items-center gap-2 text-emerald-400 text-[10px] font-black uppercase tracking-[0.2em]">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse block"></span>
                            100% Local RAG Engine Active
                        </div>
                        <div className="flex items-center gap-2 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                            <AlertCircle size={14} /> Zero Cloud Logging
                        </div>
                    </div>

                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                        <AnimatePresence>
                            {messages.map((msg) => (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    key={msg.id}
                                    className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                                >
                                    <div className={`w-12 h-12 rounded-[1.2rem] flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-slate-900 text-white' : 'bg-quantem-red-50 text-quantem-red-600'}`}>
                                        {msg.role === 'user' ? <User size={20} /> : <Bot size={24} />}
                                    </div>
                                    <div className={`max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-2`}>
                                        <div className={`p-5 rounded-[1.5rem] leading-relaxed text-sm ${msg.role === 'user'
                                            ? 'bg-slate-900 text-white rounded-tr-sm shadow-md'
                                            : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-sm'
                                            }`}>
                                            {msg.content}
                                        </div>

                                        {/* Render CSV DataFrame Evidence if provided */}
                                        {msg.evidence_rows && msg.evidence_rows.length > 0 && (
                                            <div className="mt-4 bg-gray-900 border border-gray-700/50 rounded-lg overflow-hidden relative group shadow-sm">
                                                <div className="bg-gray-800/80 px-4 py-2 text-xs font-semibold text-gray-300 font-mono flex justify-between items-center border-b border-gray-700/50">
                                                    <span>Verified Data Source ({msg.evidence_rows.length} rows)</span>
                                                </div>
                                                <div className="overflow-x-auto max-w-[600px] fancy-scrollbar">
                                                    <table className="w-full text-left text-sm whitespace-nowrap">
                                                        <thead className="bg-gray-800/40 text-gray-400">
                                                            <tr>
                                                                {Object.keys(msg.evidence_rows[0]).map((key) => (
                                                                    <th key={key} className="px-4 py-3 font-medium tracking-wider">{key}</th>
                                                                ))}
                                                            </tr>
                                                        </thead>
                                                        <tbody className="divide-y divide-gray-800/60">
                                                            {msg.evidence_rows.map((row, idx) => (
                                                                <tr key={idx} className="hover:bg-gray-800/30 transition-colors">
                                                                    {Object.values(row).map((val: any, i) => (
                                                                        <td key={i} className="px-4 py-3 text-gray-300">
                                                                            {typeof val === 'number' && val > 1000 ? val.toLocaleString() : String(val)}
                                                                        </td>
                                                                    ))}
                                                                </tr>
                                                            ))}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        )}

                                        {/* Render Standard Document Citations if provided (for hybrid RAG) */}
                                        {msg.citations && msg.citations.length > 0 && (
                                            <div className="flex flex-wrap gap-2 mt-2">
                                                {msg.citations.map((cite, i) => (
                                                    <div key={i} className="flex items-center gap-2 bg-amber-50 text-amber-700 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border border-amber-200/50 cursor-pointer hover:bg-amber-100 transition-colors">
                                                        <FileText size={12} />
                                                        Source: {cite}
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest px-2">
                                            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>

                        {isLoading && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-4">
                                <div className="w-12 h-12 rounded-[1.2rem] flex items-center justify-center shrink-0 bg-quantem-red-50 text-quantem-red-600">
                                    <Activity size={20} className="animate-pulse" />
                                </div>
                                <div className="bg-white border border-slate-200 rounded-[1.5rem] rounded-tl-sm p-6 flex items-center gap-2 shadow-sm">
                                    <span className="w-2 h-2 rounded-full bg-quantem-red-400 animate-bounce"></span>
                                    <span className="w-2 h-2 rounded-full bg-quantem-red-400 animate-bounce delay-100"></span>
                                    <span className="w-2 h-2 rounded-full bg-quantem-red-400 animate-bounce delay-200"></span>
                                    <span className="ml-3 text-xs font-black text-slate-400 uppercase tracking-widest">Searching Vector Database...</span>
                                </div>
                            </motion.div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input Area */}
                    <div className="p-6 bg-white border-t border-slate-100">
                        <form onSubmit={handleSendMessage} className="relative flex items-center">
                            <div className="absolute left-6 text-slate-400 pointer-events-none">
                                <Search size={20} />
                            </div>
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Ask about historical material rates, timelines, or specific client projects..."
                                className="w-full bg-slate-50 hover:bg-slate-100 focus:bg-white text-slate-900 placeholder:text-slate-400 rounded-full pl-16 pr-32 py-5 text-sm font-medium border border-slate-200 focus:outline-none focus:border-quantem-red-500 focus:ring-4 focus:ring-quantem-red-500/10 transition-all outline-none"
                                disabled={isLoading}
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || isLoading}
                                className="absolute right-3 bg-quantem-red-500 hover:bg-quantem-red-600 border border-quantem-red-400 text-white rounded-full px-6 py-3 text-xs font-black uppercase tracking-widest disabled:opacity-50 disabled:hover:bg-quantem-red-500 transition-all flex items-center gap-2 shadow-sm shadow-quantem-red-500/30"
                            >
                                Send
                                <Send size={14} />
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            <style jsx global>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #cbd5e1;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #94a3b8;
                }
            `}</style>
        </div>
    );
}
