const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const numFormatter0 = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const numFormatter2 = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(val: number): string {
  return inrFormatter.format(Number.isFinite(val) ? val : 0);
}

export function formatNum0(val: number): string {
  return numFormatter0.format(Number.isFinite(val) ? val : 0);
}

export function formatNum2(val: number): string {
  return numFormatter2.format(Number.isFinite(val) ? val : 0);
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDateShort(d: Date): string {
  const yy = String(d.getFullYear()).slice(-2);
  return `${pad2(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${yy}`;
}

export function formatDateMedium(d: Date): string {
  return `${pad2(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateFull(d: Date): string {
  return `${pad2(d.getDate())} ${MONTHS_FULL[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateTime(d: Date): string {
  const hours = d.getHours();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${pad2(d.getDate())} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}, ${pad2(h12)}:${pad2(d.getMinutes())} ${ampm}`;
}

export function toDateInputValue(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function fromDateInputValue(val: string): Date {
  if (!val) return new Date();
  const [y, m, day] = val.split('-').map(Number);
  return new Date(y, (m || 1) - 1, day || 1);
}
