import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { motion, useReducedMotion, animate } from "motion/react";
import { useEffect, useRef } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Pencil,
  Target,
  TrendingUp,
} from "lucide-react";
import { type Deal, series, pretty, money } from "./data";

function Total({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const animation = animate(0, value, {
      duration: 0.78,
      ease: "easeOut",
      onUpdate: (n) => {
        if (ref.current) ref.current.textContent = money(Math.round(n));
      },
      onComplete: () => {
        if (ref.current) ref.current.textContent = money(value);
      },
    });
    return () => animation.stop();
  }, [value, reduced]);
  return <span ref={ref}>{money(value)}</span>;
}

export function Reports({
  deals,
  today,
  days,
  goal,
  edit,
}: {
  deals: Deal[];
  today: string;
  days: number;
  goal: number;
  edit: () => void;
}) {
  const points = series(deals, days, today);
  const total =
    Math.round(points.reduce((sum, p) => sum + p.value, 0) * 100) / 100;
  const previous = points.reduce((sum, p) => sum + p.previous, 0);
  const change = previous ? (100 * (total - previous)) / previous : null;
  const reduced = useReducedMotion();
  const percent = (total / goal) * 100;
  const ticks = points
    .filter((_, i) => i % Math.ceil(points.length / 6) === 0)
    .map((p) => p.date);
  return (
    <>
      <section className="glass revenue">
        <div className="row">
          <h2>
            <TrendingUp />
            Revenue
          </h2>
          <div className="legend">
            <i />
            Current <i />
            Previous
          </div>
        </div>
        <div className="amount">
          <Total value={total} />
          {change !== null && (
            <span className={"gain " + (change < 0 ? "negative" : "")}>
              {change < 0 ? <ArrowDownRight /> : <ArrowUpRight />}
              {Math.abs(change).toFixed(1)}%
            </span>
          )}
        </div>
        <p className="muted">
          {days === 90 ? "Three-day totals" : "Daily sales"} vs. previous {days}{" "}
          days
        </p>
        <div
          className="chart"
          role="group"
          aria-label={
            "Won sales " + money(total) + ", previous period " + money(previous)
          }
        >
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart
              data={points}
              margin={{ top: 12, right: 8, bottom: 0, left: 0 }}
            >
              <defs>
                <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#b10b49" stopOpacity=".4" />
                  <stop offset="100%" stopColor="#c82456" stopOpacity=".01" />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="#67253e25"
                strokeDasharray="4 5"
              />
              <XAxis
                dataKey="date"
                ticks={ticks}
                tickFormatter={pretty}
                minTickGap={18}
                tickMargin={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                width={48}
                tickCount={5}
                tickFormatter={(n) =>
                  n >= 1000
                    ? "$" + Number((n / 1000).toFixed(1)) + "k"
                    : "$" + n
                }
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="tip">
                      <strong>
                        {pretty(payload[0].payload.date)}
                        {days === 90 ? " · 3 days" : ""}
                      </strong>
                      <div>Current {money(payload[0].payload.value)}</div>
                      <div>Previous {money(payload[0].payload.previous)}</div>
                    </div>
                  ) : null
                }
                cursor={{ stroke: "#9a536e", strokeDasharray: "4 4" }}
              />
              <Area
                type="monotone"
                dataKey="previous"
                fill="none"
                stroke="#ad758b"
                strokeDasharray="5 6"
                strokeWidth={2}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="value"
                fill="url(#wash)"
                stroke="#a30c43"
                strokeWidth={3}
                activeDot={{ r: 5 }}
                key={days}
                className="sales-series"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="goal glass">
        <div className="row">
          <h2>
            <Target />
            Sales target
          </h2>
          <button className="round" aria-label="Edit target" onClick={edit}>
            <Pencil />
          </button>
        </div>
        <div className="meter">
          <svg viewBox="0 0 260 155" aria-hidden="true">
            <path
              d="M22 133a108 108 0 0 1 216 0"
              fill="none"
              stroke="#ffffff30"
              strokeWidth="17"
              strokeLinecap="round"
            />
            <motion.path
              d="M22 133a108 108 0 0 1 216 0"
              strokeLinecap="butt"
              fill="none"
              stroke="#ffe0db"
              strokeWidth="17"
              initial={{ pathLength: reduced ? Math.min(percent / 100, 1) : 0 }}
              animate={{ pathLength: Math.min(percent / 100, 1) }}
              opacity={percent ? 1 : 0}
              transition={{ duration: reduced ? 0 : 1, ease: "easeOut" }}
            />
          </svg>
          <div>
            <strong>
              {percent > 999 ? "999+" : Number(percent.toFixed(1))}%
            </strong>
            <span>of {money(goal)}</span>
          </div>
        </div>
        <div className="goalfoot row">
          <div>
            Achieved<b>{money(total)}</b>
          </div>
          <div>
            {total >= goal ? "Above target" : "Remaining"}
            <b>{money(Math.abs(goal - total))}</b>
          </div>
        </div>
      </section>
    </>
  );
}
