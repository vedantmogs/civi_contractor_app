
import React, { useState } from 'react';
import { Plus, Clock, MapPin, CheckCircle, ArrowLeft, Briefcase, FileCheck, DollarSign, Lock, AlertCircle, Image as ImageIcon, Sparkles, Loader2, Navigation } from 'lucide-react';
import { Job, JobCategory, JobStatus, User, Quote, ChatSession, Milestone } from '../types';
import { StatusBadge, ChatSystem, PaymentModal } from './Shared.tsx';
import { analyzeJobPhoto } from '../services/geminiService';

interface CustomerPortalProps {
  user: User;
  jobs: Job[];
  onPostJob: (job: Partial<Job>) => void;
  onHire: (jobId: string, quoteId: string) => void;
  onPayMilestone: (jobId: string, milestoneId: string) => void;
  chatSessions: ChatSession[];
  onSendMessage: (jobId: string, text: string) => void;
}

export const CustomerPortal: React.FC<CustomerPortalProps> = ({ user, jobs, onPostJob, onHire, onPayMilestone, chatSessions, onSendMessage }) => {
  const [view, setView] = useState<'list' | 'create' | 'detail'>('list');
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [detailTab, setDetailTab] = useState<'overview' | 'milestones'>('overview');
  
  // Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [pendingMilestone, setPendingMilestone] = useState<Milestone | null>(null);

  // Job Form State
  const [formData, setFormData] = useState<{
    title: string;
    category: JobCategory;
    description: string;
    budgetMin: string;
    budgetMax: string;
    pincode: string;
    coordinates?: { lat: number; lng: number };
  }>({
    title: '',
    category: JobCategory.CIVIL,
    description: '',
    budgetMin: '',
    budgetMax: '',
    pincode: ''
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
     const file = e.target.files?.[0];
     if (!file) return;

     setIsAnalyzing(true);
     const reader = new FileReader();
     reader.readAsDataURL(file);
     reader.onload = async () => {
        const base64 = reader.result?.toString().split(',')[1];
        if (base64) {
           const analysis = await analyzeJobPhoto(base64);
           if (analysis && analysis.title) {
              setFormData(prev => ({
                 ...prev,
                 title: analysis.title,
                 description: analysis.description,
                 category: analysis.category || JobCategory.CIVIL,
                 budgetMin: analysis.estimatedBudgetMin?.toString() || prev.budgetMin,
                 budgetMax: analysis.estimatedBudgetMax?.toString() || prev.budgetMax
              }));
           }
        }
        setIsAnalyzing(false);
     };
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setFormData(prev => ({
          ...prev,
          coordinates: {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          },
          pincode: prev.pincode || '400001' 
        }));
        setIsLocating(false);
      },
      (error) => {
        console.error("Location access denied", error);
        setIsLocating(false);
      }
    );
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onPostJob({
      ...formData,
      budgetMin: Number(formData.budgetMin),
      budgetMax: Number(formData.budgetMax),
    });
    setView('list');
    setFormData({ title: '', category: JobCategory.CIVIL, description: '', budgetMin: '', budgetMax: '', pincode: '' });
  };

  const initiatePayment = (milestone: Milestone) => {
    setPendingMilestone(milestone);
    setPaymentModalOpen(true);
  };

  const confirmPayment = () => {
    if (selectedJob && pendingMilestone) {
      onPayMilestone(selectedJob.id, pendingMilestone.id);
      setPaymentModalOpen(false);
      setPendingMilestone(null);
    }
  };

  const activeJobs = jobs.filter(j => j.customerId === user.id);

  return (
    <div className="space-y-6">
      {view === 'list' && (
        <>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
            <div>
               <h2 className="text-3xl font-bold text-brand-900">My Projects</h2>
               <p className="text-gray-500 mt-1">Manage your ongoing construction requests</p>
            </div>
            <button 
              onClick={() => setView('create')}
              className="bg-accent-400 hover:bg-accent-300 text-brand-900 px-6 py-3 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-accent-400/20 transition transform hover:-translate-y-0.5"
            >
              <Plus size={20} strokeWidth={2.5} />
              Post New Job
            </button>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {activeJobs.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-gray-300">
                <div className="bg-gray-50 p-6 rounded-full mb-4">
                  <Briefcase className="w-12 h-12 text-gray-300" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">No active jobs</h3>
                <p className="text-gray-500 mb-6">Start by posting your first renovation or repair job.</p>
                <button 
                  onClick={() => setView('create')}
                  className="text-brand-600 font-bold hover:underline"
                >
                  Create a Request
                </button>
              </div>
            ) : (
              activeJobs.map(job => (
                <div 
                  key={job.id} 
                  className="group bg-white rounded-2xl shadow-card hover:shadow-xl transition duration-300 border border-transparent hover:border-brand-200 cursor-pointer overflow-hidden flex flex-col h-full" 
                  onClick={() => { setSelectedJob(job); setView('detail'); setDetailTab(job.status === JobStatus.HIRED ? 'milestones' : 'overview'); }}
                >
                  <div className="p-6 flex-1">
                    <div className="flex justify-between items-start mb-4">
                      <div className="bg-brand-50 text-brand-700 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider">
                        {job.category}
                      </div>
                      <StatusBadge status={job.status} />
                    </div>
                    <h3 className="font-bold text-xl text-gray-900 mb-2 group-hover:text-brand-600 transition-colors">{job.title}</h3>
                    <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed">{job.description}</p>
                  </div>
                  
                  <div className="px-6 py-4 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2 text-gray-600">
                       <MapPin size={14} className="text-brand-400" /> 
                       {job.pincode}
                    </div>
                    <div className="flex items-center gap-2 font-medium text-brand-900">
                       <div className="flex -space-x-2">
                         {job.quotes.length > 0 ? (
                           job.quotes.slice(0,3).map((_,i) => (
                             <div key={i} className="w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center text-[8px] shadow-sm">
                               👷
                             </div>
                           ))
                         ) : (
                           <span className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] text-gray-400">0</span>
                         )}
                       </div>
                       <span>{job.quotes.length} Quote{job.quotes.length !== 1 && 's'}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {view === 'create' && (
        <div className="max-w-3xl mx-auto">
          <button onClick={() => setView('list')} className="flex items-center gap-2 text-gray-500 hover:text-brand-600 mb-6 font-medium transition">
             <ArrowLeft size={18} /> Back to dashboard
          </button>
          
          <div className="bg-white p-8 md:p-10 rounded-3xl shadow-soft border border-gray-100">
            <div className="mb-8 border-b border-gray-100 pb-6 flex justify-between items-start">
               <div>
                 <h2 className="text-2xl font-bold text-gray-900">Post a New Requirement</h2>
                 <p className="text-gray-500 mt-1">Contractors will review and send you competitive quotes.</p>
               </div>
               <div className="relative">
                  <input type="file" id="ai-upload" className="hidden" accept="image/*" onChange={handleImageUpload} disabled={isAnalyzing} />
                  <label htmlFor="ai-upload" className="cursor-pointer bg-gradient-to-r from-brand-600 to-brand-700 text-white pl-4 pr-6 py-2.5 rounded-xl font-bold text-sm hover:shadow-lg transition flex items-center gap-2">
                     {isAnalyzing ? <Loader2 size={18} className="animate-spin"/> : <Sparkles size={18} className="text-accent-400" />}
                     {isAnalyzing ? 'Analyzing...' : 'AI Auto-Fill with Photo'}
                  </label>
               </div>
            </div>
            
            <form onSubmit={handleCreateSubmit} className="space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Project Title</label>
                  <input required type="text" className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-transparent transition bg-gray-50 focus:bg-white" placeholder="e.g. Master Bedroom Renovation" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Category</label>
                    <select className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-transparent transition bg-gray-50 focus:bg-white" value={formData.category} onChange={e => setFormData({...formData, category: e.target.value as JobCategory})}>
                      {Object.values(JobCategory).map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Location & Pincode</label>
                    <div className="flex gap-2">
                      <input required type="text" className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-transparent transition bg-gray-50 focus:bg-white" maxLength={6} placeholder="400001" value={formData.pincode} onChange={e => setFormData({...formData, pincode: e.target.value})} />
                      <button 
                        type="button" 
                        onClick={handleDetectLocation}
                        disabled={isLocating}
                        className="bg-gray-100 hover:bg-gray-200 text-gray-700 p-3 rounded-xl transition flex items-center justify-center min-w-[3rem]"
                        title="Use Current Location"
                      >
                         {isLocating ? <Loader2 size={18} className="animate-spin" /> : <Navigation size={18} />}
                      </button>
                    </div>
                    {formData.coordinates && (
                       <p className="text-[10px] text-green-600 font-medium mt-1 flex items-center gap-1">
                         <CheckCircle size={10} /> Location coordinates captured
                       </p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
                  <textarea required className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-transparent transition bg-gray-50 focus:bg-white" rows={4} placeholder="Describe the scope of work, materials needed, and timeline..." value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Min Budget (₹)</label>
                    <input required type="number" className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-transparent transition bg-gray-50 focus:bg-white" value={formData.budgetMin} onChange={e => setFormData({...formData, budgetMin: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">Max Budget (₹)</label>
                    <input required type="number" className="w-full border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-brand-500 focus:border-transparent transition bg-gray-50 focus:bg-white" value={formData.budgetMax} onChange={e => setFormData({...formData, budgetMax: e.target.value})} />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-4 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setView('list')} className="px-6 py-3 text-gray-600 hover:bg-gray-100 rounded-xl font-medium transition">Cancel</button>
                <button type="submit" className="bg-brand-900 text-white px-8 py-3 rounded-xl font-bold hover:bg-brand-800 shadow-lg shadow-brand-900/20 transition transform hover:-translate-y-0.5">Post Job Request</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {view === 'detail' && selectedJob && (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl shadow-soft border border-gray-100 overflow-hidden">
               {/* Detail Header */}
               <div className="p-8 pb-4">
                  <button onClick={() => setView('list')} className="text-sm text-brand-600 hover:text-brand-800 font-bold mb-6 flex items-center gap-1">
                    <ArrowLeft size={16} /> Back to jobs
                  </button>
                  <div className="flex justify-between items-start gap-4 mb-6">
                    <div>
                      <h1 className="text-3xl font-bold text-brand-900 mb-2">{selectedJob.title}</h1>
                      <div className="flex flex-wrap gap-3">
                        <span className="bg-brand-50 text-brand-700 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider">{selectedJob.category}</span>
                        <StatusBadge status={selectedJob.status} />
                      </div>
                    </div>
                    <div className="text-right">
                       <p className="text-xs text-gray-500 uppercase font-bold mb-1">Estimated Budget</p>
                       <p className="text-xl font-bold text-gray-900">₹{Number(selectedJob.budgetMin).toLocaleString()} - ₹{Number(selectedJob.budgetMax).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex space-x-1 bg-gray-50 p-1 rounded-xl">
                    <button
                      onClick={() => setDetailTab('overview')}
                      className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${detailTab === 'overview' ? 'bg-white text-brand-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                      Overview & Quotes
                    </button>
                    {selectedJob.status === JobStatus.HIRED && (
                      <button
                        onClick={() => setDetailTab('milestones')}
                        className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${detailTab === 'milestones' ? 'bg-white text-brand-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                      >
                        Milestones & Payments
                      </button>
                    )}
                  </div>
               </div>

               {/* Tab Content */}
               <div className="p-8 pt-0">
                  {detailTab === 'overview' && (
                    <>
                      <div className="prose text-gray-600 max-w-none mb-8">
                         <h4 className="text-sm font-bold text-gray-900 uppercase mb-2">Description</h4>
                         <p className="leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-100">{selectedJob.description}</p>
                      </div>

                      <h3 className="text-xl font-bold text-gray-900 px-1 mb-4">Received Quotations</h3>
                      {selectedJob.quotes.length === 0 ? (
                        <div className="bg-white p-8 rounded-2xl border border-dashed border-gray-300 text-center">
                           <p className="text-gray-500">We are currently matching you with verified contractors.<br/>Quotes will appear here shortly.</p>
                        </div>
                      ) : (
                        <div className="grid gap-4">
                          {selectedJob.quotes.map(quote => (
                            <div key={quote.id} className={`bg-white border rounded-2xl p-6 shadow-sm transition relative overflow-hidden ${quote.status === 'ACCEPTED' ? 'border-green-200 bg-green-50/30' : 'border-gray-100'}`}>
                              {quote.status === 'ACCEPTED' && <div className="absolute top-0 right-0 bg-green-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase">Hired</div>}
                              
                              <div className="flex justify-between items-start mb-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold">
                                    {quote.contractorName[0]}
                                  </div>
                                  <div>
                                    <p className="font-bold text-gray-900">{quote.contractorName}</p>
                                    <div className="flex items-center gap-1 text-xs text-green-600 font-medium">
                                      <CheckCircle size={12} /> Verified Pro
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="font-bold text-2xl text-brand-900">₹{quote.amount.toLocaleString()}</p>
                                  <p className="text-xs text-gray-500 font-medium">{quote.durationDays} Days Duration</p>
                                </div>
                              </div>
                              
                              <div className="bg-white p-4 rounded-xl text-sm text-gray-700 mb-6 italic border border-gray-100 shadow-sm">
                                "{quote.description}"
                              </div>
                              
                              {selectedJob.status === JobStatus.OPEN && (
                                <div className="flex justify-end items-center gap-3">
                                   <button className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-800 transition">Decline</button>
                                   <button 
                                     onClick={() => onHire(selectedJob.id, quote.id)}
                                     className="bg-brand-900 text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-brand-800 flex items-center gap-2 shadow-lg shadow-brand-900/10"
                                   >
                                     <CheckCircle size={16} /> Hire & Pay
                                   </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {detailTab === 'milestones' && (
                    <div className="space-y-6">
                       <div className="bg-accent-50 border border-accent-100 p-4 rounded-xl flex items-start gap-3">
                          <AlertCircle className="text-accent-600 w-5 h-5 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-bold text-accent-800">Secure Payment Protection</p>
                            <p className="text-xs text-accent-700 mt-1">Funds are held in escrow. Only release payment when you are satisfied with the completed milestone.</p>
                          </div>
                       </div>

                       <div className="space-y-4">
                          {selectedJob.milestones.length === 0 ? (
                            <p className="text-center text-gray-500 py-8">No milestones defined yet. The contractor will propose milestones.</p>
                          ) : (
                            selectedJob.milestones.map((ms, index) => (
                              <div key={ms.id} className="bg-white border border-gray-200 rounded-xl p-5 flex items-center justify-between shadow-sm">
                                 <div className="flex items-center gap-4">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${ms.status === 'PAID' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                      {index + 1}
                                    </div>
                                    <div>
                                      <p className="font-bold text-gray-900">{ms.title}</p>
                                      <p className="text-sm text-gray-500">₹{ms.amount.toLocaleString()}</p>
                                    </div>
                                 </div>
                                 
                                 {ms.status === 'PAID' && (
                                   <span className="flex items-center gap-1 text-green-600 font-bold text-sm bg-green-50 px-3 py-1.5 rounded-lg border border-green-100">
                                     <CheckCircle size={14} /> Paid
                                   </span>
                                 )}
                                 
                                 {ms.status === 'REQUESTED' && (
                                    <button 
                                      onClick={() => initiatePayment(ms)}
                                      className="bg-brand-900 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-brand-800 flex items-center gap-2 shadow-lg shadow-brand-900/10 animate-pulse"
                                    >
                                      <DollarSign size={14} /> Release Payment
                                    </button>
                                 )}

                                 {ms.status === 'PENDING' && (
                                   <span className="flex items-center gap-1 text-gray-400 font-bold text-sm bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100">
                                     <Lock size={14} /> Locked
                                   </span>
                                 )}
                              </div>
                            ))
                          )}
                       </div>
                    </div>
                  )}
               </div>
            </div>
          </div>

          <div className="lg:col-span-1">
             <div className="sticky top-24">
                <ChatSystem 
                  jobId={selectedJob.id} 
                  currentUser={user} 
                  messages={chatSessions.find(s => s.id === selectedJob.id)?.messages || []}
                  onSendMessage={onSendMessage}
                />
             </div>
          </div>
        </div>
      )}
      
      {/* Payment Gateway Modal */}
      {selectedJob && pendingMilestone && (
        <PaymentModal 
           isOpen={paymentModalOpen}
           amount={pendingMilestone.amount}
           title={`Payment for ${selectedJob.title} - ${pendingMilestone.title}`}
           onClose={() => setPaymentModalOpen(false)}
           onSuccess={confirmPayment}
        />
      )}
    </div>
  );
};
