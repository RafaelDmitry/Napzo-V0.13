const J = Journey;
const t = (a, b) => (document.documentElement.lang === "id" ? b : a);
const fmt = (n) =>
  n.toLocaleString(t("en-GB", "id-ID"), { maximumFractionDigits: 2 });
const categories = {
  theme: t("Theme", "Tema"),
  frame: t("Frame", "Bingkai"),
  cover: t("Background", "Latar"),
  pin: t("Map pin", "Pin peta"),
  tone: t("Alarm tone", "Nada alarm"),
  effect: t("Animation", "Animasi"),
};
const units = {
  km: "km",
  trips: t("trips", "perjalanan"),
  early: t("arrivals at 04:00–07:59", "tiba pukul 04.00–07.59"),
  night: t("arrivals at 22:00–03:59", "tiba pukul 22.00–03.59"),
  phones: t(
    "trips with detected headphones",
    "perjalanan dengan headphone terdeteksi",
  ),
  cities: t("different cities", "kota berbeda"),
  saved: t("saved places", "tempat tersimpan"),
  best: t("consecutive days", "hari berturut-turut"),
};
const glyphs = [
  "M5 30 14 15 20 23 25 10 36 30Z M21 20 25 22 29 19",
  "M9 26V13Q9 8 15 8H25Q31 8 31 13V26Q31 30 26 30H14Q9 30 9 26 M9 20H31M20 8V20 M14 25H15 M25 25H26 M15 30L11 35M25 30L29 35",
  "M27 29A14 14 0 0 1 17 7A14 14 0 1 0 33 28Z M27 8V18M22 13H32",
  "M5 26H35M12 26A8 8 0 1 1 28 26M20 7V13M7 12L11 16M33 12L29 16M11 31H29",
  "M6 31V15H15V31M15 31V9H24V31M24 31V19H34V31H6 M19 14H20M19 20H20",
  "M7 24V19A13 13 0 0 1 33 19V24 M7 21H13V31H7Z M33 21H27V31H33Z",
  "M10 32V8H30V32L20 25Z M16 15H24",
  "M6 12H34V32H6Z M6 18H34M13 8V15M27 8V15M15 24L19 28 26 21",
];
function stamp(i) {
  const g = i < 9 ? 0 : i < 15 ? 1 : i - 13;
  const icons = [
    "M10 30 Q14 19 12 15 Q8 5 17 6 Q24 8 20 20 L17 32 Z M26 11 Q31 6 34 13 L30 22 25 21Z M25 26L29 27 27 33 23 32Z",
    "M20 5A15 15 0 1 0 20 35A15 15 0 1 0 20 5M27 12 23 23 12 28 17 17Z",
    "M6 10 15 6 25 10 34 6V30L25 34 15 30 6 34Z M15 6V30 M25 10V34",
    glyphs[0],
    "M6 33 16 7H24L34 33ZM20 12V16M20 22V27",
    "M5 32 20 9 35 32Z M15 32 20 22 25 32M16 5 20 9 24 5",
    "M20 5A15 15 0 1 0 20 35A15 15 0 1 0 20 5 M5 20H35 M20 5Q6 20 20 35Q34 20 20 5",
    "M6 24 16 17 12 7 16 6 24 14 31 10Q38 7 34 15L27 21 34 30 30 33 20 25 12 30 7 29Z",
    "M4 24H36 M10 24A10 10 0 1 1 30 24 M10 29H30M16 34H24M28 5V11 M25 8H31",
    "M8 34V6Q16 10 23 7L32 9V24Q26 20 20 23L8 21",
    glyphs[1],
    "M7 10H33V16A4 4 0 0 0 33 24V30H7V24A4 4 0 0 0 7 16Z M17 10V15M17 18V22M17 26V30",
    "M9 14H31Q34 14 34 17V32H6V17Q6 14 9 14M14 14V8H26V14M12 14V32M28 14V32",
    "M14 23 11 34 20 29 29 34 26 23 M20 5A10 10 0 1 0 20 25A10 10 0 1 0 20 5M17 15 19 18 24 12",
    "M12 7H28V17A8 8 0 1 1 12 17Z M12 10H5Q5 21 13 20M28 10H35Q35 21 27 20M20 25V32M13 33H27",
  ];
  const c = [
    "#91e1d0",
    "#ffc579",
    "#cab3ff",
    "#ffb889",
    "#91ccff",
    "#ffacb8",
    "#ffdb76",
    "#9fe2ae",
  ][g];
  return `<svg aria-hidden="true" viewBox="0 0 52 56" width="52"><path d="M26 2 48 12V36L26 54 4 36V12Z" fill="#251c42" stroke="${c}" stroke-width="2.5"/><path transform="translate(6 6)" d="${icons[i] || glyphs[g]}" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
export function decorate(el, card) {
  if (!el) return;
  const frame = J.equipped(card, "frame"),
    cover = J.equipped(card, "cover");
  el.dataset.cover = cover?.name || "";
  el.style.setProperty("--rim", frame?.color || "transparent");
}
const chips = (ids) =>
  ids
    .map((i) => `<span class="chip13">${stamp(i)}${J.badges[i][0]}</span>`)
    .join("");
export function visitor(c) {
  if (!c) return "";
  return `<div class="guest13"><h2>Level ${c.level}</h2>${chips(c.pins)}<details><summary>${t("Achievements", "Pencapaian")} · ${c.badges.length}/21</summary>${chips(c.badges)}</details></div>`;
}
function progress(s, fullAccess) {
  const n = J.level(s),
    x = J.xp(s),
    goal = J.threshold(n + 1),
    base = J.threshold(n);
  const next = J.rewards.find((item) => item.at > n);
  return `<div class="pass13"><div class="split"><h2>Level ${n}</h2><b>${fmt(x)} XP</b></div>
 <progress aria-label="Level ${n}" value="${n === 99 ? 1 : x - base}" max="${n === 99 ? 1 : goal - base}"></progress>
 <div class="split"><span>${n === 99 ? t("Maximum level", "Level tertinggi") : fmt(goal - x) + t(" XP to level ", " XP ke level ") + (n + 1)}</span>
 ${fullAccess ? '<a href="#rewards">'+t('Admin · All rewards','Admin · Semua hadiah')+' →</a>' : next ? `<a href="#rewards">${next.name} · Lv. ${next.at} →</a>` : ""}</div></div>`;
}
export function overview(s, session, fullAccess = false) {
  if (!s)
    return (
      "<p>" +
      t(
        "Progress unavailable. Reload to retry.",
        "Progres belum tersedia. Muat ulang untuk mencoba lagi.",
      ) +
      "</p>"
    );
  return (
    progress(s, fullAccess) +
    `<div class="lifetime13"><strong>${fmt(s.meters / 1000)} km</strong> · ${fmt(s.trips)} ${units.trips} · ${fmt(s.cities.length)} ${t("cities", "kota")}
 <small>${t("Since v0.13", "Sejak v0.13")} · ${session ? t("Synced to account", "Tersinkron ke akun") : t("This browser only", "Hanya di browser ini")}</small></div>
 ${chips(s.pins)}
 <div class="split"><a href="#badges">${t("Achievements", "Pencapaian")} · ${J.earned(s).length}/21 →</a>
 <a href="#rewards">${t("My rewards", "Hadiah saya")} →</a></div>
 <details><summary>${t("How to earn XP", "Cara mendapat XP")}</summary>
 <p>${t("Earn 20 XP per completed GPS trip, 1 per full kilometre, 50 per badge and 100 per new destination city. Travel at least 25 m over 10 seconds. Simulations and time alarms earn no XP. Deleting recent trips keeps your progress.", "Dapatkan 20 XP per perjalanan GPS selesai, 1 per km penuh, 50 per lencana dan 100 per kota tujuan baru. Tempuh minimal 25 m selama minimal 10 detik. Simulasi dan alarm waktu tidak menghasilkan XP. Menghapus riwayat tidak mengurangi progres.")}</p></details>
 <h2>${t("Recent trips", "Perjalanan terbaru")}</h2>`
  );
}
function wall(s) {
  const unlocked = J.earned(s);
  return (
    `<div class="split"><h1>${t("Achievements", "Pencapaian")}</h1><b>${unlocked.length} / 21</b></div>
 <p>${t("Pin up to three earned badges to your profile.", "Sematkan hingga tiga lencana yang kamu raih di profil.")}</p>` +
    J.badges
      .map(([name, k, n], i) => {
        const unlockedNow = unlocked.includes(i),
          pinned = s.pins.includes(i),
          value = Math.min(J.count(s, k), n);
        const section = {
          0: t("Distance", "Jarak"),
          9: t("Trips", "Perjalanan"),
          15: t("Special", "Spesial"),
        }[i];
        return (
          (section ? '<h2 class="section13">' + section + "</h2>" : "") +
          `<div class="line13 ${unlockedNow ? "" : "locked13"}">${stamp(i)}
 <div><h3>${name}</h3><small>${fmt(value)} / ${fmt(n)} ${units[k]}</small>
 ${unlockedNow ? "" : `<progress aria-label="${name}" max="${n}" value="${value}"></progress>`}</div>
 ${unlockedNow ? `<button data-pin="${i}" aria-pressed="${pinned}">${pinned ? t("Unpin", "Lepas") : t("Pin", "Sematkan")}</button>` : "<small>" + t("Locked", "Terkunci") + "</small>"}</div>`
        );
      })
      .join("")
  );
}
function art(item) {
  const { name, type, color } = item;
  const content = {
    frame: '<img src="assets/logo.svg" alt="">',
    pin: "<i></i>",
    effect: '<img src="assets/logo.svg" alt="">',
    cover: "",
    theme: "<i></i><i></i><i></i>",
    tone: '<svg viewBox="0 0 44 44"><path d="M6 19v6m6-12v18m6-23v28m6-22v16m6-20v24m6-16v8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  }[type];
  return `<span aria-hidden="true" style="--swatch:${color}" class="swatch13 ${type}13" data-sample="${name}" ${type === "cover" ? 'data-cover="' + name + '"' : ""}>${content}</span>`;
}
let filter = "all",
  audio;
function inventory(s, fullAccess) {
  return (
    `<div class="split"><h1>${t("Rewards", "Hadiah")}</h1><select id="filter13" aria-label="${t("Category", "Kategori")}">${Object.entries(
      { all: t("All rewards", "Semua hadiah"), ...categories },
    )
      .map(
        ([k, v]) =>
          `<option value="${k}" ${filter === k ? "selected" : ""}>${v}</option>`,
      )
      .join("")}</select></div>
 ${progress(s, fullAccess)}
 <p>${fullAccess ? t("You can use all rewards. Trips and achievements still earn XP as usual.", "Semua hadiah bisa kamu pakai. Perjalanan dan pencapaian tetap menghasilkan XP seperti biasa.") : t("Preview any reward. Switch unlocked items at any time.", "Coba tampilan semua hadiah. Ganti hadiah yang sudah terbuka kapan saja.")}</p>` +
    J.rewards
      .filter((item) => filter === "all" || filter === item.type)
      .map((item) => {
        const { name, at, type, i } = item,
          worn = s.wear[type] === i;
        return `<button class="line13 reward13" data-item="${i}">${art(item)}<span><strong>${name}</strong><small>${categories[type]} · Lv. ${at}</small></span><span>${worn ? t("Equipped", "Dipakai") : !J.canEquip(s, item, fullAccess) ? t("Locked", "Terkunci") : t("Unlocked", "Terbuka")} ›</span></button>`;
      })
      .join("")
  );
}
function listen(name) {
  audio?.close();
  audio = new AudioContext();
  const [pitch, times, duration, type, sweep] = J.sounds[name];
  for (const delay of times) {
    const o = audio.createOscillator(),
      g = audio.createGain(),
      start = audio.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(pitch, start);
    o.frequency.exponentialRampToValueAtTime(pitch * sweep, start + duration);
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(0.13, start + 0.022);
    g.gain.exponentialRampToValueAtTime(0.001, start + duration);
    o.connect(g).connect(audio.destination);
    o.start(start);
    o.stop(start + duration);
  }
}
export function collection(k, s, view, save, fullAccess) {
  if (!["badges", "rewards"].includes(k)) return false;
  if (!s) {
    view(overview(null));
    return true;
  }
  view(k === "badges" ? wall(s) : inventory(s, fullAccess));
  const filterBox = document.getElementById("filter13");
  if (filterBox)
    filterBox.onchange = () => {
      filter = filterBox.value;
      collection(k, s, view, save, fullAccess);
      document.getElementById("filter13").focus();
    };
  for (const el of document.querySelectorAll("[data-pin]"))
    el.onclick = () => save({ pin: Number(el.dataset.pin) }, el);
  for (const el of document.querySelectorAll("[data-item]"))
    el.onclick = () => {
      const choice = Number(el.dataset.item),
        item = J.rewards[choice],
        box = document.getElementById("preview13");
      box.innerHTML = `<form method="dialog"><small>${categories[item.type]} · Level ${item.at}</small><h2>${item.name}</h2>
   <div class="stage13">${art(item)}</div>
   ${item.type === "tone" ? '<button type="button" id="listen13">▷ ' + t("Play preview", "Dengarkan") + "</button><p>" + t("Plays when Built-in alarm is selected.", "Berbunyi saat memilih Nada bawaan.") + "</p>" : ""}
   ${!J.canEquip(s, item, fullAccess) ? "<p>" + t("Unlock at level ", "Terbuka pada level ") + item.at + "</p>" : ""}
   <div class="split"><button>${t("Close", "Tutup")}</button>
   ${J.canEquip(s, item, fullAccess) ? '<button value="use" class="primary">' + (s.wear[item.type] === choice ? t("Remove", "Lepas") : t("Equip", "Pakai")) + "</button>" : ""}</div></form>`;
      box.returnValue = "";
      box.onclose = () => {
        audio?.close();
        audio = null;
        if (box.returnValue === "use") save({ choice }, el);
      };
      const test = document.getElementById("listen13");
      if (test) test.onclick = () => listen(item.name);
      box.showModal();
    };
  return true;
}
