import { prepare } from "./firebase-account.js?v=13.2";
import { bars, totals } from "./social-store.mjs";
const $ = (id) => document.getElementById(id);
const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const id = read("ticket.id") === "1",
  t = (a, b) => (id ? b : a),
  locale = id ? "id-ID" : "en-GB";
document.documentElement.lang = id ? "id" : "en";
document.documentElement.classList.toggle(
  "light",
  read("ticket.theme") === "day",
);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const {decorate, overview, collection, visitor}=await import('./collection.mjs?v=13.2');
let progress13, fullInventory=false;
async function save13(cmd,el){
  const v=version;
  el.disabled=true;
  try {
    const {after}=await Journey.change(session,cmd);
    if(v!==version)return;
    if('choice' in cmd&&Journey.rewards[cmd.choice].type==='tone'){
      try{localStorage.removeItem('napzo.v13.standardTone')}catch{}
    }
    progress13=after;
    style13();
    collection(target(),after,view,save13,fullInventory);
    const attr='pin' in cmd?'pin':'item';
    document.querySelector('[data-'+attr+'="'+(cmd.pin??cmd.choice)+'"]')?.focus({preventScroll:true});
    notice('');
  } catch(e){
    el.disabled=false;
    if(v!==version)return;
    notice(e.message==='full'?t('Unpin one badge first.','Lepas satu lencana dulu.'):t('Could not save. Try again.','Gagal menyimpan. Coba lagi.'));
    $('notice').scrollIntoView({block:'nearest'});
  }
}
function style13(){
  const s=progress13||Journey.initial();
  Journey.apply(s);
  decorate(document.querySelector('.ticket'),s);
}
const titles = {
  badges:t('Badges','Lencana'),
  rewards:t('Rewards','Hadiah'),
  home: t("My profile", "Profil saya"),
  find: t("Find people", "Cari teman"),
  links: t("Connections", "Relasi"),
  edit: t("Edit profile", "Edit profil"),
  requests: t("Requests", "Permintaan"),
  following: t("Following", "Mengikuti"),
  followers: t("Followers", "Pengikut"),
  blocks: t("Blocked", "Diblokir"),
};
const modes = {
  private: t("Private", "Privat"),
  followers: t("Followers only", "Hanya pengikut"),
  public: t("Public", "Publik"),
};
const names = t(
  ["Train", "Bus", "Car", "Motorbike", "Plane", "Ship", "Walk"],
  ["Kereta", "Bus", "Mobil", "Motor", "Pesawat", "Kapal", "Jalan kaki"],
);
const track = `<svg class="track" aria-hidden="true" viewBox="0 0 274 98">
<circle cx="220" cy="28" r="13" fill="#ffcf83"/><path fill="#31294b" d="M207 22h13a4 4 0 0 1 0 8h-20z"/>
<path d="M5 28h2m84-15h2m60 21h3m-27-17h1m122 9h2M29 15h6m-3-3v6m154 3h5m-2-3v6" stroke="#fff7df" stroke-linecap="round"/>
<path fill="#5a4c80" d="M0 66L36 38l18 13 41-23 30 21 38-9 33 16 44-8 34-21v71H0Z"/>
<path d="M0 75q44-35 103-15t171-5v44H0" fill="#272139"/>
<path d="M0 79h274M95 79V24m-6 3h28m116 52V28m-5 2h24M0 31q39 14 108-4 61 17 135 3l31 6" stroke="#b59fc9" fill="none"/>
<path fill="#ede3ff" d="M-4 52h139q19 0 24 21H0Z"/><path stroke="#8447c8" stroke-width="5" d="M0 69h157"/>
<path stroke="#ffca73" stroke-width="7" stroke-dasharray="10 4" d="M6 60h129"/><path fill="#31294b" d="M136 56h10l8 8h-15z"/>
<path stroke="#151123" stroke-width="4" stroke-dasharray="13 17" d="M0 75h156"/><path stroke="#9387b1" d="M0 78h274"/>
</svg>`;
let session,
  provider,
  api,
  own,
  stats,
  historyRows = [],
  network,
  version = 0,
  range = "week",
  queryText = "",
  visited;
const label = () => own?.name || session?.name || t("Guest", "Tamu");
const avatar = (p, name) =>
  /^https:\/\/lh[0-9]\.googleusercontent\.com\//.test(p?.photo || "")
    ? '<img class="avatar" alt="" referrerpolicy="no-referrer" src="' +
      esc(p.photo) +
      '">'
    : '<span class="avatar" aria-hidden="true">' +
      esc(Array.from(name || "?")[0].toUpperCase()) +
      "</span>";
const link = (key, active) =>
  '<a href="#' +
  key +
  '" ' +
  (active ? 'aria-current="page"' : "") +
  ">" +
  titles[key] +
  "</a>";
const action = (cmd, text, u = "", cls = "secondary") =>
  '<button type="button" class="' +
  cls +
  '" data-do="' +
  cmd +
  '" data-uid="' +
  esc(u) +
  '">' +
  text +
  "</button>";
const go = (key, text) =>
  '<a class="secondary" href="#' + key + '">' + text + "</a>";
const target = () => location.hash.slice(1) || "home";
function shell() {
  const k = target(),
    base = ["followers", "following", "requests", "blocks"].includes(k)
      ? "links"
      : k.startsWith("@")
        ? "find"
        : k === "edit"
          ? "home"
          : k;
  $("tools").innerHTML =
    '<a href="app.html#saved">' +
    t("My trips", "Perjalanan") +
    '</a><a class="secondary" href="app.html">' +
    t("Map", "Peta") +
    " ↗</a>";
  const note = own
    ? "<small>" +
      modes[own.mode] +
      "</small><small>" +
      t("Joined ", "Bergabung ") +
      own.since
        .toDate()
        .toLocaleDateString(locale, { month: "short", year: "numeric" }) +
      "</small>"
    : "<small>" +
      t("Only you can see this", "Hanya kamu yang bisa melihat") +
      "</small>";
  $("rail").innerHTML =
    '<div class="ticket">' +
    track +
    avatar(own || session, label()) +
    "<h2>" +
    esc(label()) +
    "</h2><small>" +
    (own ? "@" + esc(own.handle) : t("Private profile", "Profil privat")) +
    "</small>" +
    (own?.bio ? "<p>" + esc(own.bio) + "</p>" : "") +
    '<div class="stub">' +
    note +
    "</div></div><nav>" +
    ["home", "badges", "rewards", "find", "links"].map((x) => link(x, x === base)).join("") +
    (session ? action("logout", t("Sign out", "Keluar"), "", "") : "") +
    "</nav>";
}
function view(html) {
  $("view").innerHTML = html;
  $("view").setAttribute("aria-busy", "false");
  if (version > 1) $("view").focus({ preventScroll: true });
}
function notice(msg) {
  $("notice").textContent = msg;
}
function problem(e) {
  if (e.message === "taken")
    return t(
      "Username taken. Pick another one.",
      "Username sudah dipakai. Pilih yang lain.",
    );
  if (e.message === "invalid")
    return t(
      "Check the username and display name.",
      "Cek username dan nama tampilan.",
    );
  if (e.code === "auth/popup-closed-by-user")
    return t("Sign-in cancelled.", "Login dibatalkan.");
  if (e.code === "permission-denied")
    return t(
      "Access denied. Check profile privacy or sign in again.",
      "Akses ditolak. Cek privasi profil atau masuk lagi.",
    );
  if (["unavailable", "deadline-exceeded", "auth/network-request-failed"].includes(e.code))
    return t(
      "Could not connect. Check your connection and try again.",
      "Gagal tersambung. Periksa koneksi dan coba lagi.",
    );
  return t(
    "Could not load the profile. Try again.",
    "Profil gagal dimuat. Coba lagi.",
  );
}
function fail(e) {
  view(
    "<h1>" +
      t("Profile unavailable", "Profil belum tersedia") +
      "</h1><p>" +
      problem(e) +
      '</p><div class="actions">' +
      action("retry", t("Retry", "Coba lagi")) +
      '<a href="app.html#account">' +
      t("Account", "Akun") +
      "</a></div>",
  );
}
const km = (n) =>
  (n / 1000).toLocaleString(locale, { maximumFractionDigits: 2 });
function fields(s) {
  return [
    [t("Distance", "Jarak"), s.measured ? km(s.meters) + " km" : "—"],
    [t("Trips", "Perjalanan"), s.trips],
    [t("Alarms", "Alarm"), s.count],
    [
      t("Duration", "Durasi"),
      s.timed
        ? Math.floor(s.seconds / 3600) +
          " " +
          t("h", "j") +
          " " +
          Math.floor((s.seconds % 3600) / 60) +
          " " +
          t("min", "mnt")
        : "—",
    ],
    [t("Longest trip", "Terjauh"), s.measured ? km(s.longest) + " km" : "—"],
    [t("Cities identified", "Kota teridentifikasi"), s.cities || "—"],
    [t("Most used", "Sering dipakai"), names[s.favorite] || "—"],
  ];
}
function summary(s) {
  const all = fields(s);
  return (
    '<div class="hero"><div class="sub">' +
    t("Estimated distance", "Perkiraan jarak") +
    '</div><div class="value">' +
    (s.measured ? km(s.meters) : s.trips ? "—" : "0") +
    " <span>km</span></div></div><dl>" +
    all
      .slice(1)
      .map(
        ([key, value]) =>
          "<div><dt>" + key + "</dt><dd>" + esc(value) + "</dd></div>",
      )
      .join("") +
    "</dl>"
  );
}
function chart() {
  const bins = bars(historyRows, range),
    max = Math.max(1, ...bins.map((x) => x.count));
  if (!bins.some((x) => x.count)) {
    const line = stats.trips
      ? t(
          "No trips in this period. Try a longer range.",
          "Belum ada perjalanan di periode ini. Coba rentang lain.",
        )
      : t(
          "Your first GPS trip will appear here when the alarm rings. Simulations stay in History.",
          "Perjalanan GPS pertamamu akan muncul di sini saat alarm berbunyi. Simulasi hanya muncul di Riwayat.",
        );
    $("chart").innerHTML =
      '<div class="noTrips"><span aria-hidden="true"></span><div><p>' +
      line +
      '</p><a href="app.html">' +
      t("Choose a destination", "Pilih tujuan") +
      " →</a></div></div>";
    return;
  }
  const dateLabel = (date) =>
    date.toLocaleDateString(
      locale,
      range === "year"
        ? { month: "short" }
        : range === "week"
          ? { weekday: "short" }
          : { day: "numeric" },
    );
  $("chart").innerHTML =
    '<div class="plot">' +
    bins
      .map(({ date, count }, i) => {
        const label = dateLabel(date),
          shown =
            range === "month"
              ? i % 5 === 0
              : range === "year"
                ? i % 2 === 0
                : true;
        return (
          '<div class="column" title="' +
          label +
          " · " +
          count +
          '" aria-label="' +
          label +
          " · " +
          count +
          '"><div class="bar" style="height:' +
          (count / max) * 80 +
          '%"><b>' +
          (count || "") +
          "</b></div><span>" +
          (shown ? label : "") +
          "</span></div>"
        );
      })
      .join("") +
    "</div><small>" +
    t("Trips in this period", "Perjalanan periode ini") +
    " · " +
    bins.reduce((n, v) => n + v.count, 0) +
    "</small>";
}
function home() {
  const following =
      network?.outgoing.filter((r) => r.state === "accepted").length || 0,
    followers =
      network?.incoming.filter((r) => r.state === "accepted").length || 0;
  const intro = session
    ? go("edit", own ? titles.edit : t("Create profile", "Buat profil"))
    : action(
        "login",
        t("Continue with Google", "Masuk dengan Google"),
        "",
        "primary",
      );
  const links = own
    ? '<div class="actions"><a href="#followers">' +
      followers +
      " " +
      titles.followers +
      '</a><a href="#following">' +
      following +
      " " +
      titles.following +
      "</a>" +
      (own.mode !== "private"
        ? action("share", t("Share profile", "Bagikan profil"), "", "")
        : "") +
      "</div>"
    : "<p>" +
      t(
        "Set up a username to connect with friends. Your travel history stays private.",
        "Detail perjalanan tetap privat. Buat username untuk terhubung dengan teman.",
      ) +
      "</p>";
  view(
    '<div class="split"><h1>' +
      titles.home +
      "</h1>" +
      intro +
      "</div>" +
      links +
      overview(progress13,session,fullInventory) + summary(stats) +
      '<div class="split"><h2>' +
      t("Trip activity", "Aktivitas perjalanan") +
      '</h2><select id="range" aria-label="' +
      t("Period", "Periode") +
      '">' +
      ["week", "month", "year"]
        .map(
          (v, i) =>
            '<option value="' +
            v +
            '" ' +
            (range === v ? "selected" : "") +
            ">" +
            t(
              ["Last 7 days", "This month", "This year"],
              ["7 hari terakhir", "Bulan ini", "Tahun ini"],
            )[i] +
            "</option>",
        )
        .join("") +
      '</select></div><div id="chart"></div><details><summary>' +
      t("How totals work", "Cara menghitung statistik") +
      "</summary><p>" +
      t(
        "Based on your latest 100 history entries. Simulations are excluded. Time-only alarms count as alarms only. Distance uses GPS fixes until the first ring. Duration and distance may be missing on older trips. Cities come from identified destinations. Removing history changes these totals.",
        "Dari 100 entri riwayat terbaru, tanpa simulasi. Alarm waktu hanya menambah jumlah alarm. Jarak dihitung dari GPS sampai alarm pertama berbunyi. Jarak dan durasi perjalanan lama mungkin belum tersedia. Kota diambil dari tujuan yang dikenali. Menghapus riwayat mengubah statistik.",
      ) +
      "</p></details>",
  );
  chart();
  $("range").onchange = (e) => {
    range = e.target.value;
    chart();
  };
}
function edit() {
  view(
    "<h1>" +
      (own ? titles.edit : t("Create profile", "Buat profil")) +
      '</h1><form id="editor">' +
      '<label for="name">' +
      t("Display name", "Nama tampilan") +
      '</label><input id="name" maxlength="45" required value="' +
      esc(own?.name || session.name.slice(0, 45)) +
      '">' +
      '<label for="handle">Username</label><input id="handle" required pattern="[A-Za-z0-9_]{3,24}" maxlength="24" autocapitalize="none" value="' +
      esc(own?.handle) +
      '" aria-describedby="hint"><small id="hint">' +
      t(
        "3–24 letters, numbers or underscores. Changing it changes your link.",
        "3–24 huruf, angka, atau garis bawah. Link berubah jika username diganti.",
      ) +
      "</small>" +
      '<label for="bio">Bio</label><textarea id="bio" maxlength="180">' +
      esc(own?.bio) +
      "</textarea>" +
      (session.photo
        ? '<label><input id="photo" type="checkbox" ' +
          (own?.photo ? "checked" : "") +
          "> " +
          t("Show my Google photo", "Tampilkan foto Google saya") +
          "</label>"
        : "") +
      '<label for="mode">' +
      t("Profile visibility", "Visibilitas profil") +
      '</label><select id="mode">' +
      Object.entries(modes)
        .map(
          ([k, v]) =>
            '<option value="' +
            k +
            '" ' +
            (own?.mode === k ? "selected" : "") +
            ">" +
            v +
            "</option>",
        )
        .join("") +
      '</select><p id="privacy"></p><small>' +
      t(
        "Email, saved places, trip details and GPS positions stay private.",
        "Email, tempat tersimpan, detail riwayat dan posisi GPS tetap privat.",
      ) +
      '</small><div class="actions"><button class="primary">' +
      t("Save profile", "Simpan profil") +
      "</button>" +
      go("home", t("Cancel", "Batal")) +
      "</div></form>",
  );
  $("mode").onchange = () => {
    $("privacy").textContent = {
      private: t(
        "Hidden from search. Only you can see your profile. Existing connections are kept.",
        "Tersembunyi dari pencarian. Hanya kamu yang melihat profil. Relasi lama tetap tersimpan.",
      ),
      followers: t(
        "Signed-in users can find your name and username. Only approved followers see your profile and totals.",
        "Pengguna yang masuk bisa mencari nama dan username. Hanya pengikut yang disetujui bisa melihat profil dan statistik.",
      ),
      public: t(
        "All signed-in users can find you and see your profile and totals.",
        "Semua pengguna yang masuk bisa mencari dan melihat profil serta statistikmu.",
      ),
    }[$("mode").value];
  };
  $("mode").onchange();
  $("editor").onsubmit = (e) => {
    e.preventDefault();
    run(e.submitter, async () => {
      await api.save({
        name: $("name").value,
        handle: $("handle").value,
        bio: $("bio").value,
        photo: $("photo")?.checked ? session.photo : "",
        mode: $("mode").value,
      });
      location.hash = "home";
    });
  };
}
const loginPanel = () =>
  "<h1>" +
  t("Connect with friends", "Terhubung dengan teman") +
  "</h1><p>" +
  t(
    "Sign in to see profiles. You can still use the map as a guest.",
    "Masuk untuk melihat profil. Peta tetap bisa dipakai sebagai tamu.",
  ) +
  "</p>" +
  action(
    "login",
    t("Continue with Google", "Masuk dengan Google"),
    "",
    "primary",
  );
function find() {
  view(
    "<h1>" +
      titles.find +
      '</h1><form class="search" id="searchPeople"><input aria-label="' +
      t("Name or username", "Nama atau username") +
      '" placeholder="' +
      t("Name or @username", "Nama atau @username") +
      '" type="search" required minlength="2" maxlength="45" value="' +
      esc(queryText) +
      '"><button class="primary">' +
      t("Search", "Cari") +
      '</button></form><div id="matches"><p>' +
      t(
        "Enter at least two characters. Private profiles are hidden.",
        "Masukkan minimal dua karakter. Profil privat disembunyikan.",
      ) +
      "</p></div>",
  );
  $("searchPeople").onsubmit = (e) => {
    e.preventDefault();
    run(e.submitter, async () => {
      queryText = e.target.querySelector("input").value.trim();
      const box = $("matches"),
        results = await api.search(queryText);
      const people = results.filter(
        (p) => !network.blocks.some((b) => b.b === p.id),
      );
      box.innerHTML =
        people.map((p) => row(p, "")).join("") ||
        "<p>" +
          t(
            "No matches. Try another spelling.",
            "Tidak ditemukan. Coba ejaan lain.",
          ) +
          "</p>";
    });
  };
}
function row(p, actions, fallback = t("Private profile", "Profil privat")) {
  return (
    '<div class="row"><div>' +
    (p
      ? '<a href="#@' +
        encodeURIComponent(p.handle) +
        '">' +
        esc(p.name) +
        "<small>@" +
        esc(p.handle) +
        "</small></a>"
      : "<span>" + esc(fallback) + "</span>") +
    '</div><div class="actions">' +
    actions +
    "</div></div>"
  );
}
async function connections(k, v) {
  const keys = ["followers", "following", "requests", "blocks"];
  const current = k === "links" ? "followers" : k;
  const items = [
    network.incoming.filter((x) => x.state === "accepted"),
    network.outgoing,
    network.incoming.filter((x) => x.state === "pending"),
    network.blocks,
  ];
  const data = items[keys.indexOf(current)];
  view(
    "<h1>" +
      titles.links +
      '</h1><div class="tabs">' +
      keys
        .map(
          (x, i) =>
            '<a href="#' +
            x +
            '" ' +
            (current === x ? 'aria-current="page"' : "") +
            ">" +
            titles[x] +
            " (" +
            items[i].length +
            ")</a>",
        )
        .join("") +
      '</div><div id="rows"></div>',
  );
  const list = $("rows");
  if (!data.length) {
    list.innerHTML =
      "<p>" +
      t("Nothing here yet.", "Belum ada entri.") +
      "</p>" +
      go("find", titles.find);
    return;
  }
  let i = 0;
  async function page() {
    const batch = data.slice(i, i + 12);
    i += 12;
    const html = await Promise.all(
      batch.map(async (x) => {
        const other = x.a === session.uid ? x.b : x.a;
        let entry;
        if (current !== "blocks")
          entry = await api.get("directory", other).catch(() => null);
        const controls = {
          followers: action("remove", t("Remove", "Hapus"), other),
          following: action(
            "unfollow",
            x.state === "pending"
              ? t("Cancel request", "Batalkan permintaan")
              : t("Unfollow", "Berhenti ikuti"),
            other,
          ),
          requests:
            action("approve", t("Accept", "Terima"), other, "primary") +
            action("remove", t("Decline", "Tolak"), other),
          blocks: action("unblock", t("Unblock", "Buka blokir"), other),
        };
        return row(
          entry,
          controls[current],
          current === "blocks"
            ? t("Blocked account", "Akun diblokir") + " · " + other.slice(-6)
            : undefined,
        );
      }),
    );
    if (v !== version) return;
    list.insertAdjacentHTML("beforeend", html.join(""));
    if (i < data.length) {
      const next = document.createElement("button");
      next.textContent = t("More", "Lainnya");
      list.append(next);
      next.onclick = () => {
        next.remove();
        page().catch((e) => notice(problem(e)));
      };
    }
  }
  await page();
}
async function person(handle, v) {
  if (own?.handle === handle) {
    location.hash = "home";
    return;
  }
  const entry = (await api.search("@" + handle)).find(
    (p) => p.handle === handle,
  );
  if (v !== version) return;
  if (!entry || network.blocks.some((x) => x.b === entry.id))
    return view(
      "<h1>" +
        t("Profile not found", "Profil tidak ditemukan") +
        "</h1>" +
        go("find", titles.find),
    );
  const u = entry.id,
    following = network.outgoing.find((x) => x.b === u);
  let p, other, card;
  try {
    p = await api.get("people", u);
    other = await api.get("metrics", u);
    if(p)card=await session.progress(null,u).catch(()=>null);
  } catch (e) {
    if (e.code !== "permission-denied") throw e;
  }
  if (v !== version) return;
  visited = { u, other };
  const follow = following
    ? action(
        "unfollow",
        following.state === "accepted"
          ? t("Unfollow", "Berhenti ikuti")
          : t("Cancel request", "Batalkan permintaan"),
        u,
      )
    : own && own.mode !== "private"
      ? action(
          "follow",
          entry.mode === "public"
            ? t("Follow", "Ikuti")
            : t("Request to follow", "Minta mengikuti"),
          u,
          "primary",
        )
      : go(
          "edit",
          t(
            "Make profile discoverable to follow",
            "Aktifkan pencarian profil untuk mengikuti",
          ),
        );
  view(
    link("find", false) +
      '<div class="who">' +
      avatar(p, entry.name) +
      "<div><h1>" +
      esc(entry.name) +
      "</h1><small>@" +
      esc(entry.handle) +
      "</small></div></div><p>" +
      esc(p?.bio) +
      '</p><div class="actions">' +
      follow +
      (other ? action("compare", t("Compare", "Bandingkan"), u) : "") +
      "</div>" +
      visitor(card) + (p
        ? other
          ? summary(other)
          : "<p>" + t("No activity yet.", "Belum ada aktivitas.") + "</p>"
        : "<p>" +
          t(
            "Only approved followers can view this profile.",
            "Hanya pengikut yang disetujui bisa melihat profil ini.",
          ) +
          "</p>") +
      '<div id="comparison"></div><div class="actions">' +
      action("block", t("Block", "Blokir"), u, "") +
      action("report", t("Report", "Laporkan"), u, "") +
      "</div>",
  );
  if(card)decorate(document.querySelector(".who"),card);
}
async function render() {
  const v = ++version,
    k = target(),
    s = session;
  notice("");
  visited = null;
  fullInventory=false;
  $("preview13").close();
  $("confirm").close();
  $("view").textContent = t("Loading…", "Memuat…");
  $("view").setAttribute("aria-busy", "true");
  $("rail").replaceChildren();
  try {
    if (!s) {
      let rows = [];
      try {
        rows = JSON.parse(read("napzo.notebook.v1"))?.history || [];
      } catch {}
      historyRows = Array.isArray(rows) ? rows : [];
      stats = totals(historyRows);
      progress13=Journey.local();
      shell();
      style13();
      if(collection(k,progress13,view,save13,fullInventory))return;
      return k === "home" ? home() : view(loginPanel());
    }
    const db = await s.social();
    if (v !== version) return;
    const [profile, links, ledger, access] = await Promise.all([
      db.get("people", s.uid),
      db.connections(),
      s.progress().catch(() => null),
      ["home","rewards"].includes(k) && s.inventoryAccess
        ? s.inventoryAccess().catch(() => false) : false,
    ]);
    if (v !== version) return;
    api = db;
    own = profile;
    network = links;
    progress13=ledger;
    fullInventory=access===true;
    shell();
    style13();
    if(collection(k,progress13,view,save13,fullInventory))return;
    if (k === "edit") return edit();
    if (k === "find") return find();
    if (["links", "requests", "following", "followers", "blocks"].includes(k))
      return await connections(k, v);
    const value = await db.metrics();
    if (v !== version) return;
    historyRows = value.history;
    stats = value.summary;
    if (/^@[a-z0-9_]{3,24}$/.test(k)) return await person(k.slice(1), v);
    home();
  } catch (e) {
    if (v === version) fail(e);
  }
}
async function run(button, fn) {
  if (button?.disabled) return;
  if (button) button.disabled = true;
  const v = version;
  notice("");
  try {
    await fn();
  } catch (e) {
    if (v === version) notice(problem(e));
  } finally {
    if (button) button.disabled = false;
  }
}
function confirmAction(cmd, u) {
  const report = cmd === "report";
  const title = report
    ? t("Report account", "Laporkan akun")
    : t("Block account?", "Blokir akun?");
  const body = report
    ? '<label for="reason">' +
      t("Reason", "Alasan") +
      '</label><select id="reason"><option value="spam">Spam</option><option value="abuse">' +
      t("Harassment", "Pelecehan") +
      '</option><option value="identity">' +
      t("Impersonation", "Penyamaran") +
      '</option><option value="other">' +
      t("Other", "Lainnya") +
      "</option></select>"
    : "<p>" +
      t(
        "Both follows will be removed. They will lose access to your profile details.",
        "Relasi dua arah akan dihapus. Akun ini tidak bisa melihat detail profilmu.",
      ) +
      "</p>";
  $("prompt").innerHTML =
    "<h2>" +
    title +
    "</h2>" +
    body +
    '<div class="actions"><button value="cancel">' +
    t("Cancel", "Batal") +
    '</button><button value="ok" class="primary">' +
    (report ? t("Send report", "Kirim laporan") : t("Block", "Blokir")) +
    "</button></div>";
  const dialog = $("confirm"),
    v = version;
  dialog.returnValue = "";
  dialog.onclose = () => {
    if (dialog.returnValue !== "ok" || v !== version) return;
    run(null, async () => {
      await api.act(cmd, u, $("reason")?.value);
      if (report) notice(t("Report received.", "Laporan diterima."));
      else location.hash = "blocks";
    });
  };
  dialog.showModal();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-do]");
  if (!b) return;
  const { do: cmd, uid: u } = b.dataset;
  run(b, async () => {
    if (cmd === "retry") return location.reload();
    if (cmd === "login")
      return provider
        ? provider.login(id ? "id" : "en")
        : location.assign("app.html#account");
    if (cmd === "logout") return session.logout();
    if (cmd === "share") {
      const url = new URL("#@" + own.handle, location.href).href;
      try {
        await navigator.clipboard.writeText(url);
        notice(t("Profile link copied.", "Link profil disalin."));
      } catch {
        notice(url);
      }
      return;
    }
    if (cmd === "compare" && visited?.u === u) {
      const all = fields(visited.other);
      $("comparison").innerHTML =
        "<table><thead><tr><th>" +
        t("Statistic", "Statistik") +
        "</th><th>" +
        t("You", "Kamu") +
        "</th><th>" +
        esc(target()) +
        "</th></tr></thead><tbody>" +
        fields(stats)
          .map(
            ([title, val], i) =>
              "<tr><th>" +
              title +
              "</th><td>" +
              esc(val) +
              "</td><td>" +
              esc(all[i][1]) +
              "</td></tr>",
          )
          .join("") +
        "</tbody></table>";
      $("comparison").scrollIntoView({ block: "nearest" });
      return;
    }
    if (["block", "report"].includes(cmd)) return confirmAction(cmd, u);
    await api.act(cmd, u);
    await render();
  });
});
addEventListener("hashchange", render);
addEventListener("pageshow", (e) => {
  if (e.persisted) render();
});
try {
  provider = await prepare();
  provider.observe((s) => {
    session = s;
    own = api = network = null;
    historyRows = [];
    queryText = "";
    render();
  });
} catch {
  await render();
  notice(t("Sign-in is offline.", "Login sedang offline."));
}
