'use client';

// The administrator's own details and password, plus quick edits to staff details.
import React, { useEffect, useState } from 'react';
import { updateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import ChangePasswordButton from '@/components/auth/ChangePassword';

function StaffRow({ s }: { s: any }) {
  const [edit, setEdit] = useState(false);
  const [name, setName] = useState(s.name || '');
  const [route, setRoute] = useState(s.facilityOrRoute || '');
  const [pay, setPay] = useState(s.salaryOrRate || '');
  const [note, setNote] = useState('');

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateDoc(doc(db, 'staff_credentials', s.id), { name: name.trim(), facilityOrRoute: route.trim(), salaryOrRate: pay.trim() });
      setNote('Saved');
      setEdit(false);
    } catch {
      setNote('Could not save');
    }
  };

  return (
    <div className="py-3">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm">
          <b className="font-semibold">{s.name}</b>
          <span className="block text-xs text-slate-500">{String(s.role).toLowerCase()} · {s.phone}{s.facilityOrRoute ? ` · ${s.facilityOrRoute}` : ''}</span>
        </span>
        <span className="flex items-center gap-3">
          {note && <span className="text-xs text-slate-500">{note}</span>}
          <button type="button" onClick={() => setEdit(!edit)} className="text-sm font-medium text-[#137A3B]">{edit ? 'Close' : 'Edit'}</button>
        </span>
      </div>
      {edit && (
        <form onSubmit={save} className="grid sm:grid-cols-4 gap-2 mt-2">
          <input className="gd-in" required value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" placeholder="Name" />
          <input className="gd-in" value={route} onChange={(e) => setRoute(e.target.value)} aria-label="Area or facility" placeholder="Area or facility" />
          <input className="gd-in" value={pay} onChange={(e) => setPay(e.target.value)} aria-label="Pay" placeholder="Pay" />
          <button className="gd-btn-a" type="submit">Save</button>
        </form>
      )}
    </div>
  );
}

export default function AdminProfile({ staff, onName }: { staff: any[]; onName: (name: string) => void }) {
  const user = auth.currentUser;
  const [name, setName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    getDoc(doc(db, 'users', user.uid))
      .then((snap) => {
        const d = snap.data();
        if (d?.phone) setPhone(d.phone);
        if (d?.name) setName((n) => n || d.name);
      })
      .catch(() => {});
  }, [user?.uid]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setNote('');
    try {
      await updateProfile(user, { displayName: name.trim() });
      await setDoc(doc(db, 'users', user.uid), { id: user.uid, name: name.trim(), phone: phone.trim(), email: user.email || '' }, { merge: true });
      onName(name.trim());
      setNote('Profile saved.');
    } catch {
      setNote('Could not save. Try again.');
    }
    setBusy(false);
  };

  return (
    <div className="grid lg:grid-cols-2 gap-4 items-start">
      <form onSubmit={save} className="gd-card-a p-5 space-y-3">
        <h2 className="font-semibold">Your details</h2>
        <label className="block text-xs text-slate-500">Name<input className="gd-in mt-1" required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="block text-xs text-slate-500">Mobile<input className="gd-in mt-1" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} /></label>
        <label className="block text-xs text-slate-500">Sign-in email (cannot be changed here)<input className="gd-in mt-1 !bg-slate-50 text-slate-500" readOnly value={user?.email || ''} /></label>
        <div className="flex items-center gap-3">
          <button type="submit" className="gd-btn-a" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
          {note && <span role="status" className="text-sm text-slate-600">{note}</span>}
        </div>
        <ChangePasswordButton />
      </form>
      <div className="gd-card-a p-5">
        <h2 className="font-semibold">Team details</h2>
        <div className="divide-y divide-slate-100">
          {!staff.length && <p className="text-sm text-slate-500 py-3">No staff yet.</p>}
          {staff.map((s) => <StaffRow key={s.id} s={s} />)}
        </div>
      </div>
    </div>
  );
}
