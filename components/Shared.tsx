
import React, { useState, useEffect, useRef } from 'react';
import { Send, AlertTriangle, ShieldCheck, Lock, LogOut, Sparkles, MapPin, X, Bot, Image as ImageIcon, Loader2, CreditCard, CheckCircle } from 'lucide-react';
import { ChatMessage } from '../types';
import { redactMessage } from '../services/mockDb';
import { askAIChatbot, searchWithMaps } from '../services/geminiService';

// --- Header ---
interface HeaderProps {
  currentUser: any;
  onLogout: () => void;
  title?: string;
}

export const Header: React.FC<HeaderProps> = ({ currentUser, onLogout, title = "Civi" }) => (
  <header className="bg-brand-900 text-white shadow-lg sticky top-0 z-50 border-b border-brand-800">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex justify-between items-center">
      <div className="flex items-center space-x-3">
        <div className="bg-accent-400 p-1.5 rounded-lg text-brand-900 shadow-glow">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white font-sans">{title}</h1>
      </div>
      
      <div className="flex items-center space-x-6">
        <div className="hidden sm:flex flex-col items-end">
          <span className="text-sm font-medium text-gray-100">{currentUser?.name}</span>
          <span className="text-[10px] uppercase tracking-wider font-bold text-accent-300 bg-brand-950 px-2 py-0.5 rounded-full border border-brand-700">
            {currentUser?.role}
          </span>
        </div>
        <button 
          onClick={onLogout}
          className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-full transition duration-200 border border-transparent hover:border-white/30"
          title="Logout"
        >
          <LogOut size={18} />
        </button>
      </div>
    </div>
  </header>
);

// --- Status Badge ---
export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const styles: Record<string, string> = {
    verified: 'bg-green-100 text-green-700 border-green-200',
    active: 'bg-green-100 text-green-700 border-green-200',
    hired: 'bg-brand-100 text-brand-700 border-brand-200',
    completed: 'bg-brand-900 text-white border-brand-700',
    pending: 'bg-accent-100 text-accent-700 border-accent-200',
    open: 'bg-blue-50 text-brand-600 border-brand-100',
    rejected: 'bg-red-50 text-red-600 border-red-100',
    suspended: 'bg-red-100 text-red-700 border-red-200',
    quoted: 'bg-purple-50 text-purple-700 border-purple-100',
  };

  const defaultStyle = 'bg-gray-100 text-gray-600 border-gray-200';
  const match = Object.keys(styles).find(k => status.toLowerCase().includes(k));
  const styleClass = match ? styles[match] : defaultStyle;

  return (
    <span className={`px-3 py-1 rounded-full text-[10px] font-bold border ${styleClass} uppercase tracking-wider shadow-sm`}>
      {status.replace(/_/g, ' ')}
    </span>
  );
};

// --- Payment Modal (Simulated Razorpay) ---
interface PaymentModalProps {
  isOpen: boolean;
  amount: number;
  title: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({ isOpen, amount, title, onClose, onSuccess }) => {
  const [processing, setProcessing] = useState(false);
  const [step, setStep] = useState<'details' | 'processing' | 'success'>('details');

  if (!isOpen) return null;

  const handlePay = () => {
    setProcessing(true);
    setStep('processing');
    
    // Simulate API latency
    setTimeout(() => {
      setStep('success');
      setTimeout(() => {
         onSuccess();
         setStep('details');
         setProcessing(false);
      }, 1500);
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden relative">
         
         {/* Top Brand Bar */}
         <div className="bg-[#0e2453] p-4 flex justify-between items-center text-white">
            <div className="flex items-center gap-2">
               <ShieldCheck size={18} className="text-accent-400" />
               <span className="font-bold tracking-wide">Razorpay Trusted</span>
            </div>
            <button onClick={onClose} disabled={processing} className="hover:bg-white/10 p-1 rounded transition disabled:opacity-50">
               <X size={18} />
            </button>
         </div>

         <div className="p-8 text-center">
            {step === 'details' && (
              <>
                 <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CreditCard size={32} />
                 </div>
                 <h3 className="text-2xl font-bold text-gray-900 mb-1">₹{amount.toLocaleString()}</h3>
                 <p className="text-gray-500 text-sm mb-6">{title}</p>
                 
                 <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 text-left text-sm mb-6 space-y-2">
                    <div className="flex justify-between">
                       <span className="text-gray-500">To</span>
                       <span className="font-bold text-gray-800">Civi Escrow Account</span>
                    </div>
                    <div className="flex justify-between">
                       <span className="text-gray-500">Ref ID</span>
                       <span className="font-mono text-gray-600">TXN-{Date.now().toString().slice(-6)}</span>
                    </div>
                 </div>

                 <button 
                   onClick={handlePay}
                   className="w-full bg-brand-900 text-white py-3.5 rounded-xl font-bold hover:bg-brand-800 transition shadow-lg shadow-brand-900/20 flex items-center justify-center gap-2"
                 >
                    <Lock size={16} /> Pay Securely
                 </button>
                 <p className="text-[10px] text-gray-400 mt-4 flex items-center justify-center gap-1">
                    <ShieldCheck size={10} /> 128-bit SSL Encrypted Payment
                 </p>
              </>
            )}

            {step === 'processing' && (
               <div className="py-8">
                  <Loader2 size={48} className="animate-spin text-brand-600 mx-auto mb-4" />
                  <h3 className="font-bold text-gray-900">Processing Payment...</h3>
                  <p className="text-sm text-gray-500 mt-2">Please do not close this window</p>
               </div>
            )}

            {step === 'success' && (
               <div className="py-8 animate-fade-in-up">
                  <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                     <CheckCircle size={32} />
                  </div>
                  <h3 className="font-bold text-gray-900 text-xl">Payment Successful!</h3>
                  <p className="text-sm text-gray-500 mt-2">Receipt sent to your email.</p>
               </div>
            )}
         </div>
      </div>
    </div>
  );
};

// --- Chat Component ---
interface ChatProps {
  jobId: string;
  currentUser: any;
  messages: ChatMessage[];
  onSendMessage: (jobId: string, text: string) => void;
}

export const ChatSystem: React.FC<ChatProps> = ({ jobId, currentUser, messages, onSendMessage }) => {
  const [inputText, setInputText] = useState('');
  const [warning, setWarning] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (!inputText.trim()) return;

    const { flagged } = redactMessage(inputText);
    
    if (flagged) {
      setWarning("Sharing contact details is prohibited. Your message was blocked.");
      setTimeout(() => setWarning(null), 4000);
      return; 
    }

    onSendMessage(jobId, inputText);
    setInputText('');
  };

  return (
    <div className="flex flex-col h-[600px] border border-gray-200 rounded-2xl bg-white shadow-soft overflow-hidden">
      {/* Chat Header */}
      <div className="p-4 border-b border-gray-100 bg-gray-50/50 backdrop-blur-sm flex justify-between items-center">
        <div className="flex items-center gap-2">
           <div className="bg-brand-100 p-1.5 rounded-full text-brand-600">
             <Lock size={14} />
           </div>
           <div>
             <h3 className="font-semibold text-gray-800 text-sm">Secure Messenger</h3>
             <p className="text-[10px] text-gray-500">End-to-end monitored for safety</p>
           </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 space-y-3">
             <div className="bg-white p-4 rounded-full shadow-sm">
               <ShieldCheck size={32} className="text-brand-200" />
             </div>
             <div>
              <p className="font-medium text-gray-500">Start the conversation</p>
              <p className="text-xs max-w-xs mx-auto mt-1">
                Share project details safely. Do not share phone numbers or addresses until hired.
              </p>
             </div>
          </div>
        )}
        
        {messages.map((msg) => {
          const isMe = msg.senderId === currentUser.id;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl p-3.5 shadow-sm text-sm leading-relaxed relative group ${
                isMe 
                  ? 'bg-brand-900 text-white rounded-br-none' 
                  : 'bg-white border border-gray-100 text-gray-700 rounded-bl-none'
              } ${msg.isRedacted ? 'bg-red-50 border-red-200 text-red-800' : ''}`}>
                <p>{msg.text}</p>
                {msg.isRedacted && (
                  <div className="flex items-center gap-1 mt-2 text-[10px] uppercase font-bold text-red-600 bg-white/50 px-2 py-1 rounded inline-block">
                    <AlertTriangle size={10} />
                    <span>Redacted</span>
                  </div>
                )}
                <span className={`text-[9px] absolute bottom-1 ${isMe ? 'left-[-40px] text-gray-400' : 'right-[-40px] text-gray-400'} opacity-0 group-hover:opacity-100 transition-opacity`}>
                  {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Warning Toast */}
      {warning && (
        <div className="mx-4 mb-2 bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs flex items-center shadow-lg animate-fade-in-up">
          <AlertTriangle className="w-4 h-4 mr-2 flex-shrink-0 text-red-500" />
          <p className="font-medium">{warning}</p>
        </div>
      )}

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-100">
        <div className="flex gap-2 items-end">
          <div className="flex-1 relative">
             <textarea
              className="w-full border border-gray-200 bg-gray-50 rounded-2xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-sm resize-none transition-all"
              placeholder="Type a message..."
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
          </div>
          <button
            onClick={handleSend}
            disabled={!inputText.trim()}
            className="bg-brand-900 hover:bg-brand-800 disabled:opacity-50 disabled:hover:bg-brand-900 text-white p-3 rounded-full transition shadow-md hover:shadow-lg flex-shrink-0"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-[10px] text-gray-400 mt-2 text-center font-medium">
          <span className="text-accent-500">AI Safety Active:</span> Personal contact details are automatically blocked.
        </p>
      </div>
    </div>
  );
};

// --- AI Assistant ---
interface AIMessage {
  role: 'user' | 'model';
  text: string;
  groundingChunks?: any[];
}

export const AIAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AIMessage[]>([
    { role: 'model', text: 'Hi! I am Civi AI. Ask me anything about home construction, or ask me to find nearby hardware stores!' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async (isMapQuery: boolean = false) => {
    if (!input.trim()) return;
    
    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setIsLoading(true);

    let result;
    if (isMapQuery) {
       // Mock geolocation for demo, or request it
       result = await searchWithMaps(userMsg, { lat: 19.0760, lng: 72.8777 }); // Mumbai coordinates
    } else {
       const text = await askAIChatbot(userMsg);
       result = { text, groundingChunks: [] };
    }

    if (result) {
       setMessages(prev => [...prev, { role: 'model', text: result.text, groundingChunks: result.groundingChunks }]);
    }
    setIsLoading(false);
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-gradient-to-r from-accent-400 to-accent-500 text-brand-900 p-4 rounded-full shadow-glow hover:scale-105 transition-transform z-50 group"
      >
        <Sparkles className="w-6 h-6 animate-pulse" />
        <span className="absolute right-full mr-4 bg-brand-900 text-white text-xs py-2 px-3 rounded-xl opacity-0 group-hover:opacity-100 transition whitespace-nowrap top-2">
          Ask Civi AI
        </span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-[380px] h-[550px] bg-white rounded-3xl shadow-2xl z-50 border border-gray-200 flex flex-col overflow-hidden animate-fade-in-up">
      {/* Header */}
      <div className="bg-brand-900 p-4 flex justify-between items-center text-white">
        <div className="flex items-center gap-2">
          <div className="bg-white/10 p-1.5 rounded-lg">
            <Sparkles size={18} className="text-accent-400" />
          </div>
          <div>
            <h3 className="font-bold text-sm">Civi Assistant</h3>
            <p className="text-[10px] text-brand-200">Powered by Gemini Pro</p>
          </div>
        </div>
        <button onClick={() => setIsOpen(false)} className="hover:bg-white/10 p-1 rounded-full transition">
          <X size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${m.role === 'user' ? 'bg-brand-600 text-white rounded-br-none' : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm'}`}>
              <p>{m.text}</p>
            </div>
            
            {/* Grounding Chips */}
            {m.groundingChunks && m.groundingChunks.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2 max-w-[90%]">
                {m.groundingChunks.map((chunk, idx) => {
                   if (chunk.web?.uri) {
                     return (
                       <a key={idx} href={chunk.web.uri} target="_blank" rel="noopener noreferrer" className="bg-white border border-gray-200 text-brand-600 text-[10px] font-bold px-2 py-1 rounded-lg hover:bg-gray-50 flex items-center gap-1 shadow-sm">
                         <div className="w-1 h-1 bg-green-500 rounded-full"></div> {chunk.web.title || 'Source'}
                       </a>
                     );
                   }
                   if (chunk.maps?.placeAnswerSources?.reviewSnippets) {
                     // Not rendering snippets for brevity, just link
                     return null;
                   }
                   return null;
                })}
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex items-start">
            <div className="bg-white border border-gray-200 p-3 rounded-2xl rounded-bl-none shadow-sm">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-100"></div>
                <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce delay-200"></div>
              </div>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      {/* Input */}
      <div className="p-3 bg-white border-t border-gray-100">
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
               if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
            }}
            placeholder="Ask anything..."
            className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-4 pr-12 py-3 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 resize-none outline-none"
            rows={1}
          />
          <button 
             onClick={() => handleSend(false)} 
             disabled={!input.trim() || isLoading}
             className="absolute right-2 top-2 bg-brand-900 text-white p-1.5 rounded-lg disabled:opacity-50 hover:bg-brand-800 transition"
          >
            <Send size={16} />
          </button>
        </div>
        <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
          <button 
            onClick={() => handleSend(true)}
            disabled={!input.trim() || isLoading}
            className="flex items-center gap-1 text-[10px] font-bold bg-accent-50 text-accent-700 px-3 py-1.5 rounded-lg border border-accent-200 hover:bg-accent-100 transition whitespace-nowrap"
          >
             <MapPin size={12} /> Find Places with Maps
          </button>
        </div>
      </div>
    </div>
  );
};
