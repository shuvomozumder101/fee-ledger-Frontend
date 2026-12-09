const TZ = 'Asia/Dhaka';
const dtf = new Intl.DateTimeFormat('en-US', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' });
export const taka = (n) => `৳ ${Number(n ?? 0).toLocaleString('en-BD')}`;
export const dt = (iso) => dtf.format(new Date(iso));
export const todayDhaka = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
export const dhakaLocalToIso = (v) => (v ? new Date(`${v}:00+06:00`).toISOString() : undefined);
export const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);