const assert = require("node:assert/strict");
require("./web/progress.js");
const J = Journey;
const first = J.initial();
assert.equal(J.level(first), 1);
const row = {
  time: new Date(2027, 0, 2, 23, 0).getTime(),
  seconds: 60,
  meters: 1000,
  city: "Jakarta",
  transport: 1,
  demo: false,
  trigger: 0,
};
for (const override of [
  { demo: true },
  { backup: true },
  { trigger: 5 },
  { meters: 500000 },
  { meters: 24 },
  { seconds: 9 },
  { meters: undefined },
]) {
  assert.deepEqual(J.advance(first, { row: { ...row, ...override } }), first);
}
let s = J.advance(first, { row });
assert.equal(J.xp(s), 221);
assert.equal(J.level(s), 3);
assert.deepEqual(J.advance(s, { row }), s);
assert.throws(() => J.advance(s, { choice: 0 }), /locked/);
for (let i = 1; i < 110; i++)
  s = J.advance(s, {
    row: {
      ...row,
      time: row.time + 86400000 * i,
      city: i % 2 ? "jakarta" : "Semarang",
    },
    phones: true,
  });
assert.equal(s.trips, 110);
assert.equal(s.best, 110);
assert.equal(s.cities.length, 2);
assert.equal(s.night, 110);
assert.deepEqual(J.earned(s), [0, 1, 2, 3, 9, 10, 11, 12, 15, 18, 20]);
for (const pin of [0, 9, 15]) s = J.advance(s, { pin });
assert.throws(() => J.advance(s, { pin: 10 }), /full/);
assert.equal(J.level({ ...s, meters: 999999999 }), 99);
assert.equal(J.badges.length, 21);
assert.equal(new Set(J.rewards.map((r) => r.at)).size, 20);
for (const { i, type } of J.rewards) {
  const worn = J.advance({ ...s, meters: 999999999 }, { choice: i });
  assert.equal(worn.wear[type], i);
  assert.deepEqual(J.advance(worn, { choice: i }).wear, {});
}
assert.equal(J.xp(J.advance(s, { saved: 10 })) - J.xp(s), 50);
assert.deepEqual(Object.keys(J.show(s)), ["level", "badges", "pins", "wear"]);
console.log(
  "PASS XP, streaks, duplicates, rewards, privacy projection and lifetime totals",
);
