import test from "node:test";
import assert from "node:assert/strict";
import { series, day, asDate, initial, csv } from "../app/data.ts";
test("handles leap days and year boundaries", () => {
  assert.equal(day(-1, asDate("2024-03-01")), "2024-02-29");
  assert.equal(day(1, asDate("2025-12-31")), "2026-01-01");
});
test("compares adjacent windows and includes only won sales", () => {
  const today = "2026-12-17";
  const sample = initial(today);
  for (const days of [7, 30, 90]) {
    const points = series(sample.deals, days, today);
    const sum = (a) =>
      a.reduce((s, d) => s + (d.stage === "Won" ? d.amount : 0), 0);
    const start = day(1 - days, asDate(today));
    assert.equal(
      points.reduce((n, p) => n + p.value, 0),
      sum(sample.deals.filter((d) => d.date >= start)),
    );
    assert.equal(
      points.reduce((n, p) => n + p.previous, 0),
      sum(
        sample.deals.filter(
          (d) => d.date < start && d.date >= day(-days, asDate(start)),
        ),
      ),
    );
  }
});
test("escapes spreadsheet formulas and quotes", () => {
  assert.ok(
    csv([
      { name: '=X"Y', date: "2026-12-17", stage: "Won", amount: 3 },
    ]).includes(`"'=X""Y"`),
  );
});
