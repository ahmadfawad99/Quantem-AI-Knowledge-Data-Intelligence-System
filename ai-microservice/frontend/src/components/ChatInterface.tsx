"use client";

import React, { useState, useEffect, useRef } from 'react';
import {
  Plus, Search, Globe, Zap, Upload, Link as LinkIcon,
  Database, FileText, MessageSquare, Layout,
  Headphones, Play, Share2, Settings, HelpCircle,
  Mic, Briefcase, Info, FileSpreadsheet, X, Send, Bot, User, AlertCircle,
  ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: string[];
  evidence?: any[];
  timestamp: Date;
}

interface ChatInterfaceProps {
  initialChatId?: string;
}

export default function ChatInterface({ initialChatId }: ChatInterfaceProps) {
  const [chatId, setChatId] = useState<string | undefined>(initialChatId);
  const [sources, setSources] = useState<any[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [studioResult, setStudioResult] = useState<{ output: string, type: string } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialChatId) {
      loadChatHistory(initialChatId);
    }
  }, [initialChatId]);

  const loadChatHistory = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`http://127.0.0.1:8002/api/chats/${id}`);
      const data = await res.json();
      
      const history = data.messages.map((m: any, idx: number) => ({
        id: `h-${idx}`,
        role: m.role,
        content: m.content,
        citations: m.sources,
        timestamp: new Date(m.timestamp)
      }));
      
      setMessages(history);
      setSources(data.sources || []);
      setChatId(id);
    } catch (error) {
      console.error("Failed to load history:", error);
    } finally {
      setIsLoading(false);
    }
  };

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
      const res = await fetch('http://127.0.0.1:8002/api/chat/rag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: userMsg.content,
          history: messages.map(m => ({ role: m.role, content: m.content })),
          chat_id: chatId
        })
      });
      const data = await res.json();

      if (!chatId && data.chat_id) {
        setChatId(data.chat_id);
        // We don't push state here to avoid re-rendering issues, 
        // but in a real app we might want to update the URL
      }

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.answer,
        citations: data.sources,
        evidence: data.evidence,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: "Error connecting to RAG backend. Ensure the microservice is running on port 8002.",
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStudioTool = async (tool: string) => {
    if (messages.length === 0) {
      alert("Ask a few questions first to build some research context!");
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:8002/api/studio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool_type: tool,
          history: messages.map(m => ({ role: m.role, content: m.content }))
        })
      });
      const data = await res.json();
      setStudioResult(data);
    } catch (error) {
      alert("Failed to generate studio artifact.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }
    if (chatId) formData.append('chat_id', chatId);

    try {
      const res = await fetch('http://127.0.0.1:8002/api/ingest', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      const newSources = (data.ingested || [])
        .filter((f: any) => f.status === 'success')
        .map((f: any) => ({ name: f.filename, type: f.filename.split('.').pop().toUpperCase() }));

      setSources(prev => [...prev, ...newSources]);
      if (newSources.length > 0) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          role: 'assistant',
          content: `Successfully ingested ${newSources.length} documents. I'm ready to answer questions about them!`,
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      alert("Failed to ingest documents.");
    } finally {
      setIsUploading(false);
      setIsUploadModalOpen(false);
    }
  };

  return (
    <div className="flex h-screen bg-[#0f0f0f] text-slate-300 font-sans overflow-hidden">
      <input type="file" multiple ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.docx,.doc,.xlsx,.xls,.txt,.csv" />

      {/* --- LEFT PANEL: SOURCES --- */}
      <div className="w-80 flex flex-col border-r border-white/5 bg-[#141414]">
        <div className="p-6">
          <Link href="/" className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors mb-8 text-[10px] font-black uppercase tracking-widest group">
            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
            Back to dashboard
          </Link>
          <div className="flex items-center justify-between mb-8 text-white">
            <h2 className="text-xl font-medium tracking-tight">Sources</h2>
            <Layout size={18} className="text-slate-500 cursor-pointer hover:text-white" />
          </div>
          <button onClick={() => setIsUploadModalOpen(true)} className="w-full py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full flex items-center justify-center gap-3 text-sm font-semibold text-white transition-all">
            <Plus size={18} /> Add sources
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 space-y-3 custom-scrollbar px-2 mb-4">
          {sources.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 opacity-20 text-center">
              <FileText size={40} className="mb-3" />
              <p className="text-[10px] font-bold uppercase tracking-widest">No sources added</p>
            </div>
          ) : (
            sources.map((s, i) => (
              <div key={i} className="p-4 bg-[#1e1e1e] border border-white/5 rounded-2xl flex items-center gap-3 hover:border-white/20 cursor-default transition-all">
                <div className="w-8 h-8 rounded-lg bg-red-600/10 text-red-500 flex items-center justify-center shrink-0">
                  <FileText size={16} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{s.name}</p>
                  <p className="text-[9px] text-slate-600 font-black uppercase tracking-widest">{s.type}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* --- CENTER PANEL: CHAT --- */}
      <div className="flex-1 flex flex-col bg-[#0f0f0f] relative overflow-hidden">
        <div className="h-20 px-8 flex items-center justify-between border-b border-white/5 bg-[#0f0f0f]/80 backdrop-blur-md z-30">
          <div className="flex items-center gap-3">
             <Bot className="text-red-600" size={24} />
             <h1 className="text-lg font-medium text-white tracking-tight">Quantem Analysis Workspace</h1>
          </div>
          <div className="flex items-center gap-4">
            <a href="/poc2" className="text-[10px] font-black uppercase tracking-widest text-red-500 bg-red-500/10 px-3 py-1.5 rounded-full hover:bg-red-500 hover:text-white transition-all">View POC 2 Simulation</a>
            <button className="px-5 py-2.5 bg-red-600 hover:bg-red-700 rounded-full text-xs font-bold text-white shadow-xl shadow-red-500/10 active:scale-95 transition-all">Share</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-12">
          <AnimatePresence mode="popLayout">
            {messages.length === 0 ? (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto">
                <Bot className="text-red-600 mb-6" size={48} />
                <h2 className="text-2xl font-semibold text-white mb-2 tracking-tight italic decoration-red-600/30 underline underline-offset-8">Add a source to get started</h2>
                <p className="text-slate-500 text-sm">Upload documents to unlock the power of local data intelligence.</p>
              </motion.div>
            ) : (
              <div className="max-w-3xl mx-auto space-y-12 pb-24">
                {messages.map((msg) => (
                  <motion.div key={msg.id} initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }} animate={{ opacity: 1, x: 0 }} className={`flex gap-6 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-lg ${msg.role === 'user' ? 'bg-slate-800 text-white' : 'bg-red-600 text-white'}`}>
                      {msg.role === 'user' ? <User size={18} /> : <Bot size={20} />}
                    </div>
                    <div className={`flex-1 space-y-2.5 ${msg.role === 'user' ? 'text-right' : ''}`}>
                      <div className={`text-sm leading-relaxed p-5 rounded-3xl ${msg.role === 'user' ? 'bg-white/5 text-white rounded-tr-none shadow-xl border border-white/5' : 'bg-white/5 text-slate-200 rounded-tl-none border border-white/5'}`}>
                        {msg.content}
                      </div>
                      {msg.citations && msg.citations.length > 0 && (
                        <div className={`flex flex-wrap gap-2 pt-1 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                          {msg.citations.map((c, i) => (
                            <span key={i} className="px-2.5 py-1.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 rounded-lg text-[10px] font-black uppercase tracking-[0.1em] flex items-center gap-1.5"><FileText size={12} /> {c}</span>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
                {isLoading && (
                  <div className="flex gap-6">
                    <div className="w-10 h-10 bg-red-600 rounded-xl animate-pulse"></div>
                    <div className="flex gap-1.5 items-center">
                      {[0, 1, 2].map(i => <div key={i} className="w-1.5 h-1.5 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: `${i * 100}ms` }}></div>)}
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </AnimatePresence>
        </div>

        <div className="p-10 flex justify-center bg-gradient-to-t from-[#0f0f0f] to-transparent pt-20">
          <div className="w-full max-w-4xl relative">
            <form onSubmit={handleSendMessage}>
              <input
                disabled={sources.length === 0}
                value={input} onChange={e => setInput(e.target.value)}
                placeholder={sources.length === 0 ? "Upload a source to get started" : "Ask a question about your sources..."}
                className="w-full bg-[#1e1e1e] border border-white/10 rounded-full py-5 px-10 text-sm outline-none focus:border-red-600 focus:ring-4 focus:ring-red-600/5 transition-all shadow-2xl pr-20"
              />
              <button type="submit" disabled={!input.trim() || isLoading} className="absolute right-3 top-1/2 -translate-y-1/2 w-12 h-12 bg-red-600 hover:bg-red-700 text-white rounded-full flex items-center justify-center shadow-lg shadow-red-600/20 transition-all active:scale-95 disabled:opacity-20">
                <Send size={18} />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* --- RIGHT PANEL: STUDIO --- */}
      <div className="w-80 flex flex-col border-l border-white/5 bg-[#141414]">
        <div className="p-6">
          <h2 className="text-xl font-medium text-white mb-8 tracking-tight">Studio</h2>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { id: 'report', label: 'Reports', icon: FileText },
              { id: 'mind_map', label: 'Mind Map', icon: Share2 },
              { id: 'data_table', label: 'Data Table', icon: FileSpreadsheet },
              { id: 'summary', label: 'Summary', icon: Info },
              { id: 'audio', label: 'Audio', icon: Headphones },
              { id: 'flashcards', label: 'Cards', icon: MessageSquare }
            ].map((t) => (
              <button key={t.id} onClick={() => handleStudioTool(t.id)} className="p-4 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl flex flex-col items-center justify-center gap-3 transition-all group active:scale-95">
                <t.icon size={20} className="text-slate-500 group-hover:text-red-600" />
                <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 group-hover:text-white">{t.label}</span>
              </button>
            ))}
          </div>
          <div className="mt-20 text-center px-6 opacity-20">
            <Zap size={40} className="mx-auto mb-4 stroke-[1]" />
            <p className="text-[10px] uppercase font-black tracking-widest leading-loose text-white">Generate artifacts<br />from chat history</p>
          </div>
        </div>
      </div>

      {/* --- STUDIO MODAL --- */}
      <AnimatePresence>
        {studioResult && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/95 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-4xl bg-[#141414] border border-white/10 rounded-[2.5rem] overflow-hidden flex flex-col max-h-[90vh]">
              <div className="flex items-center justify-between p-8 border-b border-white/5">
                <h3 className="text-2xl font-semibold text-white tracking-tight uppercase tracking-[0.1em]">{studioResult.type} Artifact</h3>
                <button onClick={() => setStudioResult(null)} className="p-2.5 bg-white/5 hover:bg-white/10 rounded-full transition-colors"><X size={20} /></button>
              </div>
              <div className="flex-1 overflow-y-auto p-12 custom-scrollbar bg-[#0f0f0f]/50">
                <div className="prose prose-invert max-w-none prose-sm">
                  <pre className="whitespace-pre-wrap font-sans text-slate-300 leading-relaxed text-sm">{studioResult.output}</pre>
                </div>
              </div>
              <div className="p-8 border-t border-white/5 flex justify-end gap-4">
                <button className="px-6 py-2.5 bg-white text-black text-xs font-black uppercase tracking-widest rounded-full hover:bg-slate-200">Download PDF</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- UPLOAD MODAL --- */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-2xl bg-[#1e1e1e] border border-white/10 rounded-[3rem] p-12 relative shadow-2xl">
              <button onClick={() => setIsUploadModalOpen(false)} className="absolute top-10 right-10 text-slate-500 hover:text-white"><X size={28} /></button>
              <h3 className="text-3xl font-medium text-white mb-10 tracking-tight">Ingest <span className="text-red-600">Knowledge</span></h3>

              <div className="p-16 border-2 border-dashed border-white/5 rounded-[3rem] bg-[#141414] text-center">
                {isUploading ? (
                  <div className="space-y-6">
                    <Bot className="text-red-600 animate-spin mx-auto" size={48} />
                    <p className="text-xl font-medium text-white">Analyzing & Embedding...</p>
                  </div>
                ) : (
                  <>
                    <p className="text-xl text-white mb-2">Drop files here</p>
                    <p className="text-slate-500 text-sm mb-12 italic">PDF, DOCX, XLSX supported</p>
                    <button onClick={() => fileInputRef.current?.click()} className="px-10 py-4 bg-red-600 hover:bg-red-700 text-white rounded-full text-xs font-black uppercase tracking-widest transition-all">Select Files</button>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        body { font-family: 'Inter', sans-serif; cursor: default; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
      `}</style>
    </div>
  );
}
