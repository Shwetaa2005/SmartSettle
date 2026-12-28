import React, { useEffect, useState } from 'react';
import { Button } from './ui';

let open; // set by <DialogHost />
const show = (options) => new Promise((resolve) => open({ ...options, resolve }));

export const notify = (message) => show({ message: String(message) });
export const askConfirm = (message) => show({ message, cancel: true });
export const askText = (message, value = '') => show({ message, cancel: true, value });

export function DialogHost() {
  const [queue, setQueue] = useState([]);
  const [text, setText] = useState('');
  const current = queue[0];

  useEffect(() => {
    open = (item) => setQueue((q) => [...q, item]);
    const nativeAlert = window.alert;
    window.alert = notify; // every existing alert() now uses this dialog
    return () => (window.alert = nativeAlert);
  }, []);

  useEffect(() => setText(current?.value ?? ''), [current]);

  if (!current) return null;
  const isText = current.value !== undefined;
  const close = (result) => {
    current.resolve(result);
    setQueue((q) => q.slice(1));
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/40 flex items-center justify-center p-5">
      <form
        role="dialog"
        aria-modal="true"
        onSubmit={(e) => { e.preventDefault(); close(isText ? text : true); }}
        className="bg-white text-ink w-full max-w-sm rounded-[24px] p-5 flex flex-col gap-4 shadow-xl"
      >
        <p className="font-semibold break-words">{current.message}</p>
        {isText && (
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} className="h-12 rounded-2xl border border-soft px-3 text-base" />
        )}
        <div className="flex justify-end gap-2">
          {current.cancel && <Button secondary onClick={() => close(isText ? null : false)}>Cancel</Button>}
          <Button type="submit" autoFocus={!isText}>OK</Button>
        </div>
      </form>
    </div>
  );
}
