
import { Contractor, ContractorStatus, Job, JobCategory, JobStatus, User, UserRole, Dispute } from '../types';

export const INITIAL_USERS: User[] = [
  { id: 'c1', name: 'Rajesh Kumar', role: UserRole.CUSTOMER },
  { id: 'a1', name: 'Admin User', role: UserRole.ADMIN },
];

export const calculateFinancials = (amount: number) => {
  // 1. Determine Commission Rate
  let commRate = 0.10; // Default 10%
  if (amount > 200000) {
    commRate = 0.05; // 5% for > 2 Lakh
  } else if (amount > 20000) {
    commRate = 0.075; // 7.5% for > 20k
  }

  // 2. Calculate Components
  const commissionValue = Math.round(amount * commRate);
  
  // GST is 18% on the Service Fee (Commission), NOT on the total amount
  const gstValue = Math.round(commissionValue * 0.18);
  
  // TDS is 1% on the Gross Job Value (Section 194C for Individuals/HUF)
  const tdsValue = Math.round(amount * 0.01);

  // 3. Net Payout
  const totalDeductions = commissionValue + gstValue + tdsValue;
  const netPayout = amount - totalDeductions;

  return {
    commission: { rate: commRate * 100, value: commissionValue },
    gst: { value: gstValue },
    tds: { value: tdsValue },
    net: netPayout
  };
};

export const INITIAL_CONTRACTORS: Contractor[] = [
  {
    id: 'k1',
    name: 'Amit Constructions',
    role: UserRole.CONTRACTOR,
    skills: [JobCategory.CIVIL, JobCategory.TILING],
    status: ContractorStatus.VERIFIED,
    rating: 4.8,
    leadsBalance: 10,
    isAvailable: true,
    documents: { aadhaar: true, pan: true, selfie: true },
    pincode: '400001',
    wallet: {
      balance: 13980, // Example Net after deductions
      totalEarned: 15000,
      commissionPaid: 750,
      transactions: [
        { 
          id: 't1', 
          amount: 15000, 
          type: 'CREDIT', 
          category: 'JOB_PAYMENT',
          description: 'Payment: Bathroom Renovation (Advance)', 
          date: '2023-10-01' 
        },
        { 
          id: 't2', 
          amount: 750, 
          type: 'DEBIT', 
          category: 'COMMISSION_DEDUCTION',
          description: 'Platform Commission (5%)', 
          date: '2023-10-01' 
        },
        {
          id: 't3',
          amount: 135,
          type: 'DEBIT',
          category: 'TAX_DEDUCTION',
          description: 'GST on Commission (18%)',
          date: '2023-10-01'
        },
        {
          id: 't4',
          amount: 150,
          type: 'DEBIT',
          category: 'TAX_DEDUCTION',
          description: 'TDS (1% u/s 194C)',
          date: '2023-10-01'
        }
      ]
    }
  },
  {
    id: 'k2',
    name: 'Speedy Plumbers',
    role: UserRole.CONTRACTOR,
    skills: [JobCategory.PLUMBING],
    status: ContractorStatus.KYC_PENDING,
    rating: 0,
    leadsBalance: 0,
    isAvailable: false,
    documents: { aadhaar: false, pan: false, selfie: false },
    pincode: '400002',
    wallet: {
      balance: 0,
      totalEarned: 0,
      commissionPaid: 0,
      transactions: []
    }
  }
];

export const INITIAL_JOBS: Job[] = [
  {
    id: 'j1',
    customerId: 'c1',
    category: JobCategory.CIVIL,
    title: 'Bathroom Renovation',
    description: 'Need full tile replacement and waterproofing for 50sqft bathroom.',
    budgetMin: 15000,
    budgetMax: 25000,
    pincode: '400001',
    coordinates: { lat: 19.0760, lng: 72.8777 }, // Mumbai Central
    status: JobStatus.HIRED,
    postedAt: new Date(Date.now() - 86400000).toISOString(),
    quotes: [
       {
        id: 'q1',
        contractorId: 'k1',
        contractorName: 'Amit Constructions',
        amount: 22000,
        durationDays: 10,
        description: 'Includes premium Kajaria tiles and Dr. Fixit waterproofing.',
        status: 'ACCEPTED',
        timestamp: new Date().toISOString()
       }
    ],
    milestones: [
      { id: 'm1', title: 'Advance Payment', amount: 5000, status: 'PAID' },
      { id: 'm2', title: 'Material Delivery', amount: 10000, status: 'REQUESTED' },
      { id: 'm3', title: 'Final Handover', amount: 7000, status: 'PENDING' }
    ]
  },
  {
    id: 'j2',
    customerId: 'c1',
    category: JobCategory.ELECTRICAL,
    title: 'Whole House Wiring',
    description: 'Replacing old wiring for 2BHK apartment.',
    budgetMin: 30000,
    budgetMax: 45000,
    pincode: '400001',
    coordinates: { lat: 19.0820, lng: 72.8800 }, // Slightly offset
    status: JobStatus.OPEN,
    postedAt: new Date(Date.now() - 120000).toISOString(),
    quotes: [],
    milestones: []
  },
  {
    id: 'j3',
    customerId: 'c1',
    category: JobCategory.PLUMBING,
    title: 'Kitchen Pipe Leakage',
    description: 'Urgent repair needed for under-sink leakage.',
    budgetMin: 500,
    budgetMax: 1500,
    pincode: '400001',
    coordinates: { lat: 19.0700, lng: 72.8700 }, // Slightly offset
    status: JobStatus.OPEN,
    postedAt: new Date(Date.now() - 3600000).toISOString(),
    quotes: [],
    milestones: []
  },
  {
    id: 'j4',
    customerId: 'c1',
    category: JobCategory.CIVIL,
    title: 'Terrace Waterproofing',
    description: '1200 sqft terrace needs Dr. Fixit coating before monsoons.',
    budgetMin: 40000,
    budgetMax: 60000,
    pincode: '400001',
    coordinates: { lat: 19.0740, lng: 72.8750 },
    status: JobStatus.OPEN,
    postedAt: new Date(Date.now() - 50000).toISOString(),
    quotes: [],
    milestones: []
  }
];

export const INITIAL_DISPUTES: Dispute[] = [
  {
    id: 'd1',
    jobId: 'j1',
    jobTitle: 'Bathroom Renovation',
    raisedBy: 'c1',
    reason: 'Contractor is delaying work by 3 days without notice.',
    status: 'OPEN',
    timestamp: new Date().toISOString()
  }
];

export const PII_REGEX = /(\b\d{10}\b)|(\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b)|(\b(paytm|gpay|phonepe|upi)\b)/gi;

export const redactMessage = (text: string): { sanitized: string, flagged: boolean } => {
  let flagged = false;
  const sanitized = text.replace(PII_REGEX, (match) => {
    flagged = true;
    return '[REDACTED - SAFETY ALERT]';
  });
  return { sanitized, flagged };
};
