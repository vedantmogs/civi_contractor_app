import React, { useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, Legend 
} from 'recharts';
import { Contractor, ContractorStatus, Dispute, Job, ChatSession, JobCategory, JobStatus } from '../types';
import { StatusBadge } from './Shared.tsx';
import { 
  AlertTriangle, CheckCircle, Search, DollarSign, Users, 
  Briefcase, TrendingUp, ChevronRight, MessageSquare, Gavel, 
  LayoutDashboard, FileText, PieChart as PieChartIcon, Wallet, ArrowUpRight 
} from 'lucide-react';
import { INITIAL_DISPUTES } from '../services/mockDb';

interface AdminDashboardProps {
  contractors: Contractor[];
  jobs: Job[];
  chatSessions: ChatSession[];
  onVerify: (id: string) => void;
}

const COLORS = ['#1e3a8a', '#eab308', '#3860a1', '#fcd34d', '#719cd2'];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ contractors, jobs, chatSessions, onVerify }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'disputes' | 'financials' | 'analytics'>('overview');
  const [disputes, setDisputes] = useState<Dispute[]>(INITIAL_DISPUTES);
  const [selectedDisputeId, setSelectedDisputeId] = useState<string | null>(null);

  const pendingContractors = contractors.filter(c => c.status === ContractorStatus.KYC_PENDING || c.status === ContractorStatus.PROVISIONAL);
  const selectedDispute = disputes.find(d => d.id === selectedDisputeId);

  // --- Derived Metrics ---
  const totalRevenue = contractors.reduce((acc, c) => acc + c.wallet.commissionPaid, 0);
  const totalPendingPayouts = contractors.reduce((acc, c) => acc + c.wallet.balance, 0);
  const totalJobs = jobs.length;
  const activeJobsCount = jobs.filter(j => j.status === JobStatus.HIRED).length;

  // --- Chart Data ---
  const categoryData = Object.values(JobCategory).map(cat => ({
    name: cat,
    value: jobs.filter(j => j.category === cat).length
  })).filter(d => d.value > 0);

  const revenueData = [
    { name: 'Mon', revenue: 4000, jobs: 12 },
    { name: 'Tue', revenue: 3000, jobs: 8 },
    { name: 'Wed', revenue: 5000, jobs: 15 },
    { name: 'Thu', revenue: 2780, jobs: 10 },
    { name: 'Fri', revenue: 1890, jobs: 6 },
    { name: 'Sat', revenue: 6390, jobs: 20 },
    { name: 'Sun', revenue: 3490, jobs: 14 },
  ];

  const handleResolveDispute = (id: string) => {
    setDisputes(prev => prev.map(d => d.id === id ? { ...d, status: 'RESOLVED' } : d));
    setSelectedDisputeId(null);
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-4rem)] bg-gray-50">
      
      {/* Sidebar Navigation */}
      <aside className="w-full lg:w-64 bg-white border-r border-gray-200 shadow-sm flex-shrink-0 z-10">
        <div className="p-6">
          <h2 className="text-xl font-bold text-brand-900 flex items-center gap-2">
            <LayoutDashboard className="text-accent-500" />
            Admin Panel
          </h2>
          <p className="text-xs text-gray-500 mt-1">v2.1.0 • Stable</p>
        </div>
        <nav className="px-4 space-y-1">
          <button onClick={() => setActiveTab('overview')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'overview' ? 'bg-brand-50 text-brand-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <LayoutDashboard size={18} /> Overview
          </button>
          <button onClick={() => setActiveTab('disputes')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'disputes' ? 'bg-brand-50 text-brand-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <Gavel size={18} /> Resolution Center
            {disputes.some(d => d.status === 'OPEN') && <span className="ml-auto bg-red-100 text-red-600 text-[10px] px-2 py-0.5 rounded-full">!</span>}
          </button>
          <button onClick={() => setActiveTab('financials')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'financials' ? 'bg-brand-50 text-brand-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <Wallet size={18} /> Financials
          </button>
          <button onClick={() => setActiveTab('analytics')} className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-bold rounded-xl transition-all ${activeTab === 'analytics' ? 'bg-brand-50 text-brand-700' : 'text-gray-600 hover:bg-gray-50'}`}>
            <PieChartIcon size={18} /> Analytics
          </button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        
        {/* --- OVERVIEW TAB --- */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fade-in">
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-soft border border-gray-100">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-brand-50 rounded-xl text-brand-600"><Users size={20} /></div>
                    <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded">+12%</span>
                  </div>
                  <p className="text-gray-500 text-sm font-medium">Total Contractors</p>
                  <h3 className="text-2xl font-bold text-gray-900">{contractors.length}</h3>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-soft border border-gray-100">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-accent-50 rounded-xl text-accent-600"><Briefcase size={20} /></div>
                    <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded">+5%</span>
                  </div>
                  <p className="text-gray-500 text-sm font-medium">Active Jobs</p>
                  <h3 className="text-2xl font-bold text-gray-900">{activeJobsCount}</h3>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-soft border border-gray-100">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-green-50 rounded-xl text-green-600"><DollarSign size={20} /></div>
                    <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded">+18%</span>
                  </div>
                  <p className="text-gray-500 text-sm font-medium">Commission Revenue</p>
                  <h3 className="text-2xl font-bold text-gray-900">₹{totalRevenue.toLocaleString()}</h3>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-soft border border-gray-100">
                  <div className="flex justify-between items-start mb-4">
                    <div className="p-3 bg-red-50 rounded-xl text-red-600"><AlertTriangle size={20} /></div>
                  </div>
                  <p className="text-gray-500 text-sm font-medium">Pending Verifications</p>
                  <h3 className="text-2xl font-bold text-gray-900">{pendingContractors.length}</h3>
                </div>
             </div>

             <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-soft border border-gray-100 flex flex-col">
                    <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                        <h3 className="font-bold text-gray-900">Verification Queue</h3>
                        <span className="text-sm text-gray-500">Fast track verification</span>
                    </div>
                    <div className="flex-1 overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                             <tr>
                               <th className="px-6 py-3 font-semibold">Contractor</th>
                               <th className="px-6 py-3 font-semibold">Documents</th>
                               <th className="px-6 py-3 font-semibold text-right">Action</th>
                             </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                              {pendingContractors.map(c => (
                                  <tr key={c.id} className="hover:bg-gray-50 transition">
                                      <td className="px-6 py-4 font-bold text-gray-800">
                                          {c.name}
                                          <div className="text-xs text-gray-400 font-normal mt-0.5">ID: {c.id}</div>
                                      </td>
                                      <td className="px-6 py-4">
                                          <div className="flex gap-2">
                                              <span className={`px-2 py-1 rounded text-[10px] border font-bold ${c.documents.aadhaar ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>AADHAAR</span>
                                              <span className={`px-2 py-1 rounded text-[10px] border font-bold ${c.documents.pan ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>PAN</span>
                                          </div>
                                      </td>
                                      <td className="px-6 py-4 text-right">
                                          <button 
                                              onClick={() => onVerify(c.id)}
                                              className="bg-brand-900 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-brand-800 transition shadow-lg shadow-brand-900/10"
                                          >
                                              Approve
                                          </button>
                                      </td>
                                  </tr>
                              ))}
                              {pendingContractors.length === 0 && (
                                  <tr>
                                      <td colSpan={3} className="p-12 text-center text-gray-400">
                                         <CheckCircle className="w-10 h-10 mx-auto mb-2 text-green-400" />
                                         No pending verifications.
                                      </td>
                                  </tr>
                              )}
                          </tbody>
                        </table>
                    </div>
                </div>

                <div className="bg-gradient-to-br from-brand-900 to-brand-800 rounded-2xl shadow-lg text-white p-6 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-4 opacity-10">
                        <TrendingUp size={100} />
                    </div>
                    <h3 className="font-bold text-lg mb-1 relative z-10">Platform Growth</h3>
                    <p className="text-brand-200 text-sm mb-6 relative z-10">Weekly job posting trends</p>
                    <div className="h-40 w-full relative z-10">
                         <ResponsiveContainer width="100%" height="100%">
                             <LineChart data={revenueData}>
                                <Line type="monotone" dataKey="jobs" stroke="#fbbf24" strokeWidth={3} dot={false} />
                                <Tooltip 
                                  contentStyle={{backgroundColor: '#1e3a8a', border: 'none', borderRadius: '8px', color: '#fff'}} 
                                  itemStyle={{color: '#fbbf24'}}
                                />
                             </LineChart>
                         </ResponsiveContainer>
                    </div>
                    <div className="mt-4 flex items-center gap-2 text-xs font-bold text-brand-200 bg-white/10 w-fit px-3 py-1.5 rounded-lg">
                        <ArrowUpRight size={14} className="text-accent-400" /> +24% vs last week
                    </div>
                </div>
             </div>
          </div>
        )}

        {/* --- DISPUTES TAB --- */}
        {activeTab === 'disputes' && (
           <div className="grid lg:grid-cols-3 gap-6 h-[calc(100vh-8rem)]">
              <div className="bg-white rounded-2xl shadow-soft border border-gray-100 overflow-hidden flex flex-col">
                  <div className="p-4 border-b border-gray-100 bg-gray-50">
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 text-gray-400 w-4 h-4" />
                      <input type="text" placeholder="Search disputes..." className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
                    </div>
                  </div>
                  <div className="overflow-y-auto flex-1">
                      {disputes.map(dispute => (
                        <div 
                          key={dispute.id} 
                          onClick={() => setSelectedDisputeId(dispute.id)}
                          className={`p-4 border-b border-gray-100 cursor-pointer transition hover:bg-gray-50 ${selectedDisputeId === dispute.id ? 'bg-brand-50 border-l-4 border-l-brand-600' : ''}`}
                        >
                            <div className="flex justify-between items-start mb-1">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${dispute.status === 'OPEN' ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-500'}`}>
                                  {dispute.status}
                                </span>
                                <span className="text-[10px] text-gray-400">{new Date(dispute.timestamp).toLocaleDateString()}</span>
                            </div>
                            <h4 className="font-bold text-gray-900 text-sm truncate">{dispute.jobTitle}</h4>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">{dispute.reason}</p>
                        </div>
                      ))}
                  </div>
              </div>

              <div className="lg:col-span-2 bg-white rounded-2xl shadow-soft border border-gray-100 flex flex-col overflow-hidden relative">
                  {selectedDispute ? (
                    <>
                      <div className="p-6 border-b border-gray-100 flex justify-between items-start bg-gray-50/50">
                          <div>
                             <h2 className="text-xl font-bold text-gray-900 mb-1">{selectedDispute.jobTitle}</h2>
                             <div className="flex items-center gap-2 text-sm text-gray-500">
                                <span className="flex items-center gap-1"><AlertTriangle size={14} className="text-red-500"/> Dispute #{selectedDispute.id}</span>
                                <span>•</span>
                                <span>Raised by User {selectedDispute.raisedBy}</span>
                             </div>
                          </div>
                          {selectedDispute.status === 'OPEN' && (
                             <button 
                               onClick={() => handleResolveDispute(selectedDispute.id)}
                               className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-green-700 shadow-md flex items-center gap-2"
                             >
                                <CheckCircle size={16} /> Mark Resolved
                             </button>
                          )}
                      </div>
                      
                      <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
                         {/* Dispute Reason Context */}
                         <div className="bg-red-50 border border-red-100 p-4 rounded-xl mb-6">
                            <h4 className="text-sm font-bold text-red-800 mb-1 flex items-center gap-2">
                               <Gavel size={16} /> Formal Complaint
                            </h4>
                            <p className="text-sm text-red-700">{selectedDispute.reason}</p>
                         </div>

                         {/* Chat Logs Preview */}
                         <div className="space-y-4">
                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Communication Log</h4>
                            {/* Mocking Logs for Demo - In real app, filter chatSessions by jobId */}
                            <div className="flex flex-col gap-3">
                               <div className="self-start max-w-[80%] bg-white border border-gray-200 p-3 rounded-xl rounded-tl-none text-sm shadow-sm">
                                  <p className="text-gray-600">When will the materials arrive?</p>
                                  <span className="text-[10px] text-gray-400 mt-1 block">Customer • 10:30 AM</span>
                               </div>
                               <div className="self-end max-w-[80%] bg-blue-50 border border-blue-100 p-3 rounded-xl rounded-tr-none text-sm shadow-sm">
                                  <p className="text-gray-800">The truck is stuck in traffic. Will be there by 2 PM.</p>
                                  <span className="text-[10px] text-blue-400 mt-1 block text-right">Contractor • 10:45 AM</span>
                               </div>
                               <div className="self-start max-w-[80%] bg-white border border-gray-200 p-3 rounded-xl rounded-tl-none text-sm shadow-sm">
                                  <p className="text-gray-600">This is the 3rd delay. I want to cancel.</p>
                                  <span className="text-[10px] text-gray-400 mt-1 block">Customer • 1:00 PM</span>
                               </div>
                            </div>
                         </div>
                      </div>
                      
                      {selectedDispute.status === 'OPEN' && (
                        <div className="p-4 bg-white border-t border-gray-100 grid grid-cols-2 gap-4">
                           <button className="py-3 border border-gray-300 rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-50">
                             Refund Customer
                           </button>
                           <button className="py-3 bg-brand-900 text-white rounded-xl text-sm font-bold hover:bg-brand-800 shadow-lg shadow-brand-900/10">
                             Release Payment to Contractor
                           </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400">
                       <MessageSquare size={48} className="mb-4 text-gray-300" />
                       <p>Select a dispute to view details</p>
                    </div>
                  )}
              </div>
           </div>
        )}

        {/* --- FINANCIALS TAB --- */}
        {activeTab === 'financials' && (
           <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                 <div className="bg-brand-900 text-white p-6 rounded-2xl shadow-lg relative overflow-hidden">
                    <div className="absolute right-0 top-0 opacity-10 p-4"><Wallet size={80} /></div>
                    <p className="text-brand-200 text-sm font-medium">Total Pending Payouts</p>
                    <h3 className="text-3xl font-bold mt-1">₹{totalPendingPayouts.toLocaleString()}</h3>
                    <button className="mt-4 bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-4 py-2 rounded-lg transition">
                       Process Batch
                    </button>
                 </div>
                 <div className="bg-white p-6 rounded-2xl shadow-soft border border-gray-100">
                    <p className="text-gray-500 text-sm font-medium">Platform Revenue</p>
                    <h3 className="text-3xl font-bold text-brand-900 mt-1">₹{totalRevenue.toLocaleString()}</h3>
                    <p className="text-xs text-green-600 mt-2 font-bold">+12% this month</p>
                 </div>
              </div>

              <div className="bg-white rounded-2xl shadow-soft border border-gray-100 overflow-hidden">
                 <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="font-bold text-gray-900">Contractor Payout Requests</h3>
                    <button className="text-brand-600 text-sm font-bold hover:underline">Export CSV</button>
                 </div>
                 <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                       <thead className="bg-gray-50 text-gray-500 uppercase text-xs">
                          <tr>
                             <th className="px-6 py-4 font-semibold">Contractor</th>
                             <th className="px-6 py-4 font-semibold">Wallet Balance</th>
                             <th className="px-6 py-4 font-semibold">Bank Status</th>
                             <th className="px-6 py-4 font-semibold text-right">Action</th>
                          </tr>
                       </thead>
                       <tbody className="divide-y divide-gray-50">
                          {contractors.filter(c => c.wallet.balance > 0).map(c => (
                             <tr key={c.id} className="hover:bg-gray-50 transition">
                                <td className="px-6 py-4 font-bold text-gray-900">{c.name}</td>
                                <td className="px-6 py-4 font-bold text-green-600">₹{c.wallet.balance.toLocaleString()}</td>
                                <td className="px-6 py-4">
                                   <span className="bg-green-100 text-green-700 text-[10px] px-2 py-1 rounded font-bold uppercase">Verified</span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                   <button className="text-brand-600 hover:text-brand-800 font-bold text-xs border border-brand-200 px-3 py-1.5 rounded-lg hover:bg-brand-50 transition">
                                      Initiate Transfer
                                   </button>
                                </td>
                             </tr>
                          ))}
                          {contractors.filter(c => c.wallet.balance > 0).length === 0 && (
                             <tr>
                                <td colSpan={4} className="p-8 text-center text-gray-500">
                                   No pending payouts.
                                </td>
                             </tr>
                          )}
                       </tbody>
                    </table>
                 </div>
              </div>
           </div>
        )}

        {/* --- ANALYTICS TAB --- */}
        {activeTab === 'analytics' && (
           <div className="grid md:grid-cols-2 gap-8">
              <div className="bg-white p-6 rounded-2xl shadow-soft border border-gray-100 h-96 flex flex-col">
                 <h3 className="font-bold text-gray-900 mb-6">Job Categories Distribution</h3>
                 <div className="flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                       <PieChart>
                          <Pie
                             data={categoryData}
                             cx="50%"
                             cy="50%"
                             innerRadius={60}
                             outerRadius={80}
                             fill="#8884d8"
                             paddingAngle={5}
                             dataKey="value"
                          >
                             {categoryData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                             ))}
                          </Pie>
                          <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} />
                          <Legend verticalAlign="bottom" height={36} iconType="circle" />
                       </PieChart>
                    </ResponsiveContainer>
                 </div>
              </div>

              <div className="bg-white p-6 rounded-2xl shadow-soft border border-gray-100 h-96 flex flex-col">
                 <h3 className="font-bold text-gray-900 mb-6">Revenue Trend (Last 7 Days)</h3>
                 <div className="flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                       <BarChart data={revenueData}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="name" tick={{fontSize: 12, fill: '#94a3b8'}} axisLine={false} tickLine={false} dy={10} />
                          <YAxis tick={{fontSize: 12, fill: '#94a3b8'}} axisLine={false} tickLine={false} />
                          <Tooltip 
                             cursor={{fill: '#f8fafc'}}
                             contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}}
                          />
                          <Bar dataKey="revenue" fill="#1e3a8a" radius={[4, 4, 0, 0]} barSize={30} />
                       </BarChart>
                    </ResponsiveContainer>
                 </div>
              </div>
           </div>
        )}

      </main>
    </div>
  );
};
