import type { ScamSignals } from "./types";

// Free email domains that are suspicious for business use
const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "aol.com",
  "mail.com",
  "protonmail.com",
  "icloud.com",
  "yandex.com",
  "zoho.com",
  "gmx.com",
  "live.com",
]);

// Payment-related keywords
const PAYMENT_KEYWORDS = [
  "pay",
  "payment",
  "fee",
  "deposit",
  "transfer",
  "₹",
  "$",
  "€",
  "£",
  "registration fee",
  "security deposit",
  "processing fee",
  "advance",
  "bank account",
  "upi",
  "gpay",
  "paytm",
  "phonepe",
  "wire transfer",
  "western union",
  "bitcoin",
  "crypto",
];

// Urgency language patterns
const URGENCY_PATTERNS = [
  "immediately",
  "urgent",
  "asap",
  "within 24 hours",
  "within 48 hours",
  "today only",
  "limited time",
  "act now",
  "don't miss",
  "last chance",
  "expires",
  "deadline",
  "time sensitive",
  "hurry",
  "quick response",
];

// Suspicious domain patterns
const SUSPICIOUS_DOMAIN_PATTERNS = [
  /career[s]?-/i,
  /-career[s]?/i,
  /hr-/i,
  /-hr\./i,
  /recruit/i,
  /-jobs?\./i,
  /jobs?-/i,
  /hiring-/i,
  /-hiring/i,
  /intern-/i,
  /-intern/i,
];

/**
 * Extract email domain from email address
 */
export function extractDomain(email: string): string {
  const match = email.match(/@([^\s>]+)/);
  return match ? match[1].toLowerCase() : "";
}

/**
 * Extract all domains from text (email body)
 */
export function extractDomainsFromText(text: string): string[] {
  const domainRegex = /@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
  const urlDomainRegex = /https?:\/\/([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

  const domains = new Set<string>();

  let match;
  while ((match = domainRegex.exec(text)) !== null) {
    domains.add(match[1].toLowerCase());
  }
  while ((match = urlDomainRegex.exec(text)) !== null) {
    domains.add(match[1].toLowerCase());
  }

  return Array.from(domains);
}

/**
 * Check if domain is a free email provider
 */
export function isFreeEmailDomain(domain: string): boolean {
  return FREE_EMAIL_DOMAINS.has(domain.toLowerCase());
}

/**
 * Check if text contains payment keywords
 */
export function containsPaymentKeywords(text: string): boolean {
  const lowerText = text.toLowerCase();
  return PAYMENT_KEYWORDS.some((keyword) => lowerText.includes(keyword.toLowerCase()));
}

/**
 * Check if text contains urgency language
 */
export function containsUrgencyLanguage(text: string): boolean {
  const lowerText = text.toLowerCase();
  return URGENCY_PATTERNS.some((pattern) => lowerText.includes(pattern.toLowerCase()));
}

/**
 * Check if domain looks suspicious
 */
export function isSuspiciousDomain(domain: string): boolean {
  return SUSPICIOUS_DOMAIN_PATTERNS.some((pattern) => pattern.test(domain));
}

/**
 * Extract scam signals from email text and sender info
 */
export function extractSignals(emailText: string, senderDomain: string): ScamSignals {
  return {
    paymentRequested: containsPaymentKeywords(emailText),
    freeEmailUsed: isFreeEmailDomain(senderDomain),
    urgencyLanguage: containsUrgencyLanguage(emailText),
    suspiciousDomain: isSuspiciousDomain(senderDomain),
  };
}

/**
 * Normalize text for hashing (lowercase, remove extra whitespace, etc.)
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^\w\s@.]/g, "")
    .trim();
}

/**
 * Create hash of normalized text using Bun's native hash or Web Crypto API
 */
export async function hashText(text: string): Promise<string> {
  const normalized = normalizeText(text);

  // Use Web Crypto API (works in both browser and server)
  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Extract keywords from text for indexing
 */
export function extractKeywords(text: string): string[] {
  const stopWords = new Set([
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
    "of", "with", "by", "from", "is", "are", "was", "were", "be", "been",
    "being", "have", "has", "had", "do", "does", "did", "will", "would",
    "could", "should", "may", "might", "must", "this", "that", "these",
    "those", "i", "you", "he", "she", "it", "we", "they", "what", "which",
    "who", "whom", "your", "our", "their", "its", "my", "his", "her",
  ]);

  const words = text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stopWords.has(word));

  // Count word frequency
  const wordCount = new Map<string, number>();
  for (const word of words) {
    wordCount.set(word, (wordCount.get(word) || 0) + 1);
  }

  // Return top keywords by frequency
  return Array.from(wordCount.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word);
}

/**
 * Calculate confidence score based on report data
 * Formula: (confirmedCount * 0.6) + (reportCount * 0.3) + (paymentDetected ? 0.1 : 0)
 * Normalized to 0-1 range
 */
export function calculateConfidenceScore(
  confirmedCount: number,
  reportCount: number,
  paymentDetected: boolean
): number {
  // Base calculation
  const confirmedWeight = Math.min(confirmedCount * 0.06, 0.6); // Max 0.6 at 10 confirmations
  const reportWeight = Math.min(reportCount * 0.03, 0.3); // Max 0.3 at 10 reports
  const paymentWeight = paymentDetected ? 0.1 : 0;

  const score = confirmedWeight + reportWeight + paymentWeight;

  // Ensure score is between 0 and 1
  return Math.min(Math.max(score, 0), 1);
}

/**
 * Generate a unique case ID
 */
export function generateCaseId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 8);
  return `case_${timestamp}${randomPart}`;
}

/**
 * Generate a unique report ID
 */
export function generateReportId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 8);
  return `report_${timestamp}${randomPart}`;
}

/**
 * Generate a unique validation ID
 */
export function generateValidationId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 8);
  return `val_${timestamp}${randomPart}`;
}
