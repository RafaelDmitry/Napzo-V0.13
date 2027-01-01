// One monotonic ledger per owner. No GPS trace or audio information is kept here.
const Journey = (() => {
  const badges = [
    ...[
      "First Step",
      "Wanderer",
      "Explorer",
      "Adventurer",
      "Road Runner",
      "Nomad",
      "Globetrotter",
      "World Traveler",
      "Beyond the Horizon",
    ].map((name, i) => [
      name,
      "km",
      [1, 10, 50, 100, 500, 1000, 5000, 10000, 40075][i],
    ]),
    ...[
      "First Journey",
      "Commuter",
      "Frequent Traveler",
      "Veteran",
      "Travel Master",
      "Living Legend",
    ].map((name, i) => [name, "trips", [1, 10, 50, 100, 500, 1000][i]]),
    ["Night Owl", "night", 10],
    ["Early Bird", "early", 10],
    ["City Hunter", "cities", 10],
    ["Silent Traveler", "phones", 20],
    ["Collector", "saved", 10],
    ["Consistent Traveler", "best", 7],
  ];
  const rewards = [
    [5, "theme", "Lagoon", "#55dbc6"],
    [10, "frame", "Bronze", "#edab7f"],
    [15, "pin", "Sunrise", "#ffbe53"],
    [20, "cover", "Contour", "#7ddfca"],
    [25, "tone", "Drizzle", "#a0ddff"],
    [30, "frame", "Silver", "#c5d5eb"],
    [35, "effect", "Ripple", "#83dcff"],
    [40, "theme", "Apricot", "#ffb68c"],
    [45, "pin", "Beacon", "#49e3cd"],
    [50, "frame", "Gold", "#ffd36b"],
    [55, "cover", "Night train", "#acbaff"],
    [60, "tone", "Harbour", "#99dcff"],
    [60, "tone", "Breeze", "#9cdebf"],
    [65, "theme", "Twilight", "#b6baff"],
    [70, "frame", "Platinum", "#c4fff5"],
    [75, "effect", "Sparks", "#ffca72"],
    [80, "pin", "North Star", "#8ac9ff"],
    [85, "cover", "Aurora", "#8aeece"],
    [90, "frame", "Diamond", "#7bcdff"],
    [95, "theme", "Rosewood", "#ffa7c7"],
    ...["theme", "frame", "pin", "cover", "tone", "effect"].map((type) => [
      99,
      type,
      "Polaris",
      "#ffdc80",
    ]),
  ].map(([at, type, name, color], i) => ({ at, type, name, color, i }));
  const initial = () => ({
    meters: 0,
    trips: 0,
    night: 0,
    early: 0,
    phones: 0,
    best: 0,
    streak: 0,
    day: 0,
    last: 0,
    cities: [],
    saved: 0,
    pins: [],
    wear: {},
  });
  const count = (s, k) =>
    k === "km" ? s.meters / 1000 : k === "cities" ? s.cities.length : s[k];
  const earned = (s) =>
    badges.flatMap(([, k, n], i) => (count(s, k) >= n ? [i] : []));
  const xp = (s) =>
    20 * s.trips +
    Math.floor(s.meters / 1000) +
    50 * earned(s).length +
    100 * s.cities.length;
  const threshold = (n) => 5 * (n - 1) * (n + 18);
  const level = (s) => {
    let l = 1;
    while (l < 99 && xp(s) >= threshold(l + 1)) l++;
    return l;
  };
  const valid = (r) =>
    r &&
    r.demo === false &&
    r.trigger !== 5 &&
    r.backup !== true &&
    Number.isSafeInteger(r.time) &&
    Number.isInteger(r.seconds) &&
    r.seconds >= 10 &&
    r.seconds <= 172800 &&
    Number.isInteger(r.meters) &&
    r.meters >= 25 &&
    r.meters <= r.seconds * [125, 55, 70, 65, 370, 50, 12][r.transport] + 50;
  const canEquip = (s, item, fullAccess = false) =>
    !!item && (fullAccess === true || item.at <= level(s));
  function advance(prev, cmd, fullAccess = false) {
    const s = structuredClone(prev),
      { row, choice, pin } = cmd;
    if (cmd.saved != null)
      s.saved = Math.max(s.saved, Math.min(100, cmd.saved));
    if (
      valid(row) &&
      row.time > s.last &&
      row.time - row.seconds * 1000 >= s.last - 999
    ) {
      const date = new Date(row.time),
        hour = date.getHours();
      const day =
        Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) /
        86400000;
      if (day > s.day) {
        s.streak = day === s.day + 1 ? s.streak + 1 : 1;
        s.best = Math.max(s.best, s.streak);
        s.day = day;
      }
      s.trips++;
      s.meters += row.meters;
      s.last = row.time;
      if (hour >= 22 || hour < 4) s.night++;
      if (hour >= 4 && hour < 8) s.early++;
      if (cmd.phones) s.phones++;
      const city = row.city?.trim().normalize("NFC").toLowerCase().slice(0, 90);
      if (city && !s.cities.includes(city) && s.cities.length < 2000)
        s.cities.push(city);
    }
    if (Number.isInteger(choice)) {
      const item = rewards[choice];
      if (!canEquip(s, item, fullAccess)) throw Error("locked");
      if (s.wear[item.type] === choice) delete s.wear[item.type];
      else s.wear[item.type] = choice;
    }
    if (Number.isInteger(pin)) {
      if (!earned(s).includes(pin)) throw Error("locked");
      if (s.pins.includes(pin)) s.pins = s.pins.filter((n) => n !== pin);
      else if (s.pins.length < 3) s.pins.push(pin);
      else throw Error("full");
    }
    return s;
  }
  const show = (s) => ({
    level: level(s),
    badges: earned(s),
    pins: s.pins,
    wear: s.wear,
  });
  const library = "napzo.v13.guest";
  function local() {
    try {
      return { ...initial(), ...JSON.parse(localStorage.getItem(library)) };
    } catch {
      return initial();
    }
  }
  async function change(owner, cmd) {
    if (owner) return owner.progress(cmd);
    const write = () => {
      const before = local(),
        after = advance(before, cmd);
      if (JSON.stringify(before) !== JSON.stringify(after))
        localStorage.setItem(library, JSON.stringify(after));
      return { before, after };
    };
    return globalThis.navigator?.locks
      ? navigator.locks.request(library, write)
      : write();
  }
  const equipped = (s, k) =>
    rewards[s.wear?.[k]]?.type === k ? rewards[s.wear[k]] : null;
  function apply(s) {
    const root = document.documentElement;
    for (const key of ["theme", "effect", "pin"]) {
      const item = equipped(s, key);
      root.dataset[key + "13"] = item?.name || "";
      root.style.setProperty("--" + key + "13", item?.color || "");
    }
    const tone = equipped(s, "tone");
    root.dataset.tone13 = tone?.name || "";
    window.dispatchEvent(new Event("napzo-style"));
  }
  const sounds = {
    Drizzle: [950, [0, 0.15, 0.33], 0.14, "sine", 0.51],
    Harbour: [440, [0, 0.41], 0.37, "triangle", 0.88],
    Breeze: [610, [0, 0.25], 0.22, "sine", 1.42],
    Polaris: [740, [0, 0.12, 0.48], 0.26, "sine", 1.98],
  };
  return {
    badges,
    rewards,
    initial,
    count,
    earned,
    xp,
    threshold,
    level,
    valid,
    advance,
    canEquip,
    show,
    local,
    change,
    equipped,
    apply,
    sounds,
  };
})();
globalThis.Journey = Journey;
