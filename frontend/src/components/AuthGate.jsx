import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

export default function AuthGate({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still checking

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  const signIn = () =>
    signInWithPopup(auth, googleProvider).catch((err) =>
      alert(`Sign-in failed: ${err.code}`)
    );

  if (user === undefined) return <p className="p-8 text-center">Loading...</p>;
  if (user) return children;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#232b36] p-4">
      <div className="bg-[#f7f5ee] rounded-3xl p-8 w-full max-w-sm text-center space-y-4">
        <h1 className="text-2xl font-serif font-black text-slate-900">SmartSettle Engine</h1>
        <button onClick={signIn} className="w-full py-3 rounded-xl bg-[#2a3040] text-white font-bold text-sm">
          Continue with Google
        </button>
      </div>
    </div>
  );
}