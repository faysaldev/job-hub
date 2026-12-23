export const payText = (pay: { salaryMin: number; salaryMax: number; currency: string; period: string }) => {
  const amount = (value: number) => value.toLocaleString("en-US");
  return `${pay.currency} ${pay.salaryMin === pay.salaryMax ? amount(pay.salaryMin) : `${amount(pay.salaryMin)} – ${amount(pay.salaryMax)}`} ${pay.period}`;
};
export const daysLeft = (until: string, now = Date.now()) => Math.max(0, Math.ceil((Date.parse(until) - now) / 86_400_000));
