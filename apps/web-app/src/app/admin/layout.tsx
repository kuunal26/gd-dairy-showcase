import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'GD Dairy Operations Command · Satara Central Admin',
  description: 'Satara Central Operations Command, Logistics Telemetry, Inventory FEFO, and Financials.',
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
