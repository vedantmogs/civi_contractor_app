
export enum UserRole {
  CUSTOMER = 'CUSTOMER',
  CONTRACTOR = 'CONTRACTOR',
  ADMIN = 'ADMIN'
}

export enum ContractorStatus {
  PROVISIONAL = 'provisional',
  KYC_PENDING = 'kyc_pending',
  AUTO_VERIFIED = 'auto_verified',
  MANUAL_VERIFY = 'manual_verify',
  VERIFIED = 'verified', // Can send quotes
  SUSPENDED = 'suspended'
}

export enum JobStatus {
  OPEN = 'OPEN',
  QUOTED = 'QUOTED',
  HIRED = 'HIRED',
  COMPLETED = 'COMPLETED'
}

export enum JobCategory {
  CIVIL = 'Civil Work',
  PLUMBING = 'Plumbing',
  ELECTRICAL = 'Electrical',
  TILING = 'Tiling',
  WATERPROOFING = 'Waterproofing'
}

export interface User {
  id: string;
  name: string;
  role: UserRole;
  avatar?: string;
}

export interface Milestone {
  id: string;
  title: string;
  amount: number;
  status: 'PENDING' | 'REQUESTED' | 'PAID';
}

export interface WalletTransaction {
  id: string;
  amount: number;
  type: 'CREDIT' | 'DEBIT';
  category: 'JOB_PAYMENT' | 'COMMISSION_DEDUCTION' | 'TAX_DEDUCTION' | 'WITHDRAWAL' | 'REFUND';
  description: string;
  date: string;
  jobId?: string;
}

export interface Wallet {
  balance: number; // Net withdrawable
  totalEarned: number; // Gross
  commissionPaid: number;
  transactions: WalletTransaction[];
}

export interface Contractor extends User {
  skills: JobCategory[];
  status: ContractorStatus;
  rating: number;
  leadsBalance: number;
  isAvailable: boolean;
  documents: {
    aadhaar: boolean;
    pan: boolean;
    selfie: boolean;
  };
  pincode: string;
  wallet: Wallet;
}

export interface Quote {
  id: string;
  contractorId: string;
  contractorName: string;
  amount: number;
  durationDays: number;
  description: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  timestamp: string;
}

export interface Job {
  id: string;
  customerId: string;
  category: JobCategory;
  title: string;
  description: string;
  budgetMin: number;
  budgetMax: number;
  pincode: string;
  coordinates?: { lat: number, lng: number };
  status: JobStatus;
  postedAt: string;
  quotes: Quote[];
  milestones: Milestone[];
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  isRedacted: boolean;
  timestamp: string;
}

export interface ChatSession {
  id: string; // Same as jobId
  messages: ChatMessage[];
}

export interface Dispute {
  id: string;
  jobId: string;
  jobTitle: string;
  raisedBy: string; // userId
  reason: string;
  status: 'OPEN' | 'RESOLVED' | 'DISMISSED';
  timestamp: string;
}
