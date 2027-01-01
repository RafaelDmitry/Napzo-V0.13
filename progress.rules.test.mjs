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
  const owner = db("owner");
  const grant = (client, id) => f.doc(client, "inventoryAccess13", id);
  const setGrant = (on) => env.withSecurityRulesDisabled(async (ctx) => {
    await f.setDoc(grant(ctx.firestore(), "owner"), {allRewards:on});
  });
  const updateOwner = (state, card = Journey.show(state)) => f.writeBatch(owner)
    .set(f.doc(owner,"progress13","owner"),state)
    .set(f.doc(owner,"showcase13","owner"),card)
    .commit();
  await setGrant(true);
  assert.equal((await f.getDoc(grant(owner, "owner"))).data().allRewards,true);
  await assertFails(f.setDoc(grant(owner,"owner"),{allRewards:true}));
  await assertFails(f.getDocs(f.collection(owner,"inventoryAccess13")));
  let equipped=Journey.initial();
  for(const item of Journey.rewards){
    equipped=Journey.advance(equipped,{choice:item.i},true);
    await updateOwner(equipped);
    assert.equal(Journey.level(equipped),1);
    assert.equal(Journey.xp(equipped),0);
  }
  assert.equal(Object.keys(equipped.wear).length,6);
  await assertFails(updateOwner(equipped,{...Journey.show(equipped),level:99}));
  await assertFails(updateOwner({...equipped,trips:1}));
  await assertFails(updateOwner({...equipped,pins:[0]}));
  await assertFails(updateOwner({...equipped,wear:{theme:25}}));
  await assertFails(updateOwner({...equipped,wear:{theme:-1}}));
  await setGrant(false);
  await assertFails(updateOwner({...equipped,wear:{theme:20}}));
  await updateOwner(Journey.initial());
  await setGrant(true);
  // Using the entire pack does not change XP, badges, or level gain.
  const arrival={meters:1400,seconds:120,time:Date.now(),transport:1,trigger:0,demo:false};
  const normal=Journey.advance(Journey.initial(),{row:arrival});
  const withPack=Journey.advance(equipped,{row:arrival});
  assert.equal(Journey.xp(normal),Journey.xp(withPack));
  assert.equal(Journey.level(normal),Journey.level(withPack));
  assert.deepEqual(Journey.earned(normal),Journey.earned(withPack));
  await f.setDoc(f.doc(owner,"notebooks","owner"),{history:[arrival],saved:[]});
  await updateOwner(withPack);
  const a = db("traveller"),
    b = db("other");
  await assertFails(f.getDoc(grant(a,"owner")));
  await assertFails(f.setDoc(grant(a,"traveller"),{allRewards:true}));
  await assertFails(f.getDoc(f.doc(owner,"progress13","traveller")));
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
  await assertFails(f.updateDoc(ledger(a),{wear:{theme:20}}));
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
