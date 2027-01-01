import {firebaseConfig} from './firebase-config.js';
import {createStore} from './cloud-store.mjs';

import {totals,socialStore} from './social-store.mjs';

let starting;

export function prepare() {
  // The landing page and the dashboard both wait for the initial Auth state.
  starting ??= initialize().catch(error => { starting=null; throw error });
  return starting;
}

async function initialize() {
  if (!firebaseConfig?.projectId) throw Object.assign(Error('Configuration missing'),{code:'config'});
  const [{initializeApp},sdk]=await Promise.all([
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js')
  ]);
  const app=initializeApp(firebaseConfig,'napzo-v011');
  const auth=sdk.initializeAuth(app,{
    persistence:[sdk.indexedDBLocalPersistence,sdk.browserLocalPersistence],
    popupRedirectResolver:sdk.browserPopupRedirectResolver
  });
  const provider=new sdk.GoogleAuthProvider();
  provider.setCustomParameters({prompt:'select_account'});
  await auth.authStateReady();

  // Each store is bound to exactly one sign-in, even if another tab switches users.
  function session(user) {
    if (!user) return null;
    let store;
    return {
      uid:user.uid,
      photo:/^https:\/\/lh[0-9]\.googleusercontent\.com\//.test(user.photoURL||'')?user.photoURL:'',
      name:user.displayName||'',
      async inventoryAccess(){
        const f=await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js');
        if(auth.currentUser!==user)throw Error('Session changed');
        const grant=f.doc(f.getFirestore(app),'inventoryAccess13',user.uid);
        const result=await f.getDocFromServer(grant);
        return auth.currentUser===user && result.data()?.allRewards===true;
      },
      async progress(cmd,visitor){
        const f=await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js');
        if(auth.currentUser!==user)throw Error('Session changed');
        const db=f.getFirestore(app);
        const ref=f.doc(db,'progress13',user.uid);
        const card=f.doc(db,'showcase13',visitor||user.uid);
        if(visitor)return (await f.getDocFromServer(card)).data();
        if(!cmd)return (await f.getDocFromServer(ref)).data()||Journey.initial();
        return f.runTransaction(db,async tx=>{
          const before=(await tx.get(ref)).data()||Journey.initial();
          const needsGrant=Number.isInteger(cmd.choice) &&
            !Journey.canEquip(before,Journey.rewards[cmd.choice]);
          const fullAccess=needsGrant &&
            (await tx.get(f.doc(db,'inventoryAccess13',user.uid))).data()?.allRewards===true;
          const after=Journey.advance(before,cmd,fullAccess);
          if(auth.currentUser!==user)throw Error('Session changed');
          if(JSON.stringify(before)!==JSON.stringify(after)){
            tx.set(ref,after);
            tx.set(card,Journey.show(after));
          }
          return {before,after};
        });
      },
      async social(){
        const fire=await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js');
        if(auth.currentUser!==user)throw Error('Session changed');
        return socialStore(fire,fire.getFirestore(app),user.uid);
      },
      label:user.displayName||user.email||'Google',
      async book(command) {
        if (!store) {
          const fire=await import('https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js');
          store=createStore({db:fire.getFirestore(app),doc:fire.doc,getDocFromServer:fire.getDocFromServer,runTransaction:fire.runTransaction,uid:user.uid,
            onHistory:(tx,history)=>tx.set(fire.doc(fire.getFirestore(app),'metrics11',user.uid),totals(history))});
        }
        if (auth.currentUser!==user) throw Error('Session changed');
        const result=await store(command);
        if (auth.currentUser!==user) throw Error('Session changed');
        return result;
      },
      async logout() {
        if (auth.currentUser===user) await sdk.signOut(auth);
      }
    };
  }
  return {
    observe(listener) {
      // Deliver the restored account before the UI allows saving trips.
      let current=auth.currentUser;
      listener(session(current));
      return sdk.onAuthStateChanged(auth,user=>{
        if (user===current) return;
        current=user;
        listener(session(user));
      });
    },
    login(lang) {
      auth.languageCode=lang;
      return sdk.signInWithPopup(auth,provider);
    }
  };
}
