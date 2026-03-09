"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  FileText,
  Plus,
  X,
  Send,
  Bot,
  User,
  Activity,
  Mic,
  MicOff,
  Settings,
  MoreVertical,
  Book,
  Trash2,
  ChevronRight,
  Upload,
  Share2,
  ArrowLeft,
  Square,
  MessageSquare,
  Download,
  Edit2,
  Check
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// --- TYPES ---
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: string[];
  timestamp: Date;
}

// --- UTILS: Text Formatter ---
const MarkdownLite = ({ content }: { content: string }) => {
  if (!content) return null;
  const lines = content.split("\n");

  const formatInline = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return <strong key={i} className="font-black text-slate-900">{part.slice(2, -2)}</strong>;
      }
      return part;
    });
  };

  return (
    <div className="space-y-4">
      {lines.map((line, i) => {
        if (line.trim().startsWith("###")) {
          return (
            <h3 key={i} className="text-sm font-black text-slate-900 uppercase tracking-widest mt-8 mb-4 border-b border-slate-100 pb-2 flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-red-600 rounded-full"></span>
              {formatInline(line.replace("###", "").trim())}
            </h3>
          );
        }
        if (line.trim().startsWith("-") || line.trim().startsWith("*")) {
          return (
            <div key={i} className="flex gap-3 pl-2 py-0.5">
              <span className="text-red-500 font-black shrink-0 mt-1">•</span>
              <span className="text-[14px] leading-relaxed text-slate-700 font-medium">
                {formatInline(line.replace(/^[-*]\s*/, ""))}
              </span>
            </div>
          );
        }
        if (line.trim().length === 0) return <div key={i} className="h-2" />;
        return (
          <p key={i} className="text-[15px] leading-relaxed text-slate-600 font-medium tracking-tight">
            {formatInline(line)}
          </p>
        );
      })}
    </div>
  );
};

export default function PerfectPoc2() {
  const [sources, setSources] = useState<any[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [chatThreads, setChatThreads] = useState<any[]>([]);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [chatTitle, setChatTitle] = useState("New Conversation");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [mounted, setMounted] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setMounted(true);
    fetchThreads();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const fetchThreads = async () => {
    try {
      const res = await fetch("http://localhost:8002/api/chats");
      const data = await res.json();
      setChatThreads(data);
    } catch (err) {
      console.error("Fetch failed:", err);
    }
  };

  const loadChatHistory = async (chat: any) => {
    setIsLoading(true);
    setCurrentChatId(chat.id);
    setChatTitle(chat.title || "Untitled Chat");
    try {
      const res = await fetch(`http://localhost:8002/api/chats/${chat.id}`);
      const data = await res.json();
      setMessages((data.messages || []).map((m: any, idx: number) => ({
        id: `${chat.id}-${idx}`,
        role: m.role,
        content: m.content,
        citations: m.sources,
        timestamp: new Date(m.timestamp),
      })));
      setSources(data.sources || []);
    } catch (err) {
      console.error("Load failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const startNewChat = () => {
    setMessages([]);
    setSources([]);
    setCurrentChatId(null);
    setChatTitle("New Conversation");
    setInput("");
    setIsUploadModalOpen(true);
  };

  const updateTitle = async () => {
    if (!currentChatId || !chatTitle.trim()) {
      setIsEditingTitle(false);
      return;
    }
    try {
      await fetch(`http://localhost:8002/api/chats/${currentChatId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: chatTitle.trim() }),
      });
      fetchThreads();
    } catch (err) {
      console.error("Title update failed:", err);
    } finally {
      setIsEditingTitle(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsLoading(true);

    try {
      abortControllerRef.current = new AbortController();
      const res = await fetch("http://localhost:8002/api/chat/rag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: userMsg.content,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          chat_id: currentChatId,
        }),
        signal: abortControllerRef.current.signal,
      });
      const data = await res.json();
      if (!currentChatId) {
        setCurrentChatId(data.chat_id);
        fetchThreads();
      }

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.answer,
        citations: data.sources,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        setMessages((prev) => [...prev, { id: "err", role: "assistant", content: "Connection error.", timestamp: new Date() }]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsLoading(false);
    }
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return alert("Not supported");
    const rec = new SpeechRecognition();
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onresult = (e: any) => setInput(e.results[0][0].transcript);
    rec.start();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsUploading(true);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) formData.append("files", files[i]);
    const url = new URL("http://127.0.0.1:8002/api/ingest");
    if (currentChatId) url.searchParams.append("chat_id", currentChatId);
    try {
      const res = await fetch(url.toString(), { method: "POST", body: formData });
      const data = await res.json();
      const newS = (data.ingested || []).filter((f: any) => f.status === "success").map((f: any) => ({ name: f.filename, type: f.filename.split(".").pop().toUpperCase() }));
      setSources((prev) => [...prev, ...newS]);
    } catch { alert("Upload failed"); } finally { setIsUploading(false); setIsUploadModalOpen(false); }
  };

  const handleExportPdf = () => {
    window.print();
  };

  const handleBackToHome = () => {
    setCurrentChatId(null);
    setMessages([]);
    setSources([]);
    setChatTitle("New Conversation");
    setInput("");
  };

  const isHome = !currentChatId && messages.length === 0 && sources.length === 0;

  return (
    <div className="flex h-screen bg-[#F8F9FA] text-slate-800 font-sans overflow-hidden">
      <input type="file" multiple ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.docx,.doc,.xlsx,.xls,.txt,.csv" />

      {/* --- DASHBOARD (HOME) --- */}
      <AnimatePresence>
        {isHome && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 overflow-y-auto p-12 bg-white">
            <div className="max-w-5xl mx-auto">
              <header className="flex items-center justify-between mb-16">
                 <img src="/quantem_logo.png" alt="Quantem" className="h-10 object-contain" />
                 <button onClick={startNewChat} className="px-8 py-3 bg-red-600 text-white rounded-full text-sm font-black hover:bg-red-700 shadow-xl transition-all active:scale-95 flex items-center gap-2">
                    <Plus size={18} /> New Conversation
                 </button>
              </header>
              <h2 className="text-3xl font-black text-slate-900 mb-8 tracking-tighter">Recent chats</h2>
              <div className="border border-slate-200 rounded-3xl overflow-hidden shadow-sm bg-white">
                 <div className="grid grid-cols-12 px-8 py-4 bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-200">
                    <div className="col-span-7">Title</div>
                    <div className="col-span-3">Date</div>
                    <div className="col-span-2 text-right">Delete</div>
                 </div>
                 <div className="divide-y divide-slate-100">
                    {chatThreads.map(chat => (
                      <div key={chat.id} onClick={() => loadChatHistory(chat)} className="grid grid-cols-12 px-8 py-5 items-center group hover:bg-slate-50 cursor-pointer transition-all">
                        <div className="col-span-7 flex items-center gap-4 font-bold text-slate-800"><MessageSquare size={18} className="text-slate-300 group-hover:text-red-600" /> {chat.title}</div>
                        <div className="col-span-3 text-xs text-slate-500 font-medium">{mounted ? new Date(chat.timestamp).toLocaleDateString() : ""}</div>
                        <div className="col-span-2 text-right">
                           <button onClick={(e) => { e.stopPropagation(); fetch(`http://localhost:8002/api/chats/${chat.id}`, {method: 'DELETE'}).then(fetchThreads); }} className="p-2 text-slate-300 hover:text-red-600 transition-colors"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    ))}
                    {chatThreads.length === 0 && <div className="py-20 text-center text-slate-300 italic">No previous threads.</div>}
                 </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- WORKSPACE (ACTIVE CHAT) --- */}
      {!isHome && (
        <div className="flex-1 flex overflow-hidden animate-in fade-in duration-500">
          {/* Sidebar */}
          <div className="w-80 border-r border-slate-200 bg-white flex flex-col no-print">
            <div className="p-6">
              <button onClick={handleBackToHome} className="flex items-center gap-2 text-slate-400 hover:text-red-600 transition-colors mb-8 text-[10px] font-black uppercase tracking-widest group">
                 <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" /> Back to list
              </button>
              <div className="flex items-center justify-between mb-8">
                 <h2 className="text-xl font-bold tracking-tight">Sources</h2>
                 <button onClick={() => setIsUploadModalOpen(true)} className="p-2 bg-slate-50 text-slate-400 hover:text-red-600 rounded-lg transition-colors"><Plus size={16} /></button>
              </div>
              <div className="space-y-3 overflow-y-auto custom-scrollbar max-h-[70vh]">
                 {sources.map((s, i) => (
                   <div key={i} className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl">
                      <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0"><FileText size={16} /></div>
                      <div className="min-w-0"><p className="text-[11px] font-bold text-slate-800 truncate">{s.name}</p><p className="text-[8px] font-black text-slate-400 uppercase">{s.type}</p></div>
                   </div>
                 ))}
                 {sources.length === 0 && <div className="py-12 text-center opacity-30 text-[10px] font-black uppercase tracking-widest">No context</div>}
              </div>
            </div>
          </div>

          {/* Chat Container */}
          <div className="flex-1 flex flex-col bg-white overflow-hidden print-area">
            <header className="h-16 px-10 flex items-center justify-between border-b border-slate-100 bg-white/80 backdrop-blur-md no-print">
               <div className="flex items-center gap-6 group">
                  <button onClick={handleBackToHome} className="p-2 bg-slate-50 text-slate-400 hover:text-red-600 rounded-full transition-all group/back">
                     <ArrowLeft size={18} className="group-hover/back:-translate-x-1 transition-transform" />
                  </button>
                  {isEditingTitle ? (
                    <div className="flex items-center gap-2">
                       <input 
                         autoFocus
                         className="bg-slate-50 border border-red-200 rounded-lg px-3 py-1 text-xs font-bold text-slate-900 outline-none"
                         value={chatTitle}
                         onChange={e => setChatTitle(e.target.value)}
                         onKeyDown={e => e.key === 'Enter' && updateTitle()}
                       />
                       <button onClick={updateTitle} className="p-1 bg-red-600 text-white rounded-md"><Check size={14} /></button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                       <h2 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">{chatTitle}</h2>
                       <button onClick={() => setIsEditingTitle(true)} className="p-1 px-2 text-slate-300 hover:text-red-600 transition-colors bg-slate-50 rounded-md flex items-center gap-1">
                          <Edit2 size={10} /> <span className="text-[8px] font-black uppercase">Edit</span>
                       </button>
                    </div>
                  )}
               </div>
               <div className="flex items-center gap-4">
                  <button onClick={handleExportPdf} className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-full text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all">
                     <Download size={14} /> Export PDF
                  </button>
                  <div className="flex items-center gap-4 text-emerald-500 text-[10px] font-black uppercase">
                     <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" /> Neural Ready
                  </div>
               </div>
            </header>

            <div className="flex-1 overflow-y-auto p-12 custom-scrollbar bg-[#FDFDFD] print-scroll">
               <div className="max-w-4xl mx-auto space-y-10 pb-32">
                 {/* Print Title (Only visible in PDF) */}
                 <div className="hidden print:block mb-10 border-b-2 border-red-600 pb-6">
                    <img src="/quantem_logo.png" alt="Quantem" className="h-12 mb-6" />
                    <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">{chatTitle}</h1>
                    <p className="text-xs font-bold text-slate-500 mt-2">Intelligence Report Generated on {new Date().toLocaleDateString()}</p>
                 </div>

                 {messages.length === 0 ? (
                   <div className="py-20 flex flex-col items-center text-center space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-700">
                      <div className="w-24 h-24 bg-red-50 rounded-[2.5rem] flex items-center justify-center text-red-600 shadow-inner border border-red-100/50">
                        <Activity size={40} />
                      </div>
                      <div className="space-y-4">
                        <h3 className="text-4xl font-black text-slate-900 tracking-tighter">Neural Session Active</h3>
                        <p className="text-slate-400 font-medium max-w-sm mx-auto leading-relaxed text-base">
                          Your intelligence sources have been successfully ingested. Ask a question below to start your research.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-4 w-full max-w-xl no-print">
                         {[
                           "Summarize the key findings",
                           "Identify potential risk factors",
                           "Extract all financial data points",
                           "Generate an executive overview"
                         ].map(hint => (
                           <button 
                             key={hint}
                             onClick={() => setInput(hint)}
                             className="p-6 bg-white border border-slate-100 rounded-[2rem] text-[10px] font-black uppercase tracking-widest text-slate-400 hover:border-red-600 hover:text-red-600 hover:shadow-xl hover:shadow-red-50 transition-all text-left shadow-sm group relative overflow-hidden"
                           >
                              <div className="absolute top-0 left-0 w-1 h-full bg-red-600 -translate-x-full group-hover:translate-x-0 transition-transform" />
                              {hint}
                           </button>
                         ))}
                      </div>
                   </div>
                 ) : (
                   messages.map((msg, i) => (
                     <div key={i} className={`flex gap-6 ${msg.role === 'user' ? 'flex-row-reverse' : ''} print:block print:mb-8`}>
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${msg.role === 'user' ? 'bg-slate-50 text-slate-400 border-slate-100' : 'bg-red-600 text-white border-red-500'} print:hidden`}>
                           {msg.role === 'user' ? <User size={18} /> : <Bot size={20} />}
                        </div>
                        <div className={`flex-1 ${msg.role === 'user' ? 'text-right' : ''}`}>
                           <div className={`text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2 hidden print:block`}>
                              {msg.role === 'user' ? 'RUBEN QUANTEM' : 'QUANTEM AI ANALYST'}
                           </div>
                           <div className={`text-[15px] leading-relaxed p-8 rounded-[2rem] shadow-sm bg-white border border-slate-100 ${msg.role === 'user' ? 'rounded-tr-none' : 'rounded-tl-none'} print:border-slate-200 print:shadow-none print:p-0 print:border-0`}>
                              {msg.role === 'assistant' ? <MarkdownLite content={msg.content} /> : <p className="font-bold">{msg.content}</p>}
                           </div>
                           {msg.citations && msg.citations.length > 0 && (
                             <div className={`flex flex-wrap gap-2 pt-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} print:mt-2`}>
                                {msg.citations.map((c, idx) => (
                                  <span key={idx} className="px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-[10px] font-black text-slate-500 uppercase flex items-center gap-2 print:border-slate-200"><FileText size={12} className="text-red-500" /> {c}</span>
                                ))}
                             </div>
                           )}
                        </div>
                     </div>
                   ))
                 )}
                 {isLoading && (
                   <div className="flex gap-6 no-print">
                      <div className="w-10 h-10 bg-red-600 rounded-xl flex items-center justify-center animate-pulse"><Activity size={20} className="text-white" /></div>
                      <div className="flex gap-2 items-center">{[0,1,2].map(j => <div key={j} className="w-1.5 h-1.5 bg-red-600 rounded-full animate-bounce" style={{ animationDelay: `${j*150}ms` }} />)}</div>
                   </div>
                 )}
                 <div ref={messagesEndRef} />
               </div>
            </div>

            {/* Input Area */}
            <div className="h-32 border-t border-slate-100 bg-white px-10 flex items-center justify-center no-print">
               <div className="w-full max-w-3xl flex items-center gap-4">
                  <button onClick={toggleVoiceInput} className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all ${isListening ? 'bg-red-600 text-white animate-pulse' : 'bg-slate-50 text-slate-400 hover:text-red-600'}`}>
                     {isListening ? <Mic size={24} /> : <MicOff size={24} />}
                  </button>
                  <form onSubmit={handleSendMessage} className="flex-1 relative">
                     <input disabled={sources.length === 0 && !isLoading} value={input} onChange={e => setInput(e.target.value)} placeholder={sources.length === 0 ? "Ingest data to begin..." : "Ask the AI Analyst..."} className="w-full bg-slate-50 border border-slate-200 rounded-full py-6 px-10 text-base focus:border-red-600 focus:ring-4 focus:ring-red-500/5 outline-none pr-32 transition-all" />
                     <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                        {isLoading ? (
                          <button type="button" onClick={stopGeneration} className="w-11 h-11 bg-slate-800 text-white rounded-full flex items-center justify-center hover:bg-black transition-all shadow-md"><Square size={18} /></button>
                        ) : (
                          <button type="submit" disabled={!input.trim()} className="w-11 h-11 bg-red-600 text-white rounded-full flex items-center justify-center hover:bg-red-700 transition-all shadow-lg active:scale-90 disabled:opacity-20"><Send size={18} /></button>
                        )}
                     </div>
                  </form>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload Modal */}
      <AnimatePresence>
        {isUploadModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/10 backdrop-blur-sm no-print">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-xl bg-white border border-slate-200 rounded-[3rem] p-16 relative shadow-2xl">
              <button onClick={() => setIsUploadModalOpen(false)} className="absolute top-10 right-10 text-slate-300 hover:text-red-600 transition-colors"><X size={28} /></button>
              <h3 className="text-3xl font-black text-slate-900 mb-10 tracking-tighter">Ingest <span className="text-red-600">Knowledge</span></h3>
              <div className={`p-20 border-2 border-dashed rounded-[2.5rem] text-center transition-all ${isUploading ? 'border-red-200 bg-red-50' : 'border-slate-100 hover:border-red-200 hover:bg-red-50/20 cursor-pointer'}`} onClick={() => !isUploading && fileInputRef.current?.click()}>
                 {isUploading ? <div className="space-y-4"><Activity size={48} className="text-red-600 animate-spin mx-auto" /><p className="text-lg font-bold">Neural Processing...</p></div> : <><Upload size={48} className="text-slate-200 mx-auto mb-6" /><p className="text-lg font-bold text-slate-900 mb-2">Select files for ingestion</p><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">PDF • XLSX • CSV • DOCX</p></>}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        body { font-family: 'Inter', sans-serif; background: #F8F9FA; }
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.05); border-radius: 10px; }
        
        @media print {
          .no-print { display: none !important; }
          .print-area { height: auto !important; width: 100% !important; overflow: visible !important; }
          .print-scroll { overflow: visible !important; height: auto !important; padding: 0 !important; }
          body, .bg-[#F8F9FA], .bg-white { background: white !important; }
          .shadow-sm, .shadow-xl, .shadow-2xl { box-shadow: none !important; }
          @page { margin: 2cm; }
        }
      `}</style>
    </div>
  );
}
