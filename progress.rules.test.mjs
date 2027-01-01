import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  initializeTestEnvironment,
  assertFails,
} from "@firebase/rules-unit-testing";
import * as f from "firebase/firestore";
import { socialStore } from "./web/social-store.mjs";
import "./web/progress.js";
const env = await initializeTestEnvironment({
  projectId: "demo-napzo-010",
  firestore: { rules: readFileSync("firestore.rules", "utf8") },
});
try {
  const db = (u) =>
    env
      .authenticatedContext(u, { firebase: { sign_in_provider: "google.com" } })
      .firestore();
  const a = db("traveller"),
    b = db("other");
  const card = (t) => f.doc(t, "showcase13", "traveller");
  const ledger = (t) => f.doc(t, "progress13", "traveller");
  const notes = f.doc(a, "notebooks", "traveller");
  const commit = (s, c = Journey.show(s)) =>
    f.writeBatch(a).set(ledger(a), s).set(card(a), c).commit();
  const row = {
    meters: 3140,
    seconds: 200,
    time: Date.now(),
    transport: 1,
    trigger: 0,
    demo: false,
    city: "Jakarta",
  };
  const state = Journey.advance(Journey.initial(), { row });
  await f.setDoc(notes, { history: [{ ...row, demo: true }], saved: [] });
  await assertFails(commit(state));
  await f.setDoc(notes, { history: [row], saved: [] });
  await commit(state);
  await assertFails(commit({ ...state, trips: 2 }));
  await assertFails(commit(state, { ...Journey.show(state), level: 99 }));
  await assertFails(commit({ ...state, wear: { pin: 2 } }));
  await assertFails(f.getDoc(ledger(b)));
  await assertFails(f.getDoc(card(b)));
  const api = socialStore(f, a, "traveller");
  await api.save({
    name: "Test",
    handle: "traveller",
    bio: "",
    mode: "public",
    photo: "",
  });
  await commit({ ...state, pins: [9] });
  assert.deepEqual((await f.getDoc(card(b))).data().pins, [9]);
  await api.act("block", "other");
  await assertFails(f.getDoc(card(b)));
  await f.setDoc(notes, {
    history: [],
    saved: Array.from({ length: 10 }, () => ({})),
  });
  await commit({ ...state, saved: 10 });
  const high = db("longtrip");
  const history = [{ ...row, transport: 4, meters: 1200000, seconds: 6000 }];
  const account = Journey.advance(Journey.initial(), {
    row: history[0],
    choice: 0,
  });
  await f.setDoc(f.doc(high, "notebooks", "longtrip"), { history, saved: [] });
  await f
    .writeBatch(high)
    .set(f.doc(high, "progress13", "longtrip"), account)
    .set(f.doc(high, "showcase13", "longtrip"), Journey.show(account))
    .commit();
  console.log("Progress access, privacy and trip checks passed");
} finally {
  await env.cleanup();
}
