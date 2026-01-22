// Core data models for the scam internship reporting platform

export interface User {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  trustScore: number; // 0-1, hidden from users
  reportsCount: number;
  validationsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ScamCase {
  caseId: string;
  companyName: string;
  companyNameLower: string; // for search
  domains: string[];
  jobTitles: string[];
  keywords: string[]; // extracted common keywords
  confidenceScore: number; // 0-1
  reportCount: number;
  confirmedCount: number; // validations of type "same_offer"
  signals: ScamSignals;
  createdAt: string;
  lastSeenAt: string;
  updatedAt: string;
  searchCount: number; // For trending stats
}

export interface ScamSignals {
  paymentRequested: boolean;
  freeEmailUsed: boolean;
  urgencyLanguage: boolean;
  suspiciousDomain: boolean;
}

export interface Report {
  reportId: string;
  caseId: string;
  userId: string;
  companyName: string;
  senderEmail: string;
  senderDomain: string;
  jobTitle: string;
  emailHash: string; // SHA-256 of normalized email text
  emailText?: string; // stored but never exposed publicly
  paymentRequested: boolean;
  uploadedFiles: string[]; // gs:// URLs
  extractedSignals: ScamSignals;
  createdAt: string;
}

export interface Validation {
  validationId: string;
  caseId: string;
  userId: string;
  type: ValidationType;
  userTrustScore: number; // snapshot at time of validation
  createdAt: string;
}

export type ValidationType = "same_offer" | "similar_offer" | "not_matching";

// API Response types
export interface SearchResult {
  caseId: string;
  companyName: string;
  confidenceScore: number;
  reportCount: number;
  lastSeenAt: string;
  domains: string[];
  matchedOn: string[];
}

export interface CaseListItem {
  caseId: string;
  companyName: string;
  confidenceScore: number;
  reportCount: number;
  confirmedCount: number;
  domains: string[];
  jobTitles: string[];
  keywords: string[];
  lastSeenAt: string;
}

export interface CaseDetail extends ScamCase {
  recentReports: PublicReport[];
  primaryEmailBody?: string; // The most recent report's email body for display
}

export interface PublicReport {
  createdAt: string;
  jobTitle: string;
  paymentRequested: boolean;
  senderDomain: string;
  emailText?: string; // Redacted email body
}

export interface UserProfile {
  displayName: string;
  trustScore: number;
  reportsCount: number;
  validationsCount: number;
  joinedAt: string;
}

// API Request types
export interface CreateReportRequest {
  companyName: string;
  senderEmail: string;
  jobTitle: string;
  emailText?: string;
  paymentRequested: boolean;
}

export interface CreateValidationRequest {
  caseId: string;
  type: ValidationType;
}

// Sort options for cases
export type CaseSortOption = "recent" | "trending";

// Search types
export type SearchType = "company" | "email" | "domain" | "job" | "email_body";
