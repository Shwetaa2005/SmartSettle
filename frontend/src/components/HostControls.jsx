import React, { useEffect, useState } from 'react';
import { authFetch } from '../utils/api';

const API_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export default function HostControls({ tripId }) {
  const [data, setData] = useState(null); // stays null for non-hosts
  const [open, setOpen] = useState(false);
  const url = `${API_URL}/api/trips/${tripId}`;

  const load = async () => {
    try {
      const res = await authFetch(`${url}/manage`);
      setData(res.ok ? await res.json() : null);
    } catch {
      setData(null); // offline: host actions need internet
    }
  };

  useEffect(() => {
    load();
  }, [tripId, open]);

  const act = async (path, method, question) => {
    if (!window.confirm(question)) return;
    try {
      const res = await authFetch(`${url}/${path}`, { method });
      const body = await res.json();
      if (!body.success) return alert(body.error);
      if (path === 'code') {
        alert(`New code: ${body.tripId}`);
        return window.location.reload();
      }
      load();
    } catch {
      alert('You need internet for this.');
    }
  };

  if (!data) return null;

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="fixed bottom-36 right-4 z-40 px-4 py-2 rounded-full bg-[#3b5042] text-white text-xs font-bold shadow-lg">
        Manage trip
      </button>
    );
  }

  const row = 'flex items-center justify-between gap-2 py-2 border-b border-slate-100 text-sm';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-5 w-full max-w-md max-h-[80vh] overflow-y-auto space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-lg font-black text-slate-800">Manage trip</h2>
          <button onClick={() => setOpen(false)} className="text-sm font-bold text-slate-400">Close</button>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase text-slate-400">Members</h3>
          <button
            onClick={async () => {
              const name = window.prompt('Guest name');
              if (!name) return;
              const res = await authFetch(`${url}/guests`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name }),
              });
              const body = await res.json();
              if (!body.success) alert(body.error);
              load();
            }}
            className="text-xs font-bold text-emerald-700"
          >
            + Add guest
          </button>
          {data.members.map((m) => (
            <div key={m._id} className={row}>
              <span className="min-w-0 truncate">{m.name} <span className="text-xs text-slate-400">{m.email}</span></span>
              <button onClick={() => act(`members/${m._id}`, 'DELETE', `Remove ${m.name}? Settle up with them first.`)} className="text-xs font-bold text-rose-600">Remove</button>
            </div>
          ))}
        </div>
        

        {data.blocked?.length > 0 && (
          <div>
            <h3 className="text-xs font-bold uppercase text-slate-400">Removed</h3>
            {data.blocked.map((m) => (
              <div key={m._id} className={row}>
                <span className="min-w-0 truncate">{m.name} <span className="text-xs text-slate-400">{m.email}</span></span>
                <button onClick={() => act(`blocked/${m._id}`, 'POST', `Unblock ${m.name} and add them back?`)} className="text-xs font-bold text-emerald-700">Unblock</button>
              </div>
            ))}
          </div>
        )}

        <div>
          <h3 className="text-xs font-bold uppercase text-slate-400">Expenses</h3>
          {data.expenses.map((e) => (
            <div key={e.expenseId} className={row}>
              <span className="min-w-0">
                <span className="block truncate">{e.description} • ₹{e.amount}</span>
                <span className="text-xs text-slate-400">Added by {e.addedBy || 'unknown'}</span>
              </span>
              <button onClick={() => act(`expenses/${e.expenseId}`, 'DELETE', `Delete "${e.description}"?`)} className="text-xs font-bold text-rose-600">Delete</button>
            </div>
          ))}
        </div>

        <button onClick={() => act('code', 'POST', 'Change the trip code? Old invite links will stop working.')} className="w-full py-3 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold">
          Change trip code
        </button>
      </div>
    </div>
  );
}
