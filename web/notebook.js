icons.bookmark='<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/>';
icons.bin='<path d="M3 6h18M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7"/>';
icons.recent='<path d="M3 4v5h5M3 9a9 9 0 1 1 0 6m9-8v5l3 2"/>';
icons.person='<circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/>';
const pickLabel=()=>tr('Choose destination','Pilih tujuan');
const bookKey='napzo.notebook.v1';
const placeKey=p=>p.slice(2).map(n=>n.toFixed(5)).join(',');
const shortPlace=p=>[String(p[0]).slice(0,180),String(p[1]||'').slice(0,300),p[2],p[3]];
// Only distance and elapsed time are saved. Drop each GPS sample as soon as it is replaced.
let meter11=null;
let receipt13=null;
function refresh13(){
 const user=firebaseUser;
 if(!user)return Journey.apply(Journey.local());
 user.progress().then(s=>{if(firebaseUser===user)Journey.apply(s)}).catch(()=>{});
}
addEventListener('pageshow',refresh13);
addEventListener('focus',()=>{if(!state)refresh13()});
function beginMeter(){
 receipt13=null;
 meter11={start:Date.now(),last:null,meters:0,fixes:0,owner:firebaseUser?.uid}
}
function measureStep(point,accuracy){
 if(!meter11||sim||accuracy>100||!Number.isFinite(accuracy))return;
 const t=Date.now(),m=meter11,last=m.last;
 if(last){
  const elapsed=(t-last.t)/1000,d=last.point.distanceTo(point);
  if(elapsed<=0||d<Math.max(5,accuracy,last.accuracy))return;
  if(d>elapsed*[125,55,70,65,370,50,12][ride]+accuracy+last.accuracy)return;
  m.meters+=d
 }
 m.fixes++;m.last={point,accuracy,t}
}
let book, accountMode=false, busyBook=false;
function localBook(){
 try{
  const data=JSON.parse(localStorage.getItem(bookKey));
  if(Array.isArray(data?.saved)&&Array.isArray(data.history))return data
 }catch{}
 return {saved:[],history:[]}
}
function initNotebook(){
 book=localBook();
 connectAccount().catch(()=>{});
 $('edit').onclick=searchOpen;
 $('notebook').onclick=()=>openNotebook('saved');
 $('savePlace').onclick=()=>{
  if(!position||state||draw||busyBook||loginInProgress||checkingSession)return;
  if(syncState!=='ready')return openNotebook('saved');
  const place=shortPlace(dest),entry=placeKey(place);
  const existing=book.saved.find(row=>row.entry===entry);
  if(existing)return editPlace(existing);
  editPlace({entry,place,time:Date.now()},true)
 };
 window.addEventListener('storage',evt=>{
  if(!accountMode&&evt.key===bookKey){book=localBook();notebookUI()}
 });
 notebookUI()
}
function notebookUI(){
 const labels=tr(['My trips','Edit destination','Save place','Edit saved place','Close'],['Perjalanan','Ubah tujuan','Simpan tempat','Ubah tempat tersimpan','Tutup']);
 const saved=!!dest&&book?.saved.some(row=>row.entry===placeKey(dest));
 for(const [key,title] of [['notebook',labels[0]],['edit',dest?labels[1]:pickLabel()],['savePlace',saved?labels[3]:labels[2]],['dismiss',labels[4]]]){
  $(key).title=title;$(key).setAttribute('aria-label',title)
 }
 $('savePlace').hidden=!dest||!!state;
 $('savePlace').disabled=busyBook||loginInProgress||checkingSession;
 $('savePlace').classList.toggle('marked',!!saved);
 $('notebook').disabled=!!state||!!draw||busyBook;
 $('notebook').classList.toggle('synced',accountMode);
 body.classList.toggle('noGoal',!dest);
 if(!dest){
  $('destination').textContent=tr('Where to?','Mau ke mana?');
  $('area').textContent=tr('Search or tap the map','Cari tempat atau ketuk peta');
  $('reopen').querySelector('span').textContent=pickLabel()
 }
 const key=dest?'bell':'search';
 if($('start').dataset.symbol!==key){
  $('start').dataset.symbol=key;$('start').querySelector('i').innerHTML=icon(key);
  $('edit').querySelector('i').innerHTML=icon(dest?'pencil':'search')
 }
}
function exampleChooser(){
 modal('<h2>'+tr('Try a trip','Coba perjalanan')+'</h2><p>'+tr('Choose a sample destination. This demo runs without GPS.','Pilih contoh tujuan. Simulasi ini berjalan tanpa GPS.')+'</p>'+
 [0,1].map(n=>'<button class="option" id="demoCity'+n+'">'+icon('map-pin')+(n?'Semarang':'Jakarta')+' · '+homeStop(n)[0]+'</button>').join(''));
 for(const n of [0,1])$('demoCity'+n).onclick=()=>{
  $('dialog').close();target(homeStop(n));begin(true)
 }
}
let firebaseUser=null, pendingProvider, checkingSession=false, syncState='ready';
let syncVersion=0, loginInProgress=false;
function currentBookTab(){
 if(!$('dialog').open)return null;
 return $('content').querySelector('.book [data-page][aria-pressed="true"]')?.dataset.page;
}
function connectAccount(){
 if(location.protocol==='file:')return Promise.resolve(null);
 if(pendingProvider)return pendingProvider;
 checkingSession=true;
 notebookUI();
 const load=import('./firebase-account.js').then(m=>m.prepare());
 let initialCheck;
 const timeout=new Promise((_,reject)=>{
  initialCheck=setTimeout(()=>reject(Error('Session timeout')),12000)
 });
 pendingProvider=Promise.race([load,timeout]).then(provider=>{
  clearTimeout(initialCheck);
  provider.observe(applySession);
  return provider
 }).catch(error=>{
  clearTimeout(initialCheck);
  pendingProvider=null;checkingSession=false;notebookUI();
  const tab=currentBookTab();
  if(tab&&tab!=='account')openNotebook(tab);
  throw error
 });
 return pendingProvider
}
function applySession(next){
 const tab=currentBookTab();
 const switched=firebaseUser!==next;
 checkingSession=false;
 if(!switched){
  notebookUI();
  if(tab&&tab!=='account')openNotebook(tab);
  return
 }
 // Retire pending reads and remove the former account's rows before any network call.
 syncVersion++;
 firebaseUser=next;accountMode=!!next;
 Journey.apply(Journey.initial());
 refresh13();
 googleCredential='';
 book=next?{saved:[],history:[]}:localBook();
 syncState=next?'loading':'ready';
 if($('dialog').open&&$('content').querySelector('.book')){
  openNotebook(next&&loginInProgress?'saved':tab||'account')
 }
 notebookUI();
 if(next)loadAccountLists(true)
}
async function loadAccountLists(initial=false){
 const owner=firebaseUser,version=++syncVersion;
 if(!owner)return;
 syncState='loading';
 const before=currentBookTab();
 if(!initial&&before)openNotebook(before);
 let timer;
 try{
  const next=await Promise.race([owner.book(),new Promise((_,reject)=>{
   timer=setTimeout(()=>reject(Error('Sync timeout')),12000)
  })]);
  if(version!==syncVersion)return;
  book=next;syncState='ready'
 }catch{
  if(version===syncVersion)syncState='offline'
 }finally{
  clearTimeout(timer);
  if(version===syncVersion){
   const tab=currentBookTab();
   if(tab)openNotebook(tab);
   notebookUI()
  }
 }
}

function accountError(error){
 const messages={
  'auth/popup-blocked':tr('Allow pop-ups for this site and try again.','Izinkan pop-up untuk situs ini lalu coba lagi.'),
  'auth/popup-closed-by-user':tr('Sign-in cancelled.','Login dibatalkan.'),
  'auth/unauthorized-domain':tr('This domain is not yet enabled in Firebase.','Domain ini belum diizinkan di Firebase.'),
  'auth/operation-not-allowed':tr('Google sign-in is not enabled yet.','Login Google belum diaktifkan.'),
  'auth/network-request-failed':tr('Check your internet connection and try again.','Periksa koneksi internet lalu coba lagi.'),
  'permission-denied':tr('Account storage is unavailable. Check the access rules.','Penyimpanan akun tidak tersedia. Periksa aturan akses.'),
  'unavailable':tr('No connection to account storage. Try again.','Penyimpanan akun belum tersambung. Coba lagi.')
 };
 return messages[error?.code]||tr('Could not open your account. Try again or use this browser.','Akun belum bisa dibuka. Coba lagi atau gunakan mode tamu.')
}
async function offerGoogle(){
 const button=$('switchBook'),note=$('bookStatus');
 if(location.protocol==='file:')return offerLocalGoogle();
 button.disabled=true;
 button.textContent=tr('Connecting…','Menghubungkan…');
 try{
  const provider=await connectAccount();
  if(!button.isConnected)return;
  button.disabled=false;
  button.textContent=tr('Continue with Google','Masuk dengan Google');
  button.onclick=async()=>{
   if(busyBook||state||loginInProgress)return;
   loginInProgress=true;button.disabled=true;notebookUI();
   note.textContent=tr('Choose a Google account…','Pilih akun Google…');
   try{
    await provider.login(id?'id':'en')
   }catch(error){
    if(note.isConnected)note.textContent=accountError(error)
   }finally{loginInProgress=false;button.disabled=false;notebookUI()}
  }
 }catch(error){
  if(!button.isConnected)return;
  if(['localhost','127.0.0.1'].includes(location.hostname)){
   button.disabled=false;
   return offerLocalGoogle()
  }
  if(error.code==='config'){
   button.textContent=tr('Continue as guest','Lanjut sebagai tamu');
   button.onclick=()=>openNotebook('saved');
   note.textContent=tr('Google sign-in is not enabled yet. Your places and history are available in this browser.','Login Google belum aktif. Tempat dan riwayat tetap bisa dipakai di browser ini.')
  }else{
   note.textContent=tr('Could not load Google sign-in. Check your connection.','Login Google gagal dimuat. Periksa koneksi.');
   button.textContent=tr('Retry','Coba lagi');button.onclick=()=>offerGoogle()
  }
  button.disabled=false
 }
}
// The optional local Node adapter keeps its ID token in memory only.
let googleCredential='',googleScript;
async function offerLocalGoogle(){
 const button=$('switchBook');
 button.hidden=true;button.style.display='none';
 const note=$('bookStatus');
 const offline=()=>{note.textContent=tr('Account sync requires a server with Google sign-in. You can still use Saved and History here.','Sinkronisasi memerlukan server dengan login Google. Tempat tersimpan dan riwayat tetap bisa dipakai di sini.')};
 if(location.protocol==='file:')return offline();
 note.textContent=tr('Checking account access…','Memeriksa akses akun…');
 try{
  const config=await fetch('./api/account-config',{cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!config.ok)return offline();
  const {clientId,origin}=await config.json();
  if(!clientId||location.origin!==origin)return offline();
  if(!button.isConnected||!$('dialog').open)return;
  note.textContent='';
  button.textContent=tr('Continue with Google','Lanjutkan dengan Google');
  button.style.display='';button.hidden=false;
  button.onclick=async()=>{
   button.disabled=true;
   try{
    if(!googleScript)googleScript=new Promise((resolve,reject)=>{
     const script=document.createElement('script');
     script.src='https://accounts.google.com/gsi/client';script.async=true;
     script.onload=resolve;script.onerror=()=>{googleScript=null;reject(Error('load'))};
     document.head.appendChild(script)
    });
    await googleScript;
    if(!button.isConnected||!$('dialog').open)return;
    const mount=document.createElement('div');
    button.after(mount);button.style.display='none';
    window.google.accounts.id.initialize({client_id:clientId,auto_select:false,callback:async result=>{
     if(!mount.isConnected||!$('dialog').open||!result.credential)return;
     googleCredential=result.credential;
     await switchBook(true);
     if(!accountMode)googleCredential=''
    }});
    window.google.accounts.id.renderButton(mount,{type:'standard',theme:'outline',size:'large',locale:id?'id':'en'})
   }catch{button.disabled=false;note.textContent=tr('Could not load Google. Try again.','Google tidak dapat dimuat. Coba lagi.')}
  }
 }catch{offline()}
}
async function remoteBook(command){
 if(firebaseUser)return firebaseUser.book(command);
 const response=await fetch('./api/notebook',{
  method:command?'POST':'GET',credentials:'same-origin',cache:'no-store',
  headers:{Authorization:'Bearer '+googleCredential,...(command?{'Content-Type':'application/json'}:{})},redirect:'error',body:command?JSON.stringify(command):undefined,
  signal:AbortSignal.timeout(9000)
 });
 if(!response.ok)throw Error('access');
 const value=await response.json();
 if(!Array.isArray(value.saved)||!Array.isArray(value.history))throw Error('format');
 return value
}
function bookProblem(message){
 const status=$('bookStatus');
 if(status&&$('dialog').open)status.textContent=message;else tell(message,5600)
}
async function changeBook(command){
 if(checkingSession)await pendingProvider.catch(()=>{});
 if(busyBook)return false;
 const owner=firebaseUser;
 if(owner&&syncState!=='ready'){
  bookProblem(tr('Account data unavailable. Retry in My trips.','Data akun belum tersedia. Coba lagi di Perjalanan.'));
  return false
 }
 busyBook=true;notebookUI();
 try{
  if(accountMode){
   const next=await remoteBook(command);
   if(owner!==firebaseUser)return false;
   book=next
  }
  else{
   const data=localBook(),{op,category,entry,value}=command;
   let rows=data[category].filter(row=>row.entry!==entry);
   if(op==='put')rows.unshift({...value,entry});
   data[category]=op==='clear'?[]:rows.slice(0,100);
   localStorage.setItem(bookKey,JSON.stringify(data));
   book=data
  }
  if(command.category==='saved'&&command.op==='put'){
   Journey.change(owner,{saved:book.saved.length}).then(({before,after})=>{
    if(owner===firebaseUser&&after.saved>=10&&before.saved<10)tell(tr('Badge earned','Lencana baru')+' · Collector +50 XP')
   }).catch(()=>bookProblem(tr('Progress sync failed','Sinkronisasi progres gagal')))
  }
  return true
 }catch{
  bookProblem(accountMode?tr('Could not confirm sync. Check your connection and reload your trips.','Sinkronisasi belum terkonfirmasi. Periksa koneksi dan muat ulang perjalanan.'):tr('Cannot save here. Allow site storage and try again.','Gagal menyimpan. Izinkan penyimpanan situs lalu coba lagi.'));
  return false
 }finally{busyBook=false;notebookUI()}
}
function recordArrival(){
 if(!dest)return;
 const value={place:shortPlace(dest),transport:ride,trigger:kind,demo:!!sim,time:Date.now()};
 const m=meter11;meter11=null;
 if(m&&m.owner!==firebaseUser?.uid)return;
 if(m&&!sim&&kind!==5){
  value.seconds=Math.max(0,Math.round((value.time-m.start)/1000));
  if(m.fixes>=2)value.meters=Math.round(m.meters);
  const cityName=dest.city||[jakarta,semarang,elsewhere].map((group,i)=>{
   const place=group.find(p=>p[2]===dest[2]&&p[3]===dest[3]);
   return place&&(['Jakarta','Semarang'][i]||place[1].split(',')[0])
  }).find(Boolean);
  if(cityName)value.city=cityName.slice(0,90)
 }
 const owner=firebaseUser,phones=mode!==1&&sound12.headphones();
 if(backupFired)value.backup=true;
 const saved=changeBook({op:'put',category:'history',entry:globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),value});
 receipt13={value,owner,result:saved.then(ok=>{
   if(!Journey.valid(value))return {};
   if(!ok||owner!==firebaseUser)return {failed:true};
   return Journey.change(owner,{row:value,phones});
 }).catch(()=>({failed:true}))}
}
async function showReceipt13(demo){
 const ticket=receipt13;
 if(!ticket)return;
 const {before,after,failed}=await ticket.result;
 if(ticket!==receipt13||ticket.owner!==firebaseUser||state||$('dialog').open)return;
 const row=ticket.value;
 const points=after?Journey.xp(after)-Journey.xp(before):0;
 const fresh=after?Journey.earned(after).filter(i=>!Journey.earned(before).includes(i)):[];
 const up=after&&Journey.level(after)>Journey.level(before);
 const unlock=up?Journey.rewards.filter(r=>r.at>Journey.level(before)&&r.at<=Journey.level(after)):[];
 const heading=demo?tr('Simulation complete','Simulasi selesai'):up?tr('Level up!','Naik level!')+' '+Journey.level(after):fresh.length?tr('New badge!','Lencana baru!'):tr('Alarm stopped','Alarm berhenti');
 const details=typeof row.seconds==='number'?(row.meters==null?'':(row.meters/1000).toLocaleString(id?'id-ID':'en-GB',{maximumFractionDigits:2})+' km · ')+Math.floor(row.seconds/60)+tr(' min ',' mnt ')+row.seconds%60+tr(' s · ',' dtk · '):'';
 const note=failed?tr('XP could not be saved. Check your connection.','XP gagal disimpan. Periksa koneksi.'):demo?tr('Practice trips earn no XP.','Simulasi tidak menambah XP.'):!points?tr('XP requires a new GPS trip of at least 25 m and 10 s.','XP memerlukan perjalanan GPS baru minimal 25 m dan 10 detik.'):'';
 modal('<div class="receipt13"><div class="party13 '+(up||fresh.length?'jump13':'')+'">'+owl('cheer')+'</div><h2>'+heading+'</h2><strong>'+details+'+'+points+' XP</strong><p>'+note+fresh.map(i=>Journey.badges[i][0]).join(' · ')+'</p>'+(unlock.length?'<p>'+tr('Unlocked','Terbuka')+' · '+[...new Set(unlock.map(i=>i.name))].join(', ')+'</p>':'')+'<a href="profile.html">'+tr('My progress','Progres saya')+' →</a><button class="primary" id="done13">'+tr('Done','Selesai')+'</button></div>');
 $('done13').onclick=()=>$('dialog').close()
}
const bookText=()=>tr({saved:'Saved',history:'History',account:'Account',title:'My trips',remove:'Remove',cancel:'Cancel',save:'Save',device:'This browser',cloud:'Account'},{saved:'Tersimpan',history:'Riwayat',account:'Akun',title:'Perjalanan',remove:'Hapus',cancel:'Batal',save:'Simpan',device:'Browser ini',cloud:'Akun'});
function bookPage(tab,html){
 const labels=bookText();
 modal('<div class="book"><h2>'+labels.title+'</h2><nav aria-label="'+labels.title+'">'+['saved','history','account'].map(k=>'<button data-page="'+k+'" aria-pressed="'+(k===tab)+'">'+labels[k]+'</button>').join('')+'</nav>'+html+'<p role="status" id="bookStatus"></p></div>');
 for(const btn of $('content').querySelectorAll('[data-page]'))btn.onclick=()=>openNotebook(btn.dataset.page)
}
async function switchBook(useAccount){
 if(busyBook)return;
 busyBook=true;
 const btn=$('switchBook');
 btn.disabled=true;
 $('bookStatus').textContent=tr('Loading…','Memuat…');
 try{
  if(firebaseUser){
   if(useAccount)return await loadAccountLists();
   await firebaseUser.logout();
   return
  }
  book=useAccount?await remoteBook():localBook();
  accountMode=useAccount;
  if(!useAccount){googleCredential='';window.google?.accounts?.id?.disableAutoSelect()}
  if(btn.isConnected&&$('dialog').open)openNotebook('saved')
 }catch{
  bookProblem(tr('Account access unavailable. Sign in with Google again, or continue in this browser.','Akun belum tersedia. Masuk lagi dengan Google, atau lanjutkan di browser ini.'))
 }finally{
  busyBook=false;btn.disabled=false;notebookUI()
 }
}
function syncMessage(){
 return syncState==='offline'?tr('Could not load your trips. Check your connection.','Perjalanan belum termuat. Periksa koneksi.'):tr('Loading your trips…','Memuat perjalanan…')
}
function openNotebook(tab){
 if(state||draw)return;
 if(!accountMode)book=localBook();
 closeSearch();
 const words=bookText();
 if(tab==='account'){
  const device=tr('Guest places and history stay in this browser. Sign in to open your separate account list.','Tempat dan riwayat tamu tetap di browser ini. Masuk untuk membuka daftar akunmu.');
  const cloud=tr('New saves and alarm history sync to your signed-in account. Your GPS trail stays off the list.','Tempat baru dan riwayat alarm disinkronkan ke akunmu. Jejak GPS tidak ikut disimpan.');
  const info=accountMode&&!firebaseUser?tr('This local session ends on reload.','Sesi lokal ini berakhir saat halaman dimuat ulang.'):tr('You stay signed in on this browser. Sign out when you finish on a shared device.','Kamu tetap masuk di browser ini. Keluar setelah selesai jika perangkat dipakai bersama.');
  bookPage(tab,'<div class="bookIntro"><i>'+icon('person')+'</i><h3>'+(accountMode?tr('Using your account','Menggunakan akun'):tr('Saved on this device','Tersimpan di perangkat ini'))+'</h3><p>'+(accountMode?cloud:device)+'</p><p>'+info+'</p><button class="primary" id="switchBook">'+(accountMode?tr('Use this browser','Gunakan browser ini'):tr('Continue with Google','Lanjutkan dengan Google'))+'</button></div>');
  const profile=document.createElement('a');
  profile.href='profile.html';profile.className='bookProfile';
  profile.textContent=tr('Profile & people','Profil dan teman')+' →';
  $('bookStatus').before(profile);
  if(!accountMode)return offerGoogle();
  if(firebaseUser){
   $('content').querySelector('.bookIntro h3').textContent=firebaseUser.label;
   $('switchBook').textContent=tr('Sign out','Keluar')
  }
  $('switchBook').onclick=()=>switchBook(false);
  if(accountMode){
   const reload=document.createElement('button');
   reload.className='bookReload';
   reload.textContent=tr('Refresh account data','Muat ulang data akun');
   reload.disabled=syncState==='loading';
   if(syncState!=='ready')$('bookStatus').textContent=syncMessage();
   reload.onclick=()=>switchBook(true);
   $('switchBook').after(reload)
  }
  return
 }
 if(checkingSession||syncState!=='ready'){
  bookPage(tab,'<div class="bookIntro"><p>'+syncMessage()+'</p></div>');
  if(syncState==='offline'){
   const retry=document.createElement('button');
   retry.className='bookReload';retry.textContent=tr('Retry','Coba lagi');
   retry.onclick=()=>loadAccountLists();$('bookStatus').before(retry)
  }
  return
 }
 const rows=book[tab],history=tab==='history';
 const empty=history?tr('No alarms yet','Belum ada alarm'):tr('Save a frequent stop','Simpan tujuan favorit');
 const help=history?tr('Trips appear here when an alarm rings. Simulations are marked separately.','Perjalanan muncul saat alarm berbunyi. Simulasi ditandai khusus.'):tr('Choose a place, then tap the bookmark beside its name.','Pilih tempat, lalu ketuk ikon penanda di samping namanya.');
 const label=history?tr('Clear history','Hapus riwayat'):tr('Find a place','Cari tempat');
 bookPage(tab,'<div class="bookTools"><span>'+(accountMode?words.cloud:words.device)+' · '+rows.length+'/100</span>'+(rows.length?'<button id="bookAction">'+label+'</button>':'')+'</div>'+
 (rows.length?'<div id="bookRows"></div>':'<div class="bookIntro"><i>'+icon(history?'recent':'bookmark')+'</i><h3>'+empty+'</h3><p>'+help+'</p><button class="primary" id="bookAction">'+(history?tr('Back to map','Kembali ke peta'):label)+'</button></div>'));
 $('bookAction').onclick=()=>{
  if(history&&rows.length)return confirmRemove(tab);
  $('dialog').close();if(!history)searchOpen()
 };
 for(const item of rows){
  const node=document.createElement('div');
  node.className='bookLine';
  const [name,area,lat,lng]=item.place;
  const date=new Date(item.time).toLocaleString(id?'id-ID':'en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const trigger=['Radius',tr('Route','Rute'),'ETA',tr('Stops','Halte'),'Smart',tr('Time','Waktu')][item.trigger];
  const detail=history?[item.demo?tr('Demo','Simulasi'):'',names()[item.transport],trigger].filter(Boolean).join(' · '):area||lat.toFixed(4)+', '+lng.toFixed(4);
  node.innerHTML='<button class="usePlace"><i>'+icon(history?vehicles[item.transport]:'map-pin')+'</i><span><strong>'+quote9(name)+'</strong><small>'+quote9(detail)+'</small>'+(history?'<small>'+quote9(date)+'</small>':'')+'</span></button><button class="bookEdit"><i>'+icon(history?'bin':'pencil')+'</i></button>';
  const use=node.firstElementChild,edit=node.lastElementChild;
  use.title=tr('Use destination','Pakai tujuan');
  use.onclick=()=>{
   if(state||draw||busyBook)return;
   $('dialog').close();$('search').value='';fold(false);target(item.place)
  };
  edit.setAttribute('aria-label',(history?words.remove:tr('Edit','Ubah'))+' '+name);
  edit.onclick=()=>history?confirmRemove(tab,item):editPlace(item);
  $('bookRows').append(node)
 }
}
function editPlace(item,adding=false){
 const words=bookText(),[name,area,lat,lng]=item.place;
 const title=adding?tr('Save place','Simpan tempat'):tr('Edit place','Ubah tempat');
 modal('<form id="placeForm" class="book"><h2>'+title+'</h2><label for="placeName">'+tr('Name','Nama')+'</label><input id="placeName" maxlength="90" required autocomplete="off"><p>'+quote9(area||lat.toFixed(5)+', '+lng.toFixed(5))+'</p><div class="bookTools"><span>'+(accountMode?words.cloud:words.device)+'</span>'+(!adding?'<button type="button" id="deletePlace">'+words.remove+'</button>':'')+'</div><button class="primary">'+words.save+'</button><p role="status" id="bookStatus"></p></form>');
 const field=$('placeName'),form=$('placeForm');
 field.value=name.slice(0,90);field.focus();field.select();
 if(!adding)$('deletePlace').onclick=()=>confirmRemove('saved',item);
 form.onsubmit=async event=>{
  event.preventDefault();
  if(!field.value.trim()){bookProblem(tr('Enter a name.','Masukkan nama.'));field.focus();return}
  const value={...item,place:[field.value.trim(),area,lat,lng]};
  if(await changeBook({op:'put',category:'saved',entry:item.entry,value})&&form.isConnected&&$('dialog').open){
   $('dialog').close();tell(tr('Saved to My trips','Disimpan di Perjalanan'))
  }
 }
}
function confirmRemove(category,item){
 const words=bookText();
 const title=item?tr('Remove entry?','Hapus entri?'):tr('Clear history?','Hapus riwayat?');
 bookPage(category,'<h3>'+title+'</h3><p>'+quote9(item?.place[0]||tr('All alarm records in this list will be removed. Saved places stay intact.','Semua riwayat alarm di daftar ini akan dihapus. Tempat tersimpan tetap ada.'))+'</p><div class="bookTools"><button id="backBook">'+words.cancel+'</button><button id="confirmBook">'+words.remove+'</button></div>');
 $('backBook').onclick=()=>openNotebook(category);
 const confirm=$('confirmBook');
 confirm.onclick=async()=>{
  if(await changeBook({op:item?'delete':'clear',category,entry:item?.entry})&&confirm.isConnected&&$('dialog').open)openNotebook(category)
 }
}
