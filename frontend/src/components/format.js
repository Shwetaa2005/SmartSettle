export const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
// "SHWETA WADKAR" -> "Shweta Wadkar" (display only)
export const nice = (n = '') => (n === n.toUpperCase() ? n.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : n);
export const balanceOf = (settlements, name) =>
  settlements.reduce((t, s) => t + (s.to === name ? s.amount : 0) - (s.from === name ? s.amount : 0), 0);
