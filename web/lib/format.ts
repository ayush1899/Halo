export function inr(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function km(value: number) {
  if (value < 1) return `${Math.max(80, Math.round(value * 1000))} m`;
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} km`;
}

export function ago(iso: string) {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  return `${Math.floor(seconds / 86400)} d ago`;
}

export function isToday(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 11) return "Something unhurried for the morning.";
  if (hour < 16) return "The neighbourhood is open.";
  if (hour < 21) return "Dinner, without the detour.";
  return "Open kitchens, quiet streets.";
}

export function paymentLabel(payment: string) {
  if (payment === "upi") return "UPI";
  if (payment === "card") return "Card";
  return "Cash on delivery";
}
