import React from 'react';

export const Card = ({ className = '', ...props }) => (
  <section className={`bg-white rounded-[20px] p-4 flex flex-col gap-3 ${className}`} {...props} />
);

export const Button = ({ secondary, className = '', ...props }) => (
  <button
    type="button"
    className={`min-h-11 px-4 rounded-2xl border border-brand text-sm font-semibold cursor-pointer disabled:opacity-50 ${
      secondary ? 'bg-white text-brand' : 'bg-brand text-white'
    } ${className}`}
    {...props}
  />
);

export const Field = ({ label, ...props }) => (
  <label className="flex flex-col gap-1 text-[13px] text-muted">
    {label}
    <input className="h-11 rounded-2xl border border-soft bg-white px-3 text-base text-ink" {...props} />
  </label>
);

export const Tag = ({ children }) => (
  <span className="shrink-0 text-[11px] font-semibold bg-soft text-ink rounded-lg px-2 py-0.5">{children}</span>
);

export const PageTitle = ({ title, sub }) => (
  <div>
    <h1 className="text-2xl font-semibold text-ink">{title}</h1>
    {sub && <p className="text-[13px] text-muted">{sub}</p>}
  </div>
);
