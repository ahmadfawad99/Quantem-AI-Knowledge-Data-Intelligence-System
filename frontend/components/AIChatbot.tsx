"use client";

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, Send, X, MessageSquare, Sparkles, User } from 'lucide-react';

export default function AIChatbot() {
    const [isOpen, setIsOpen] = useState(false);
    const [message, setMessage] = useState('');
    const [chatHistory, setChatHistory] = useState([
        { role: 'bot', text: 'Hello! I am your Quantem Assistant. How can I help you with your project data today?' }
    ]);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [chatHistory]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (!message.trim()) return;

        const newHistory = [...chatHistory, { role: 'user', text: message }];
        setChatHistory(newHistory);
        setMessage('');

        // Mock bot response
        setTimeout(() => {
            setChatHistory(prev => [...prev, {
                role: 'bot',
                text: "I'm currently in 'Gateway Mode'. My full analytical capabilities will be integrated soon to help you analyze project costs, timelines, and reports!"
            }]);
        }, 1000);
    };

    return (
        <div className="fixed bottom-8 right-8 z-[100] font-sans">
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20, scale: 0.95, filter: 'blur(10px)' }}
                        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, y: 20, scale: 0.95, filter: 'blur(10px)' }}
                        className="absolute bottom-20 right-0 w-[400px] h-[600px] bg-white/90 backdrop-blur-2xl border border-slate-200 rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden"
                    >
                        {/* Header */}
                        <div className="bg-slate-900 p-6 text-white flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-quantem-red-500 rounded-2xl flex items-center justify-center shadow-lg shadow-quantem-red-500/20">
                                    <Bot size={20} />
                                </div>
                                <div>
                                    <h3 className="text-sm font-black uppercase tracking-widest leading-none mb-1">Quantem AI</h3>
                                    <div className="flex items-center gap-1.5">
                                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Always Active</span>
                                    </div>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsOpen(false)}
                                className="p-2 hover:bg-white/10 rounded-xl transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Chat Window */}
                        <div
                            ref={scrollRef}
                            className="flex-1 p-6 overflow-y-auto space-y-6 scroll-smooth"
                        >
                            {chatHistory.map((chat, i) => (
                                <motion.div
                                    initial={{ opacity: 0, x: chat.role === 'user' ? 10 : -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    key={i}
                                    className={`flex ${chat.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                    <div className={`max-w-[80%] p-4 rounded-2xl ${chat.role === 'user'
                                        ? 'bg-quantem-red-600 text-white shadow-lg shadow-quantem-red-600/10'
                                        : 'bg-slate-100/50 border border-slate-100 text-slate-800'
                                        }`}>
                                        <p className="text-xs font-medium leading-relaxed">{chat.text}</p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>

                        {/* Footer/Input */}
                        <div className="p-6 border-t border-slate-100 bg-white/50 backdrop-blur-md">
                            <form onSubmit={handleSend} className="relative group">
                                <input
                                    type="text"
                                    value={message}
                                    onChange={(e) => setMessage(e.target.value)}
                                    placeholder="Ask anything about your projects..."
                                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4 pl-5 pr-14 text-xs font-bold focus:outline-none focus:bg-white focus:ring-4 focus:ring-quantem-red-500/5 focus:border-quantem-red-500 transition-all placeholder:text-slate-300"
                                />
                                <button
                                    type="submit"
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-slate-900 text-white rounded-xl hover:bg-quantem-red-600 transition-all active:scale-95 shadow-md"
                                >
                                    <Send size={16} />
                                </button>
                            </form>
                            <div className="mt-4 flex items-center justify-center gap-2 opacity-30">
                                <Sparkles size={10} className="text-quantem-red-500" />
                                <p className="text-[8px] font-black uppercase tracking-[0.3em] text-slate-400">Powered by Quantem Insights Engine</p>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Floating Action Button */}
            <div className="flex items-center gap-4">
                <AnimatePresence>
                    {!isOpen && (
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            className="bg-white/80 backdrop-blur-md px-4 py-2 rounded-xl shadow-lg border border-slate-100 hidden md:flex items-center gap-2"
                        >
                            <Sparkles size={14} className="text-quantem-red-500" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">Ask Quantem AI</span>
                        </motion.div>
                    )}
                </AnimatePresence>

                <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsOpen(!isOpen)}
                    className={`w-16 h-16 rounded-[1.75rem] shadow-2xl flex items-center justify-center transition-all duration-500 ${isOpen ? 'bg-slate-900 rotate-90' : 'bg-quantem-red-600 hover:bg-quantem-red-700'
                        }`}
                >
                    {isOpen ? (
                        <X size={28} className="text-white" />
                    ) : (
                        <div className="relative">
                            <Bot size={28} className="text-white" />
                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full border-2 border-quantem-red-600 animate-pulse"></div>
                        </div>
                    )}
                </motion.button>
            </div>
        </div>
    );
}
