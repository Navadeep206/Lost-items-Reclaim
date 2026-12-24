export const categories = ['Electronics', 'Bags', 'Keys', 'Clothing', 'Cards', 'Books', 'Other'];
const dateFormatter = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
export const emptyPost = {
  type: 'lost',
  title: '',
  category: 'Electronics',
  description: '',
  location: '',
  occurredAt: new Date().toISOString().slice(0, 10),
  verificationDetails: '',
};

export function formatDate(value) {
  if (!value) return 'Date not added';
  return dateFormatter.format(new Date(value));
}

export function relativeDate(value) {
  if (!value) return 'Recently';
  const days = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86400000));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDate(value);
}

export function initials(name = 'Campus member') {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export const categoryIcon = {
  Electronics: Laptop,
  Bags: BriefcaseBusiness,
  Keys: KeyRound,
  Clothing: WalletCards,
  Cards: CreditCard,
  Books: BookOpen,
  Other: Sparkles,
};
import {
  BookOpen,
  BriefcaseBusiness,
  CreditCard,
  KeyRound,
  Laptop,
  Sparkles,
  WalletCards,
} from 'lucide-react';
