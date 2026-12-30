import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import Landing from './Landing';

export default function AuthGate({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still checking

  // Firebase remembers the sign-in, so returning users skip the landing page
  useEffect(() => onAuthStateChanged(auth, setUser), []);

  const signIn = () =>
    signInWithPopup(auth, googleProvider).catch((err) => {
      if (err.code !== 'auth/popup-closed-by-user') alert(`Sign-in failed: ${err.code}`);
    });

  if (user === undefined) return <p className="p-8 text-center">Loading...</p>;
  return user ? children : <Landing onSignIn={signIn} />;
}
