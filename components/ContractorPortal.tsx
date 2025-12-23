
import React, { useState, useRef, useEffect } from 'react';
import { Shield, FileText, Upload, Check, AlertCircle, Briefcase, IndianRupee, Clock, Wallet, ToggleLeft, ToggleRight, TrendingUp, History, Map, List, MapPin, Store, Navigation, X } from 'lucide-react';
import { Contractor, ContractorStatus, Job, User, ChatSession, Quote, JobStatus } from '../types';
import { StatusBadge, ChatSystem } from './Shared.tsx';
import { searchWithMaps } from '../services/geminiService';

interface ContractorPortalProps {
  contractor: Contractor;
  availableJobs: Job[];
  onUpdateStatus: (id: string, status: ContractorStatus) => void;
  onToggleAvailability: (id: string) => void;
  onSubmitQuote: (jobId: string, quote: Partial<Quote>) => void;
  chatSessions: ChatSession[];
  onSendMessage: (jobId: string, text: string) => void;
}

export const ContractorPortal: React.FC<ContractorPortalProps> = ({ contractor, availableJobs, onUpdateStatus, onToggleAvailability, onSubmitQuote, chatSessions, onSendMessage }) => {
  const [activeTab, setActiveTab] = useState<'leads' | 'active' | 'wallet'>('leads');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedLead, setSelectedLead] = useState<Job | null>(null);
  const [quoteForm, setQuoteForm] = useState({ amount: '', duration: '', notes: '' });
  
  // AI Scout State
  const [scoutResult, setScoutResult] = useState<{ text: string, places: any[] } | null>(null);
  const [isScouting, setIsScouting] = useState(false);

  // Refs for scrolling to job card
  const jobRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  useEffect(() => {
    if (viewMode === 'list' && selectedLead && jobRefs.current[selectedLead.id]) {
      setTimeout(() => {
        jobRefs.current[selectedLead.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, [viewMode, selectedLead]);

  const matchingJobs = availableJobs.filter(j => 
    contractor.skills.includes(j.category) && 
    j.status === JobStatus.OPEN
  );

  const activeProjects = availableJobs.filter(j => 
    j.quotes.some(q => q.contractorId === contractor.id && q.status === 'ACCEPTED')
  );

  const handleVerification = () => {
    setTimeout(() => {
        onUpdateStatus(contractor.id, ContractorStatus.VERIFIED);
    }, 1500);
  };

  const handleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    onSubmitQuote(selectedLead.id, {
        amount: Number(quoteForm.amount),
        durationDays: Number(quoteForm.duration),
        description: quoteForm.notes
    });
    setSelectedLead(null);
    setQuoteForm({ amount: '', duration: '', notes: '' });
  };

  const handleAIScout = async (job: Job) => {
    setIsScouting(true);
    setScoutResult(null);
    const query = `Find hardware and construction material stores near ${job.coordinates ? `${job.coordinates.lat},${job.coordinates.lng}` : job.pincode}`;
    const result = await searchWithMaps(query, job.coordinates);
    if (result) {
        setScoutResult({ text: result.text, places: result.groundingChunks || [] });
    }
    setIsScouting(false);
  };

  const getPinPosition = (lat: number, lng: number) => {
    const centerLat = 19.0760;
    const centerLng = 72.8777;
    const scale = 1000;
    const y = 50 - (lat - centerLat) * scale;
    const x = 50 + (lng - centerLng) * scale;
    return { top: `${Math.max(10, Math.min(90, y))}%`, left: `${Math.max(10, Math.min(90, x))}%` };
  };

  if (contractor.status !== ContractorStatus.VERIFIED) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="bg-white rounded-3xl shadow-soft p-12 text-center border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-brand-500 to-accent-400"></div>
          <div className="w-20 h-20 bg-brand-50 rounded-full flex items-center justify-center mx-auto mb-6 text-brand-600">
             <Shield className="w-10 h-10" />
          </div>
          <h2 className="text-3xl font-bold mb-4 text-brand-900">Complete Verification</h2>
          <p className="text-gray-600 mb-10 max-w-lg mx-auto leading-relaxed">
            To access premium leads and send quotations, Civi requires all contractors to be verified. This builds trust with high-value clients.
          </p>
          <button onClick={handleVerification} className="bg-brand-900 hover:bg-brand-800 text-white px-10 py-4 rounded-xl font-bold shadow-lg shadow-brand-900/20 transition transform hover:-translate-y-1">
            {contractor.status === 'kyc_pending' ? 'Start Instant Verification' : 'Processing...'}
          </button>
        </div>
      </div>
    );
  }

  // Filter transactions for display
  const displayTransactions = contractor.wallet.transactions
    .filter(t => !['COMMISSION_DEDUCTION', 'TAX_DEDUCTION'].includes(t.category))
    .slice()
    .reverse();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white p-6 rounded-2xl shadow-soft border border-gray-100 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-brand-100 to-brand-50 rounded-full mx-auto flex items-center justify-center text-brand-700 text-3xl font-bold mb-4 border-2 border-white shadow-sm">
              {contractor.name[0]}
            </div>
            <h3 className="font-bold text-lg text-gray-900">{contractor.name}</h3>
            <div className="mt-2 mb-6">
              <StatusBadge status={contractor.status} />
            </div>
            <button onClick={() => onToggleAvailability(contractor.id)} className={`flex items-center justify-center gap-2 w-full py-2 px-4 rounded-lg text-sm font-bold mb-4 transition ${contractor.isAvailable ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
              {contractor.isAvailable ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
              {contractor.isAvailable ? 'Available for Jobs' : 'Not Available'}
            </button>
            <div className="grid grid-cols-2 gap-2 text-sm border-t border-gray-100 pt-4">
               <div className="text-center p-2 rounded-lg bg-gray-50">
                 <span className="block text-xs text-gray-500 uppercase font-bold">Rating</span>
                 <span className="font-bold text-brand-700 text-lg">4.8</span>
               </div>
               <div className="text-center p-2 rounded-lg bg-gray-50">
                 <span className="block text-xs text-gray-500 uppercase font-bold">Credits</span>
                 <span className="font-bold text-brand-700 text-lg">{contractor.leadsBalance}</span>
               </div>
            </div>
        </div>
        <nav className="space-y-2">
          <button onClick={() => setActiveTab('leads')} className={`w-full text-left px-5 py-4 rounded-xl flex items-center gap-3 transition ${activeTab === 'leads' ? 'bg-brand-900 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50 font-medium'}`}><Briefcase size={18} /><span>New Leads</span>{matchingJobs.length > 0 && <span className="ml-auto bg-accent-400 text-brand-900 text-xs font-bold px-2 py-0.5 rounded-full">{matchingJobs.length}</span>}</button>
          <button onClick={() => setActiveTab('active')} className={`w-full text-left px-5 py-4 rounded-xl flex items-center gap-3 transition ${activeTab === 'active' ? 'bg-brand-900 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50 font-medium'}`}><Clock size={18} /><span>Active Projects</span>{activeProjects.length > 0 && <span className="ml-auto bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{activeProjects.length}</span>}</button>
          <button onClick={() => setActiveTab('wallet')} className={`w-full text-left px-5 py-4 rounded-xl flex items-center gap-3 transition ${activeTab === 'wallet' ? 'bg-brand-900 text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50 font-medium'}`}><Wallet size={18} /><span>My Wallet</span></button>
        </nav>
      </div>

      <div className="lg:col-span-3">
        {activeTab === 'leads' && (
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h2 className="text-2xl font-bold text-brand-900">Marketplace Leads</h2>
                      <span className="text-sm text-gray-500">Based on your skills: {contractor.skills.join(', ')}</span>
                    </div>
                    <div className="flex bg-white border border-gray-200 p-1.5 rounded-xl shadow-sm">
                      <button onClick={() => setViewMode('list')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition ${viewMode === 'list' ? 'bg-brand-100 text-brand-900' : 'text-gray-500 hover:bg-gray-50'}`}><List size={16} /> List View</button>
                      <button onClick={() => setViewMode('map')} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition ${viewMode === 'map' ? 'bg-brand-100 text-brand-900' : 'text-gray-500 hover:bg-gray-50'}`}><Map size={16} /> Map View</button>
                    </div>
                </div>
                {viewMode === 'map' ? (
                  <div className="bg-[#e2e8f0] rounded-3xl h-[600px] w-full relative overflow-hidden border border-gray-300 shadow-inner group">
                     <div className="absolute inset-0 opacity-50" style={{ backgroundImage: 'linear-gradient(#cbd5e1 2px, transparent 2px), linear-gradient(90deg, #cbd5e1 2px, transparent 2px)', backgroundSize: '40px 40px' }}></div>
                     {matchingJobs.map((job) => {
                       const pos = job.coordinates ? getPinPosition(job.coordinates.lat, job.coordinates.lng) : { top: '50%', left: '50%' };
                       return (
                         <div key={job.id} onClick={() => setSelectedLead(job)} className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer transition hover:scale-110 hover:z-20 z-10" style={{ top: pos.top, left: pos.left }}>
                           <div className="relative flex flex-col items-center"><div className="p-2 rounded-full shadow-lg border-2 border-white bg-brand-900 text-white"><MapPin size={24} fill="currentColor" /></div></div>
                         </div>
                       );
                     })}
                     {selectedLead && (
                       <div className="absolute bottom-6 left-6 right-6 md:left-auto md:right-6 md:w-96 bg-white p-6 rounded-2xl shadow-2xl border border-gray-100 animate-fade-in-up z-40">
                          <div className="flex justify-between items-start mb-3">
                             <div><h3 className="font-bold text-lg text-gray-900 line-clamp-1">{selectedLead.title}</h3></div>
                             <button onClick={() => setSelectedLead(null)} className="bg-gray-100 p-1 rounded-full hover:bg-gray-200 transition"><X size={14} className="text-gray-600"/></button>
                          </div>
                          <div className="flex flex-col gap-2"><div className="flex gap-2"><button onClick={() => setViewMode('list')} className="flex-1 bg-brand-900 text-white py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-brand-900/10 hover:bg-brand-800 transition">View Details & Quote</button></div></div>
                       </div>
                     )}
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {matchingJobs.map(job => (
                        <div key={job.id} ref={el => { jobRefs.current[job.id] = el; }} className="bg-white p-6 rounded-2xl shadow-card border border-transparent hover:border-brand-300 transition-all relative overflow-hidden group">
                            <div className="absolute top-0 left-0 w-1 h-full bg-brand-500"></div>
                            <div className="flex justify-between items-start mb-2"><div><h3 className="font-bold text-xl text-gray-900">{job.title}</h3><p className="text-sm text-gray-500 mt-1">{job.pincode} • Posted {new Date(job.postedAt).toLocaleDateString()}</p></div></div>
                            <p className="text-gray-600 my-4 text-sm leading-relaxed max-w-2xl">{job.description}</p>
                            {selectedLead?.id === job.id ? (
                                <div className="bg-brand-50/50 rounded-xl p-6 border border-brand-100 animate-fade-in">
                                    <h4 className="font-bold text-brand-900 mb-4 flex items-center gap-2"><FileText size={18} /> Submit Quotation</h4>
                                    <form onSubmit={handleQuoteSubmit}>
                                        <div className="grid grid-cols-2 gap-4 mb-4">
                                            <div><label className="text-xs font-bold text-gray-600 uppercase mb-1 block">Amount (₹)</label><input required type="number" className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white" placeholder="0.00" value={quoteForm.amount} onChange={e => setQuoteForm({...quoteForm, amount: e.target.value})} /></div>
                                            <div><label className="text-xs font-bold text-gray-600 uppercase mb-1 block">Duration (Days)</label><input required type="number" className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white" placeholder="e.g. 7" value={quoteForm.duration} onChange={e => setQuoteForm({...quoteForm, duration: e.target.value})} /></div>
                                        </div>
                                        <div className="mb-4"><label className="text-xs font-bold text-gray-600 uppercase mb-1 block">Proposal Notes</label><textarea required className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white" rows={2} value={quoteForm.notes} onChange={e => setQuoteForm({...quoteForm, notes: e.target.value})} /></div>
                                        <div className="flex justify-between items-center pt-2">
                                            <div className="text-xs text-brand-600 font-medium"><span className="text-accent-500 font-bold">5-10% Commission</span> applies on success.</div>
                                            <div className="flex gap-3"><button type="button" onClick={() => setSelectedLead(null)} className="text-sm px-4 py-2 text-gray-600 hover:text-gray-900 font-medium">Cancel</button><button type="submit" className="text-sm px-6 py-2 bg-brand-900 text-white rounded-lg font-bold hover:bg-brand-800 shadow-lg">Send Quote</button></div>
                                        </div>
                                    </form>
                                </div>
                            ) : (
                                <div className="flex gap-3"><button onClick={() => setSelectedLead(job)} className="flex-1 py-3 bg-white border-2 border-brand-100 text-brand-700 font-bold rounded-xl hover:bg-brand-50 hover:border-brand-200 transition shadow-sm">Review & Quote</button><button onClick={() => { setSelectedLead(job); handleAIScout(job); }} disabled={isScouting} className="px-4 bg-accent-50 border-2 border-accent-100 text-accent-700 font-bold rounded-xl hover:bg-accent-100 transition shadow-sm flex items-center justify-center" title="AI Scout Nearby Suppliers">{isScouting ? <div className="animate-spin w-5 h-5 border-2 border-accent-600 border-t-transparent rounded-full"></div> : <Store size={20} />}</button></div>
                            )}
                        </div>
                    ))}
                  </div>
                )}
            </div>
        )}

        {activeTab === 'active' && (
             <div className="space-y-6">
                <h2 className="text-2xl font-bold text-brand-900">Ongoing Projects</h2>
                {activeProjects.map(job => (
                    <div key={job.id} className="bg-white rounded-2xl shadow-card border border-gray-100 overflow-hidden">
                        <div className="p-6 border-b border-gray-100 bg-gray-50/50"><div className="flex justify-between items-center mb-1"><h3 className="font-bold text-lg text-brand-900">{job.title}</h3><StatusBadge status={job.status} /></div></div>
                        <div className="p-0"><ChatSystem jobId={job.id} currentUser={contractor} messages={chatSessions.find(s => s.id === job.id)?.messages || []} onSendMessage={onSendMessage} /></div>
                    </div>
                ))}
             </div>
        )}

        {activeTab === 'wallet' && (
          <div className="space-y-6">
             <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-brand-900 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
                   <div className="absolute right-0 top-0 opacity-10 transform translate-x-2 -translate-y-2"><Wallet size={100} /></div>
                   <p className="text-brand-200 text-sm font-medium mb-1">Total Gross Earnings</p>
                   <h3 className="text-3xl font-bold">₹{contractor.wallet.totalEarned.toLocaleString()}</h3>
                   <div className="mt-4 flex items-center gap-2 text-xs text-brand-200 bg-white/10 w-fit px-2 py-1 rounded"><TrendingUp size={12} /> Total Project Volume</div>
                </div>
                <div className="bg-white text-gray-900 p-6 rounded-2xl shadow-card border border-gray-100">
                   <p className="text-gray-500 text-sm font-medium mb-1">Net Withdrawable</p>
                   <h3 className="text-3xl font-bold text-green-600">₹{contractor.wallet.balance.toLocaleString()}</h3>
                   <button className="mt-4 text-xs font-bold text-white bg-green-600 border border-green-600 px-4 py-2 rounded-lg hover:bg-green-700 transition shadow-md">Request Payout</button>
                </div>
                <div className="bg-white text-gray-900 p-6 rounded-2xl shadow-card border border-gray-100">
                   <p className="text-gray-500 text-sm font-medium mb-1">Total Fees & Taxes</p>
                   <div className="flex justify-between items-baseline">
                      <h3 className="text-xl font-bold text-gray-700">₹{(contractor.wallet.totalEarned - contractor.wallet.balance).toLocaleString()}</h3>
                      <span className="text-xs font-bold text-gray-400">Deducted</span>
                   </div>
                   <div className="h-px bg-gray-100 my-2"></div>
                   <p className="text-[10px] text-gray-400">Incl. Commission, GST on service, and 1% TDS.</p>
                </div>
             </div>

             <div className="bg-white rounded-2xl shadow-soft border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex items-center gap-2"><History size={18} className="text-gray-400" /><h3 className="font-bold text-gray-900">Financial Ledger</h3></div>
                <div className="divide-y divide-gray-50 max-h-[400px] overflow-y-auto">
                  {displayTransactions.length > 0 ? (
                    displayTransactions.map(t => (
                      <div key={t.id} className="p-5 flex justify-between items-center hover:bg-gray-50 transition">
                         <div className="flex items-center gap-4">
                            <div className={`p-2 rounded-full flex-shrink-0 ${t.type === 'CREDIT' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                               {t.type === 'CREDIT' ? <TrendingUp size={16} /> : <Wallet size={16} />}
                            </div>
                            <div>
                               <p className="font-bold text-gray-900 text-sm">{t.description}</p>
                               <div className="flex gap-2 text-xs text-gray-500 mt-1">
                                  <span>{new Date(t.date).toLocaleDateString()}</span>
                                  <span className={`px-1.5 py-0.5 rounded uppercase text-[10px] font-bold tracking-wide bg-gray-100 text-gray-600`}>
                                    {t.category.replace(/_/g, ' ')}
                                  </span>
                               </div>
                            </div>
                         </div>
                         <span className={`font-bold text-sm ${t.type === 'CREDIT' ? 'text-green-600' : 'text-red-500'}`}>
                           {t.type === 'CREDIT' ? '+' : '-'} ₹{t.amount.toLocaleString()}
                         </span>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-gray-500 text-sm">No transactions yet.</div>
                  )}
                </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};
