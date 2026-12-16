export const stages = ["Negotiation", "Proposal", "Won", "Lost"] as const;
export type Stage = (typeof stages)[number];
export type Deal = {
  id: string;
  name: string;
  amount: number;
  date: string;
  stage: Stage;
};
export type Task = { id: string; name: string; date: string; done: boolean };
export type State = {
  name: string;
  goal: number;
  deals: Deal[];
  tasks: Task[];
  demo: boolean;
};
export const money = (n: number) =>
  n.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: Number.isInteger(n) ? 0 : 2,
  });
export function day(offset = 0, base = new Date()) {
  const d = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + offset,
    12,
  );
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export const asDate = (date: string) => new Date(date + "T12:00:00");
export const pretty = (date: string) =>
  asDate(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
export function initial(today: string): State {
  const when = (n: number) => day(n, asDate(today));
  const deals: Deal[] = [
    {
      id: "a",
      name: "Linear",
      amount: 12500,
      stage: "Negotiation",
      date: today,
    },
    { id: "b", name: "Notion", amount: 8400, stage: "Won", date: today },
    { id: "c", name: "Figma", amount: 6800, stage: "Proposal", date: when(-1) },
    {
      id: "d",
      name: "Stripe",
      amount: 15200,
      stage: "Negotiation",
      date: when(-1),
    },
    { id: "e", name: "Dropbox", amount: 4900, stage: "Won", date: when(-1) },
  ];
  const names = ["Vercel", "Linear", "Notion", "Stripe", "Figma", "Dropbox"];
  const history = [
    6300, 5800, 3400, 3900, 6600, 9700, 7500, 4900, 4500, 5100, 7400, 5900,
    4200, 3300, 3600, 5200, 6800, 4200, 2900, 2200, 3800, 4600, 3200, 2100,
    1400, 2400, 2900, 1800,
  ];
  for (let i = 2; i < 180; i++) {
    const amount =
      history[i - 2] ??
      Math.round(
        (3450 + 1400 * Math.cos(i * 0.72) + 950 * Math.sin(i * 0.32)) / 50,
      ) * 50;
    deals.push({
      id: "h" + i,
      name: names[i % names.length],
      amount,
      date: when(-i),
      stage: "Won",
    });
  }
  const tasks = [
    "Follow up with Linear",
    "Send proposal to Figma",
    "Review Stripe contract",
    "Prepare weekly report",
    "Schedule onboarding",
    "Confirm renewal terms",
    "Review sales forecast",
  ].map((name, i) => ({
    id: "t" + i,
    name,
    date: when(Math.max(0, i - 3)),
    done: i === 3,
  }));
  return { deals, tasks, goal: 175000, name: "Hassan Ak", demo: true };
}
export function series(deals: Deal[], days: number, today: string) {
  const values = new Map<string, number>();
  for (const d of deals)
    if (d.stage === "Won")
      values.set(
        d.date,
        (values.get(d.date) ?? 0) + Math.round(d.amount * 100),
      );
  const date = asDate(today);
  const size = days === 90 ? 3 : 1;
  const group = (start: number) =>
    Array.from(
      { length: size },
      (_, i) => values.get(day(start + i, date)) ?? 0,
    ).reduce((a, b) => a + b, 0) / 100;
  return Array.from({ length: days / size }, (_, i) => {
    const start = i * size - days + 1;
    return {
      date: day(start, date),
      value: group(start),
      previous: group(start - days),
    };
  });
}
export function csv(deals: Deal[]) {
  const quote = (s: string) =>
    '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  return [
    "Company,Amount (USD),Stage,Date",
    ...deals.map((d) => [quote(d.name), d.amount, d.stage, d.date].join(",")),
  ].join("\r\n");
}
