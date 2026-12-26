import React from 'react';

// items: [{ label, onClick, active }]. Sidebar on desktop, bottom tabs on phones.
export default function AppShell({ items, children }) {
  const links = items.map((item) => (
    <button
      key={item.label}
      type="button"
      onClick={item.onClick}
      aria-current={item.active ? 'page' : undefined}
      className={`px-4 py-3 rounded-2xl text-sm font-semibold text-left cursor-pointer ${
        item.active ? 'bg-soft text-brand' : 'text-muted'
      }`}
    >
      {item.label}
    </button>
  ));

  return (
    <div className="min-h-screen bg-page text-ink md:flex">
      <aside className="hidden md:flex w-56 shrink-0 flex-col gap-1.5 bg-white p-4">
        <strong className="text-xl px-2 py-4">SmartSettle</strong>
        {links}
      </aside>
      <main className="flex-1 min-w-0 p-4 pb-24 md:p-8">{children}</main>
      <nav className="md:hidden fixed bottom-0 inset-x-0 flex justify-around bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {links}
      </nav>
    </div>
  );
}
