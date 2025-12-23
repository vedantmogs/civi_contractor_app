
import React, { useState, useEffect } from 'react';
import { UserRole, User, Job, Contractor, ContractorStatus, JobStatus, Quote, ChatSession, ChatMessage, WalletTransaction } from './types';
import { INITIAL_USERS, INITIAL_CONTRACTORS, INITIAL_JOBS, redactMessage, calculateFinancials } from './services/mockDb';
import { Header, AIAssistant } from './components/Shared.tsx';
import { CustomerPortal } from './components/CustomerPortal.tsx';
import { ContractorPortal } from './components/ContractorPortal.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { checkContentSafety } from './services/geminiService';
import { ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';

const App: React.FC = () => {
  // --- Global State ---
  const [currentUser, setCurrentUser] = useState<User | Contractor | null>(null);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [contractors, setContractors] = useState<Contractor[]>(INITIAL_CONTRACTORS);
  const [jobs, setJobs] = useState<Job[]>(INITIAL_JOBS);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);

  // --- Actions ---

  const handleLogin = (role: UserRole) => {
    // Quick switch for demo purposes
    if (role === UserRole.CUSTOMER) setCurrentUser(users.find(u => u.role === UserRole.CUSTOMER) || null);
    if (role === UserRole.CONTRACTOR) setCurrentUser(contractors[0]);
    if (role === UserRole.ADMIN) setCurrentUser(users.find(u => u.role === UserRole.ADMIN) || null);
  };

  const handlePostJob = (jobData: Partial<Job>) => {
    if (!currentUser) return;
    const newJob: Job = {
      id: `j${Date.now()}`,
      customerId: currentUser.id,
      category: jobData.category!,
      title: jobData.title!,
      description: jobData.description!,
      budgetMin: jobData.budgetMin!,
      budgetMax: jobData.budgetMax!,
      pincode: jobData.pincode!,
      coordinates: jobData.coordinates,
      status: JobStatus.OPEN,
      postedAt: new Date().toISOString(),
      quotes: [],
      milestones: []
    };
    setJobs(prev => [newJob, ...prev]);
  };

  const handleQuoteSubmit = (jobId: string, quoteData: Partial<Quote>) => {
    if (!currentUser || currentUser.role !== UserRole.CONTRACTOR) return;
    
    setJobs(prev => prev.map(job => {
      if (job.id !== jobId) return job;
      const newQuote: Quote = {
        id: `q${Date.now()}`,
        contractorId: currentUser.id,
        contractorName: currentUser.name,
        amount: quoteData.amount!,
        durationDays: quoteData.durationDays!,
        description: quoteData.description!,
        status: 'PENDING',
        timestamp: new Date().toISOString()
      };
      return { ...job, quotes: [...job.quotes, newQuote] };
    }));
  };

  const handleHire = (jobId: string, quoteId: string) => {
    setJobs(prev => prev.map(job => {
      if (job.id !== jobId) return job;
      
      const winningQuote = job.quotes.find(q => q.id === quoteId);
      const quoteAmount = winningQuote ? winningQuote.amount : 0;
      
      // Split into standard milestones (25% - 50% - 25%)
      const milestones = [
          { id: `m${Date.now()}1`, title: 'Initial Advance (Start)', amount: Math.round(quoteAmount * 0.25), status: 'REQUESTED' as const },
          { id: `m${Date.now()}2`, title: 'Work In Progress (Mid)', amount: Math.round(quoteAmount * 0.50), status: 'PENDING' as const },
          { id: `m${Date.now()}3`, title: 'Final Completion', amount: Math.round(quoteAmount * 0.25), status: 'PENDING' as const }
      ];

      return {
        ...job,
        status: JobStatus.HIRED,
        quotes: job.quotes.map(q => q.id === quoteId ? { ...q, status: 'ACCEPTED' } : { ...q, status: 'REJECTED' }),
        milestones: milestones
      };
    }));
  };

  const handlePayMilestone = (jobId: string, milestoneId: string) => {
     // 1. Find the job and milestone
     const job = jobs.find(j => j.id === jobId);
     const milestone = job?.milestones.find(m => m.id === milestoneId);
     const acceptedQuote = job?.quotes.find(q => q.status === 'ACCEPTED');
     
     if (!job || !milestone || !acceptedQuote) return;

     // 2. Calculate Financials (Commission, GST, TDS)
     const fin = calculateFinancials(milestone.amount);
     
     // 3. Update Job State (Mark Paid)
     setJobs(prev => prev.map(j => {
         if (j.id !== jobId) return j;
         // Unlock next milestone if exists
         const currentIndex = j.milestones.findIndex(m => m.id === milestoneId);
         const nextMilestone = j.milestones[currentIndex + 1];

         return {
             ...j,
             milestones: j.milestones.map((m, idx) => {
                 if (m.id === milestoneId) return {...m, status: 'PAID'};
                 if (idx === currentIndex + 1) return {...m, status: 'REQUESTED'}; // Auto request next for demo flow
                 return m;
             })
         };
     }));

     // 4. Update Contractor Financials
     setContractors(prev => prev.map(c => {
         if (c.id !== acceptedQuote.contractorId) return c;

         // We record only the NET transaction to the ledger as requested
         const netTransaction: WalletTransaction = {
             id: `txn_${Date.now()}_net`,
             amount: fin.net,
             type: 'CREDIT',
             category: 'JOB_PAYMENT',
             description: `Net Payout: ${job.title} - ${milestone.title}`,
             date: new Date().toISOString(),
             jobId: job.id
         };

         // Internal ledger for audit (hidden from main UI but kept in state)
         const internalDeductions: WalletTransaction[] = [
             {
                 id: `txn_${Date.now()}_comm`,
                 amount: fin.commission.value,
                 type: 'DEBIT',
                 category: 'COMMISSION_DEDUCTION',
                 description: `Internal: Platform Commission`,
                 date: new Date().toISOString(),
                 jobId: job.id
             },
             {
                 id: `txn_${Date.now()}_tax`,
                 amount: fin.gst.value + fin.tds.value,
                 type: 'DEBIT',
                 category: 'TAX_DEDUCTION',
                 description: `Internal: Taxes Withheld (GST+TDS)`,
                 date: new Date().toISOString(),
                 jobId: job.id
             }
         ];

         return {
             ...c,
             wallet: {
                 ...c.wallet,
                 totalEarned: c.wallet.totalEarned + milestone.amount, // Gross remains accurate for stats
                 commissionPaid: c.wallet.commissionPaid + fin.commission.value,
                 balance: c.wallet.balance + fin.net, // Correctly update with Net amount
                 transactions: [...c.wallet.transactions, netTransaction, ...internalDeductions]
             }
         };
     }));
     
     // Refresh local user state
     if (currentUser && currentUser.role === UserRole.CONTRACTOR && currentUser.id === acceptedQuote.contractorId) {
         setTimeout(() => {
             setContractors(prev => {
                const updated = prev.find(c => c.id === currentUser.id);
                if (updated) setCurrentUser(updated);
                return prev;
             });
         }, 50);
     }
  };

  const handleSendMessage = async (jobId: string, text: string) => {
    if (!currentUser) return;
    
    const { sanitized, flagged } = redactMessage(text);
    let finalRedacted = flagged;

    if (!flagged && process.env.API_KEY) {
        const result = await checkContentSafety(text);
        if (!result.safe) {
            finalRedacted = true;
        }
    }

    const newMessage: ChatMessage = {
      id: `m${Date.now()}`,
      senderId: currentUser.id,
      text: finalRedacted ? "[REDACTED - SAFETY VIOLATION]" : sanitized,
      isRedacted: finalRedacted,
      timestamp: new Date().toISOString()
    };

    setChatSessions(prev => {
      const session = prev.find(s => s.id === jobId);
      if (session) {
        return prev.map(s => s.id === jobId ? { ...s, messages: [...s.messages, newMessage] } : s);
      } else {
        return [...prev, { id: jobId, messages: [newMessage] }];
      }
    });
  };

  const handleVerification = (contractorId: string) => {
    setContractors(prev => prev.map(c => c.id === contractorId ? { ...c, status: ContractorStatus.VERIFIED } : c));
  };

  const handleToggleAvailability = (contractorId: string) => {
      setContractors(prev => prev.map(c => c.id === contractorId ? { ...c, isAvailable: !c.isAvailable } : c));
      if (currentUser && currentUser.id === contractorId) {
          setCurrentUser(prev => prev ? ({...prev, isAvailable: !(prev as Contractor).isAvailable} as Contractor) : null);
      }
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-brand-500/20 blur-[100px]"></div>
          <div className="absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-brand-600/10 blur-[120px]"></div>
        </div>

        <div className="max-w-5xl w-full grid md:grid-cols-2 bg-white/5 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden border border-white/10 z-10">
          <div className="p-12 flex flex-col justify-between text-white relative">
            <div className="absolute inset-0 bg-brand-900/50"></div>
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 bg-accent-400/20 border border-accent-400/30 rounded-full px-4 py-1.5 text-accent-300 text-sm font-medium mb-8">
                <ShieldCheck size={16} /> 
                <span>Secure Payments & Verified Pros</span>
              </div>
              <h1 className="text-5xl font-bold mb-6 leading-tight">
                Build with <span className="text-accent-400">Confidence.</span>
              </h1>
              <p className="text-lg text-brand-100 max-w-md leading-relaxed">
                The premier marketplace for hiring verified civil contractors. 
                Escrow payments, AI-driven matching, and complete peace of mind.
              </p>
            </div>
            <div className="relative z-10 mt-12 space-y-4">
               <div className="flex items-center gap-4 text-sm text-brand-200">
                  <div className="flex -space-x-2">
                    {[1,2,3].map(i => (
                      <div key={i} className="w-8 h-8 rounded-full bg-brand-700 border-2 border-brand-800 flex items-center justify-center text-xs">
                        {i}
                      </div>
                    ))}
                  </div>
                  <p>Trusted by 10,000+ homeowners</p>
               </div>
            </div>
          </div>

          <div className="bg-white p-12 flex flex-col justify-center">
             <div className="mb-10">
               <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to Civi</h2>
               <p className="text-gray-500">Select your role to access the prototype</p>
             </div>
             <div className="space-y-4">
               <button onClick={() => handleLogin(UserRole.CUSTOMER)} className="group w-full p-4 rounded-xl border-2 border-gray-100 hover:border-brand-500 hover:bg-brand-50 transition-all duration-200 flex items-center justify-between">
                 <div className="flex items-center gap-4">
                   <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-600 flex items-center justify-center font-bold text-xl">C</div>
                   <div className="text-left">
                     <h3 className="font-bold text-gray-900">I am a Customer</h3>
                     <p className="text-xs text-gray-500">Post jobs & hire pros</p>
                   </div>
                 </div>
                 <ArrowRight className="text-brand-500 opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
               </button>
               <button onClick={() => handleLogin(UserRole.CONTRACTOR)} className="group w-full p-4 rounded-xl border-2 border-gray-100 hover:border-accent-500 hover:bg-accent-50 transition-all duration-200 flex items-center justify-between">
                 <div className="flex items-center gap-4">
                   <div className="w-12 h-12 rounded-full bg-accent-100 text-accent-700 flex items-center justify-center font-bold text-xl">P</div>
                   <div className="text-left">
                     <h3 className="font-bold text-gray-900">I am a Contractor</h3>
                     <p className="text-xs text-gray-500">Find leads & grow business</p>
                   </div>
                 </div>
                 <ArrowRight className="text-accent-600 opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-x-1" />
               </button>
               <div className="pt-6 border-t border-gray-100 mt-6">
                 <button onClick={() => handleLogin(UserRole.ADMIN)} className="w-full text-sm text-gray-400 hover:text-brand-600 font-medium transition">
                   Login as Administrator
                 </button>
               </div>
             </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 pb-20">
      <Header currentUser={currentUser} onLogout={() => setCurrentUser(null)} />
      <main className="max-w-7xl mx-auto pt-8 px-4 sm:px-6 lg:px-8">
        {currentUser.role === UserRole.CUSTOMER && (
          <CustomerPortal 
            user={currentUser} 
            jobs={jobs} 
            onPostJob={handlePostJob} 
            onHire={handleHire}
            onPayMilestone={handlePayMilestone}
            chatSessions={chatSessions}
            onSendMessage={handleSendMessage}
          />
        )}
        {currentUser.role === UserRole.CONTRACTOR && (
          <ContractorPortal 
            contractor={currentUser as Contractor} 
            availableJobs={jobs}
            onUpdateStatus={(id, status) => setContractors(prev => prev.map(c => c.id === id ? {...c, status} : c))}
            onToggleAvailability={handleToggleAvailability}
            onSubmitQuote={handleQuoteSubmit}
            chatSessions={chatSessions}
            onSendMessage={handleSendMessage}
          />
        )}
        {currentUser.role === UserRole.ADMIN && (
          <AdminDashboard 
            contractors={contractors} 
            jobs={jobs}
            chatSessions={chatSessions}
            onVerify={handleVerification} 
          />
        )}
      </main>
      <AIAssistant />
    </div>
  );
};

export default App;
