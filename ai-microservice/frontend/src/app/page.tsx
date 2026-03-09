"use client";

import React, { useState, useEffect } from 'react';
import { 
  Plus, MessageSquare, Clock, ArrowRight, Trash2, 
  Search, Grid, List as ListIcon, Bot, FileText, 
  Layout, MoreVertical, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

interface Chat {
  id: string;
  title: string;
  timestamp: string;
  sources: any[];
}

export default function RecentChatsScreen() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    fetchChats();
  }, []);

  const fetchChats = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8002/api/chats');
      const data = await res.json();
      setChats(data);
    } catch (error) {
      console.error("Failed to fetch chats:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteChat = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this analysis?")) return;
    
    try {
      await fetch(`http://127.0.0.1:8002/api/chats/${id}`, { method: 'DELETE' });
      setChats(prev => prev.filter(c => c.id !== id));
    } catch (error) {
      alert("Failed to delete chat.");
    }
  };

  const filteredChats = chats.filter(c => 
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-slate-300 font-sans">
      {/* Background Gradients */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-red-600/10 blur-[120px] rounded-full"></div>
        <div className="absolute top-[20%] -right-[10%] w-[30%] h-[50%] bg-blue-600/5 blur-[120px] rounded-full"></div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-8 py-12">
        {/* Header */}
        <header className="flex items-center justify-between mb-16">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-red-600 rounded-2xl flex items-center justify-center shadow-lg shadow-red-600/20">
              <Bot className="text-white" size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">Quantem <span className="text-red-600 italic">Analyst</span></h1>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-[0.2em]">Research Workspace</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <Link 
              href="/chat" 
              className="px-8 py-4 bg-red-600 hover:bg-red-700 text-white rounded-full text-sm font-bold shadow-xl shadow-red-600/20 transition-all active:scale-95 flex items-center gap-2 group"
            >
              <Plus size={18} className="group-hover:rotate-90 transition-transform duration-300" />
              New Analysis
            </Link>
            <div className="w-10 h-10 rounded-full bg-slate-800 border border-white/5 flex items-center justify-center cursor-pointer hover:bg-slate-700 transition-colors">
              <Zap size={18} className="text-slate-400" />
            </div>
          </div>
        </header>

        {/* Hero Section / Stats */}
        <section className="mb-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-8 bg-white/5 border border-white/5 rounded-[2.5rem] backdrop-blur-sm">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2">Total Analyses</p>
              <h3 className="text-4xl font-bold text-white mb-4">{chats.length}</h3>
              <div className="h-1 w-12 bg-red-600 rounded-full"></div>
            </div>
            <div className="p-8 bg-white/5 border border-white/5 rounded-[2.5rem] backdrop-blur-sm">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-2">Sources Indexed</p>
              <h3 className="text-4xl font-bold text-white mb-4">
                {chats.reduce((acc, c) => acc + (c.sources?.length || 0), 0)}
              </h3>
              <div className="h-1 w-12 bg-blue-600 rounded-full"></div>
            </div>
            <div className="p-8 bg-gradient-to-br from-red-600/20 to-transparent border border-red-600/10 rounded-[2.5rem] backdrop-blur-sm flex flex-col justify-between">
              <div>
                <h4 className="text-lg font-bold text-white mb-1">Local Intelligence</h4>
                <p className="text-xs text-slate-400">Your data never leaves your system.</p>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold text-red-500 uppercase tracking-widest mt-4">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                RAG Engine V2 Active
              </div>
            </div>
          </div>
        </section>

        {/* Content Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
          <div className="relative flex-1 max-w-2xl">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
            <input 
              type="text" 
              placeholder="Search previous chats and analyses..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-full py-4 pl-16 pr-8 text-sm outline-none focus:border-red-600/50 focus:ring-4 focus:ring-red-600/5 transition-all text-white"
            />
          </div>
          
          <div className="flex items-center gap-2 bg-white/5 p-1 rounded-full border border-white/10">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-2.5 rounded-full transition-all ${viewMode === 'grid' ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : 'text-slate-500 hover:text-white'}`}
            >
              <Grid size={18} />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`p-2.5 rounded-full transition-all ${viewMode === 'list' ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : 'text-slate-500 hover:text-white'}`}
            >
              <ListIcon size={18} />
            </button>
          </div>
        </div>

        {/* Chats Display */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-64 bg-white/5 rounded-[2.5rem] animate-pulse"></div>
            ))}
          </div>
        ) : filteredChats.length === 0 ? (
          <div className="py-32 text-center border-2 border-dashed border-white/5 rounded-[3rem] bg-white/[0.02]">
            <div className="w-20 h-20 bg-white/5 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <MessageSquare className="text-slate-600" size={40} />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No analyses found</h3>
            <p className="text-slate-500 text-sm max-w-xs mx-auto mb-10">Start a new chat to begin analyzing your documents with Quantem AI.</p>
            <Link 
              href="/chat" 
              className="inline-flex items-center gap-2 text-red-500 font-bold uppercase tracking-widest text-[10px] hover:text-red-400 transition-colors"
            >
              Launch Neural Engine <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className={viewMode === 'grid' 
            ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" 
            : "space-y-4"
          }>
            <AnimatePresence>
              {filteredChats.map((chat) => (
                <motion.div
                  key={chat.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                >
                  <Link href={`/chat/${chat.id}`}>
                    <div className={`group relative h-full bg-white/5 border border-white/5 rounded-[2.5rem] p-8 hover:bg-white/[0.08] hover:border-white/20 transition-all duration-300 flex flex-col justify-between ${viewMode === 'list' ? 'flex-row items-center py-6' : ''}`}>
                      <div className={viewMode === 'list' ? 'flex items-center gap-6' : ''}>
                        <div className={`w-12 h-12 rounded-2xl bg-red-600/10 text-red-600 flex items-center justify-center mb-6 transition-all group-hover:scale-110 group-hover:bg-red-600 group-hover:text-white ${viewMode === 'list' ? 'mb-0' : ''}`}>
                          <MessageSquare size={24} />
                        </div>
                        
                        <div>
                          <h4 className="text-lg font-bold text-white mb-2 line-clamp-2 pr-10">{chat.title || "Untitled Analysis"}</h4>
                          <div className="flex items-center gap-4 text-xs text-slate-500">
                            <span className="flex items-center gap-1.5 font-medium">
                              <Clock size={14} />
                              {new Date(chat.timestamp).toLocaleDateString()}
                            </span>
                            <span className="flex items-center gap-1.5 font-medium">
                              <FileText size={14} />
                              {chat.sources?.length || 0} Sources
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className={viewMode === 'list' ? 'flex items-center gap-4' : 'mt-10 flex items-center justify-between'}>
                        <div className="flex -space-x-2">
                          {[1, 2, 3].map(i => (
                            <div key={i} className="w-8 h-8 rounded-full border-2 border-[#121212] bg-slate-800 flex items-center justify-center">
                              <FileText size={12} className="text-slate-500" />
                            </div>
                          ))}
                          {(chat.sources?.length > 3) && (
                            <div className="w-8 h-8 rounded-full border-2 border-[#121212] bg-red-600 flex items-center justify-center text-[10px] font-bold text-white">
                              +{chat.sources.length - 3}
                            </div>
                          )}
                        </div>
                        
                        <button 
                          onClick={(e) => deleteChat(e, chat.id)}
                          className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-500 hover:bg-red-600 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      
                      <div className="absolute top-8 right-8 text-slate-600 group-hover:text-red-500 transition-colors">
                        <ArrowRight size={20} />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <style jsx global>{`
        body {
          background-color: #0a0a0a;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
      `}</style>
    </div>
  );
}
