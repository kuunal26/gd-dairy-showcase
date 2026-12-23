'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AdminShell from '@/components/AdminShell';
import { auth } from '@/lib/firebase';
import { signInWithEmailAndPassword, onAuthStateChanged, User } from 'firebase/auth';
import { AppUser } from '@/lib/models';
import { signOutFullSession } from '@/lib/auth';
import { ADMIN_EMAIL, isAdminEmail } from '@/lib/adminIdentity';

// Admin access needs the one admin email, verified, signed in with a password.
async function isPasswordAdmin(user: User): Promise<boolean> {
  if (!isAdminEmail(user.email) || !user.emailVerified) return false;
  const token = await user.getIdTokenResult();
  return token.signInProvider === 'password';
}

function toAdminUser(user: User): AppUser {
  return {
    id: user.uid,
    name: user.displayName || 'GD Dairy Admin',
    phone: '',
    email: ADMIN_EMAIL,
    role: 'ADMIN',
    walletBalance: 0,
    hasCompletedOnboarding: true,
  };
}

export default function AdminPortalPage() {
  const [adminUser, setAdminUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      const allowed = user ? await isPasswordAdmin(user).catch(() => false) : false;
      setAdminUser(user && allowed ? toAdminUser(user) : null);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!isAdminEmail(email) || !password) {
      setAuthError('Invalid admin email or password.');
      return;
    }
    setVerifying(true);
    try {
      const res = await signInWithEmailAndPassword(auth, ADMIN_EMAIL, password);
      if (!res.user.emailVerified) {
        await signOutFullSession();
        setAuthError('This admin email is not verified in Firebase yet.');
        return;
      }
      setAdminUser(toAdminUser(res.user));
      setPassword('');
    } catch (err: any) {
      setAuthError(
        err?.code === 'auth/too-many-requests'
          ? 'Too many attempts. Wait a few minutes and try again.'
          : err?.code === 'auth/network-request-failed'
          ? 'Network error. Check your connection.'
          : 'Invalid admin email or password.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleLogout = async () => {
    await signOutFullSession();
    setAdminUser(null);
    setPassword('');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#091522] flex items-center justify-center text-white">
        <div className="w-8 h-8 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (adminUser) {
    return (
      <AdminShell
        user={adminUser}
        onLogout={handleLogout}
        onSwitchRole={(role) => {
          if (role === 'WAREHOUSE') window.location.href = '/warehouse';
          else if (role === 'RIDER') window.location.href = '/rider';
          else if (role === 'MARKETING') window.location.href = '/marketing';
          else window.location.href = '/app';
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#07111C] text-slate-100 flex flex-col justify-between p-4 sm:p-8 font-sans">
      <header className="max-w-5xl mx-auto w-full flex items-center justify-between pb-6 border-b border-slate-800/80">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-900 font-black flex items-center justify-center text-sm shadow-lg shadow-amber-500/20">
            GD
          </div>
          <div>
            <span className="font-bold text-white tracking-tight text-lg block leading-none">GD Dairy Admin</span>
            <span className="text-[10px] text-amber-400 font-mono tracking-wider uppercase block mt-0.5">
              Executive Operations Center
            </span>
          </div>
        </Link>
        <Link
          href="/"
          className="text-xs text-slate-400 hover:text-white border border-slate-700 hover:border-slate-500 px-3 py-1.5 rounded-lg transition"
        >
          ← Back to Portal
        </Link>
      </header>

      <div className="max-w-md w-full mx-auto my-auto py-8">
        <div className="bg-[#0F1E2E] border border-slate-700/80 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5">
          <div className="space-y-1 text-center">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold tracking-wider uppercase mb-1">
              Administrator Only
            </span>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Central Command Login</h1>
            <p className="text-xs text-slate-400">Sign in with the admin email and password.</p>
          </div>

          {authError && (
            <div className="p-3 bg-rose-950/80 border border-rose-500/50 rounded-xl text-rose-200 text-xs font-medium">
              {authError}
            </div>
          )}

          <form onSubmit={handleSignIn} className="space-y-3">
            <input
              type="email"
              required
              autoComplete="username"
              aria-label="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Admin email"
              className="w-full px-3.5 py-2.5 bg-[#07111C] border border-slate-700 rounded-xl text-xs text-white"
            />
            <input
              type="password"
              required
              autoComplete="current-password"
              aria-label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-3.5 py-2.5 bg-[#07111C] border border-slate-700 rounded-xl text-xs text-white"
            />
            <button
              type="submit"
              disabled={verifying}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer"
            >
              {verifying ? 'Signing in...' : 'Sign In →'}
            </button>
          </form>
        </div>
      </div>

      <footer className="max-w-5xl mx-auto w-full pt-6 border-t border-slate-800/60 text-slate-400 text-[11px] flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>GDBIOGAS - GD DAIRY · Satara Central Headquarters · FSSAI Reg. No: FSSAI-LICENCE-NUMBER</span>
        <span>Secured by Firebase Authentication</span>
      </footer>
    </div>
  );
}
