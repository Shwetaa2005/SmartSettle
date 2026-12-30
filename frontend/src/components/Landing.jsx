import React from 'react';
import './Landing.css';

// const GITHUB_URL = ''; // add your repository link to show "View on GitHub"

const STEPS = [
  ['Create a trip', 'Sign in and name your trip'],
  ['Invite friends', 'Share a code or QR, then approve them'],
  ['Add expenses', 'Choose who paid and who shares'],
  ['Settle up', 'Pay, mark it, and the receiver confirms'],
];

// Negative delays put each item at its own point in the 12s loop
const delay = (i) => ({ animationDelay: `${i * 3 - 12}s` });

const Row = ({ a, b }) => (
  <div className="flex justify-between gap-3 bg-page rounded-xl px-3 py-2.5 text-sm">
    <span>{a}</span>
    <strong>{b}</strong>
  </div>
);

const Fake = ({ children }) => (
  <div className="bg-brand text-white rounded-2xl p-3 text-center text-sm font-semibold">{children}</div>
);

const SCREENS = [
  ['1 · Create a trip', <><Row a="Trip name" b="Goa" /><Row a="Your name" b="Amit" /><Fake>Start trip</Fake></>],
  ['2 · Invite friends', <><div className="self-center size-28 rounded-2xl border-2 border-dashed border-brand flex items-center justify-center">QR</div><Row a="Priya wants to join" b="Approve" /></>],
  ['3 · Add an expense', <><p className="text-4xl font-semibold text-center">₹600</p><Row a="Dinner" b="You paid" /><Row a="Split between 3" b="₹200 each" /><Fake>Save</Fake></>],
  ['4 · Settle up', <><Row a="Rahul → You" b="₹700" /><div className="bg-soft rounded-2xl p-3 text-center text-sm font-semibold">✓ Payment confirmed</div><Row a="Sneha → You" b="₹1,850" /></>],
];

const DEBTS = ['Rahul owes Amit', 'Sneha owes Priya', 'Priya owes Amit', 'Rahul owes Priya', 'Sneha owes Amit', 'Sneha owes Rahul'];

export default function Landing({ onSignIn }) {
  const code = new URLSearchParams(window.location.search).get('join');

  const signInButton = (
    <button type="button" onClick={onSignIn} className="min-h-13 px-6 py-3 rounded-2xl bg-brand text-white font-semibold cursor-pointer">
      Continue with Google
    </button>
  );

  return (
    <div className="min-h-screen bg-page text-ink">
      <div className="max-w-6xl mx-auto px-4 py-5 md:px-12 flex flex-col gap-5">
        <strong className="text-xl">SmartSettle</strong>

        {code && (
          <p className="bg-soft rounded-2xl p-3 text-sm">
            You’re invited to <strong className="uppercase">{code}</strong>. Sign in to join.
          </p>
        )}

        <div className="grid gap-5 md:grid-cols-[1.2fr_1fr] md:gap-16 items-center">
          <div className="flex flex-col items-start gap-3.5">
            <h1 className="text-[32px] md:text-5xl font-semibold leading-tight">
              Split trip costs without the awkward maths.
            </h1>
            <ul className="flex flex-col gap-1.5">
              <li>✓ Add expenses, even offline</li>
              <li>✓ See who pays whom</li>
              <li>✓ Include friends without the app</li>
            </ul>
            {signInButton}
            <p className="text-[13px] text-muted">We use your name and email so only approved people see your trip.</p>
          </div>

          <section className="bg-white rounded-3xl p-5">
            <strong>Tangled debts, made simple</strong>
            <div className="relative h-40 mt-2.5">
              <div className="ss-before absolute inset-0 grid grid-cols-2 gap-2 content-center">
                {DEBTS.map((d) => (
                  <div key={d} className="bg-page rounded-xl p-2 text-[13px] text-owe">{d}</div>
                ))}
              </div>
              <div className="ss-after absolute inset-0 flex flex-col justify-center gap-2">
                <Row a="Sneha → Amit" b="₹1,850" />
                <Row a="Rahul → Amit" b="₹700" />
                <Row a="Rahul → Priya" b="₹950" />
              </div>
            </div>
          </section>
        </div>

        <div className="hidden md:grid grid-cols-3 gap-3.5">
          {[
            ['1. Add', 'Log what you spend, even offline'],
            ['2. Split', 'Choose who shares each bill'],
            ['3. Settle', 'Pay in a few simple transfers'],
          ].map(([title, text]) => (
            <div key={title} className="bg-white rounded-3xl p-4">
              <strong>{title}</strong>
              <p className="text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </div>

      <section className="bg-soft/60 px-4 py-7">
        <h2 className="text-2xl font-semibold text-center mb-5">How it works</h2>
        <div className="grid gap-5 md:grid-cols-[300px_420px] md:gap-10 justify-center items-center">
          <div aria-hidden="true" className="relative justify-self-center w-[260px] h-[400px] rounded-[38px] border-[9px] border-ink bg-white overflow-hidden">
            {SCREENS.map(([title, body], i) => (
              <div key={title} style={delay(i)} className="ss-screen absolute inset-x-3.5 inset-y-4 flex flex-col justify-center gap-2.5">
                <strong>{title}</strong>
                {body}
              </div>
            ))}
          </div>
          <ol className="flex flex-col gap-2.5">
            {STEPS.map(([title, text], i) => (
              <li key={title} style={delay(i)} className="ss-step bg-white rounded-2xl px-4 py-3">
                <strong>{i + 1}. {title}</strong>
                <p className="text-sm text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="flex flex-col items-center gap-3 px-4 py-6 text-center">
        <strong className="text-xl">Ready for your next trip?</strong>
        {signInButton}
      </div>
    </div>
  );
}
