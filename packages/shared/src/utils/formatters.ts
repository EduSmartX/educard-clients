/**
 * Shared Utilities - Formatters
 */

import { formatDate } from "./date-format";

/**
 * Get relative time string (e.g., "2 hours ago")
 */
export function getRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) {
    return "Just now";
  }
  if (minutes < 60) {
    return `${minutes} min${minutes > 1 ? "s" : ""} ago`;
  }
  if (hours < 24) {
    return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  }
  if (days < 7) {
    return `${days} day${days > 1 ? "s" : ""} ago`;
  }

  return formatDate(date);
}

export interface CurrencyFormatOptions {
  currency?: string;
  /** Fraction digits always shown: 0 for whole rupees, 2 for paise. */
  decimals?: number;
  /** Short Indian form for 1,000 and up: ₹3.4 K, ₹1.25 L, ₹2.50 Cr. */
  compact?: boolean;
}

/**
 * Format an amount (number or API decimal string) as rupees. A missing or
 * non-numeric amount is shown as zero.
 */
export function formatCurrency(
  amount: number | string | null | undefined,
  {
    currency = "INR",
    decimals = 0,
    compact = false,
  }: CurrencyFormatOptions = {},
): string {
  const parsed = Number(amount ?? 0);
  const value = Number.isFinite(parsed) ? parsed : 0;
  if (compact) {
    if (value >= 10_000_000) {
      return `₹${(value / 10_000_000).toFixed(2)} Cr`;
    }
    if (value >= 100_000) {
      return `₹${(value / 100_000).toFixed(2)} L`;
    }
    if (value >= 1_000) {
      return `₹${(value / 1_000).toFixed(1)} K`;
    }
  }
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Check if phone number is masked (contains asterisks from backend)
 */
export function isPhoneMasked(phone: string): boolean {
  return phone.includes("*");
}

/**
 * Format phone number
 * If phone is masked, return as-is
 */
export function formatPhoneNumber(phone: string): string {
  // If phone is masked, return as-is
  if (isPhoneMasked(phone)) {
    return phone;
  }
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 5)} ${cleaned.slice(5)}`;
  }
  return phone;
}

export interface InitialsOptions {
  /** Pair the first word with the last word instead of the second. */
  useLastWord?: boolean;
  /** Letters taken from a one-word name. */
  singleWordLetters?: number;
  /** Returned for an empty name. */
  fallback?: string;
}

/**
 * Up to two upper-case initials for an avatar: "Asha Rani Kumar" gives "AR",
 * or "AK" with useLastWord.
 */
export function getInitials(
  name: string | null | undefined,
  {
    useLastWord = false,
    singleWordLetters = 1,
    fallback = "",
  }: InitialsOptions = {},
): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return fallback;
  }
  if (words.length === 1) {
    return words[0].slice(0, singleWordLetters).toUpperCase();
  }
  const second = useLastWord ? words[words.length - 1] : words[1];
  return (words[0][0] + second[0]).toUpperCase();
}

/**
 * Truncate text with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }
  return `${text.slice(0, maxLength - 3)}...`;
}

// Alias for truncateText
export const truncate = truncateText;

/**
 * Capitalize first letter
 */
export function capitalize(text: string): string {
  if (!text) {
    return "";
  }
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

/**
 * Calculate percentage
 */
export function calculatePercentage(value: number, total: number): number {
  if (total === 0) {
    return 0;
  }
  return Math.round((value / total) * 100);
}
