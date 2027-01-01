// Device-only alarm library. Audio never enters a notebook, profile or Firebase document.
const sound12 = (() => {
  const { clamp, link, clock, clip, pick, metadata, patterns } = SoundKit;
  const safe = (value) =>
    String(value ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  // Each partial has its own pitch, time offset, decay, waveform, sweep, peak and attack.
  // Keep the first four positions stable for existing preferences.
  const tones = [
    [
      "Classic",
      "Klasik",
      "Two clean pulses",
      "Dua ketukan jernih",
      [[840, [0, 0.4], 0.32, "sine", 1]],
    ],
    [
      "Radar",
      "Radar",
      "Short triple pulse",
      "Tiga ketukan pendek",
      [[1020, [0, 0.19, 0.38], 0.15, "triangle", 0.66]],
    ],
    [
      "Dawn",
      "Fajar",
      "Soft rising tone",
      "Nada naik lembut",
      [[525, [0, 0.59], 0.54, "sine", 1.08]],
    ],
    [
      "Beacon",
      "Suar",
      "Longer sweep",
      "Nada panjang bertahap",
      [[670, [0, 0.32, 0.86], 0.28, "sine", 1.55]],
    ],
    [
      "Dewdrop",
      "Embun",
      "Soft water drops",
      "Tetes air lembut",
      [
        [497, [0, 0.38, 0.93], 0.28, "sine", 1.52, 0.176, 0.018],
        [1010, [0, 0.38, 0.93], 0.103, "sine", 1.28, 0.039, 0.012],
        [739, [0.031, 0.411, 0.961], 0.38, "sine", 1.01, 0.055, 0.052],
      ],
    ],
    [
      "Bamboo",
      "Bambu",
      "Hollow wood taps",
      "Ketukan kayu",
      [
        [453, [0, 0.23, 0.83], 0.37, "sine", 0.984, 0.193, 0.008],
        [1216, [0, 0.23, 0.83], 0.145, "sine", 0.979, 0.074, 0.005],
        [2042, [0, 0.23, 0.83], 0.055, "sine", 0.9, 0.021, 0.003],
      ],
    ],
    [
      "Mist",
      "Kabut",
      "Warm, slow swell",
      "Dengung hangat",
      [
        [373, [0, 0.74], 0.82, "sine", 1.048, 0.112, 0.162],
        [376, [0, 0.74], 0.79, "sine", 1.045, 0.068, 0.147],
        [746, [0.05, 0.79], 0.68, "sine", 1.048, 0.047, 0.188],
      ],
    ],
    [
      "Glass Bell",
      "Lonceng",
      "Bright, clear ring",
      "Denting bening",
      [
        [793, [0, 0.54], 1.05, "sine", 1, 0.14, 0.011],
        [797, [0, 0.54], 0.84, "sine", 1, 0.056, 0.012],
        [2091, [0, 0.54], 0.33, "sine", 0.998, 0.035, 0.005],
        [3178, [0, 0.54], 0.147, "sine", 1, 0.014, 0.004],
      ],
    ],
  ];
  const names = () => tones.map((tone) => tr(tone[0], tone[1]));
  const defaults = {
    source: "tone",
    tone: 0,
    key: "",
    level: 75,
    pattern: 0,
    loop: true,
    snooze: 5,
    video: "",
    spotify: "",
    returnDefault: true,
  };
  // This file loads before app.js defines the ticket storage helpers.
  const settingsKey = "ticket.audio12";
  let cfg = { ...defaults };
  try {
    const p = JSON.parse(localStorage.getItem(settingsKey) || "{}");
    for (const k in defaults)
      if (typeof p[k] === typeof defaults[k]) cfg[k] = p[k];
    for (const k of ["tone", "pattern"])
      if (
        !Number.isInteger(cfg[k]) ||
        cfg[k] < 0 ||
        cfg[k] >= (k === "tone" ? tones.length : patterns.length)
      )
        cfg[k] = 0;
    if (!["tone", "local", "youtube"].includes(cfg.source)) cfg.source = "tone";
    cfg.level = clamp(cfg.level, 5, 100);
    cfg.snooze = clamp(Math.round(cfg.snooze), 1, 30);
    if (link(cfg.video)?.kind !== "youtube") cfg.video = "";
    if (link(cfg.spotify)?.kind !== "spotify") cfg.spotify = "";
    if (cfg.source === "youtube" && !cfg.video) cfg.source = "tone";
  } catch {}
  let rows = [],
    db,
    loaded = false,
    page = "tone",
    recording,
    recTimer,
    recSeq = 0,
    temporary = false,
    coverURL = "";
  let play = null,
    armed = null,
    prepared = null,
    device = "",
    deviceName = "",
    importing = false;
  const panel = () => $("soundPanel");
  const opened = () => !!panel()?.open;
  const active = () => pick(rows, cfg.key === "random" ? "" : cfg.key);
  const output = () => deviceName || tr("System default", "Bawaan perangkat");
  const equippedTone=()=>document.documentElement?.dataset?.tone13;
  function rewardTone(){
    const tone=equippedTone();
    try{if(tone&&localStorage.getItem('napzo.v13.standardTone')===tone)return ''}catch{}
    return tone;
  }
  const title = () =>
    cfg.source === "tone"
      ? rewardTone()||names()[cfg.tone]
      : cfg.source === "youtube"
        ? "YouTube"
        : cfg.key === "random"
          ? tr("Shuffle", "Acak")
          : active()?.title || tr("Local audio", "Audio lokal");
  function notify(msg) {
    if (opened()) $("sndNotice").textContent = msg;
    else tell(msg, 4800);
  }
  function label() {
    $("soundLabel").textContent = title();
    $("soundOpen").title = tr("Alarm sound", "Suara alarm") + " · " + title();
    $("soundOpen").setAttribute("aria-label", $("soundOpen").title);
    $("soundOpen").classList.toggle("muted", mode === 1);
  }
  function save() {
    try {
      localStorage.setItem(settingsKey, JSON.stringify(cfg));
    } catch {
      temporary = true;
    }
    label();
  }
  function database() {
    return (db ??= new Promise((ok, no) => {
      const req = indexedDB.open("napzo-sounds-v12", 1);
      req.onupgradeneeded = () =>
        req.result.createObjectStore("audio", { keyPath: "key" });
      req.onsuccess = () => ok(req.result);
      req.onerror = () => no(req.error);
      req.onblocked = () => no(Error("blocked"));
    }));
  }
  async function library(op, val) {
    const conn = await database();
    return new Promise((ok, no) => {
      const tx = conn.transaction(
        "audio",
        op === "getAll" ? "readonly" : "readwrite",
      );
      const req = tx.objectStore("audio")[op](val);
      tx.oncomplete = () => ok(req.result);
      tx.onabort = tx.onerror = () => no(tx.error);
    });
  }
  async function load() {
    try {
      rows = (await library("getAll"))
        .filter((r) => r.blob instanceof Blob && r.duration > 0 && r.key)
        .sort((a, b) => b.at - a.at);
    } catch {
      temporary = true;
    }
    loaded = true;
    if (
      cfg.source === "local" &&
      (!rows.length || (cfg.key !== "random" && !active()))
    ) {
      cfg.source = "tone";
      save();
    }
    label();
    if (opened() && !play && !recording) render();
  }
  async function persist(row) {
    try {
      await library("put", row);
    } catch {
      temporary = true;
      notify(
        tr(
          "Storage unavailable. This audio is for this tab only.",
          "Penyimpanan tidak tersedia. Audio hanya ada di tab ini.",
        ),
      );
    }
  }
  async function addFile(blob, meta) {
    const src = URL.createObjectURL(blob);
    const duration = await new Promise((ok, no) => {
      const a = new Audio(),
        timer = setTimeout(() => finish(false), 10000);
      function finish(good) {
        const duration = a.duration;
        clearTimeout(timer);
        a.onerror = a.onloadedmetadata = a.ondurationchange = null;
        a.removeAttribute("src");
        a.load();
        URL.revokeObjectURL(src);
        good && Number.isFinite(duration) && duration > 0
          ? ok(duration)
          : no(Error("format"));
      }
      a.preload = "metadata";
      a.onerror = () => finish(false);
      a.onloadedmetadata = () => {
        if (a.duration === Infinity) a.currentTime = 1e7;
        else finish(true);
      };
      a.ondurationchange = () => {
        if (isFinite(a.duration) && a.duration > 0) finish(true);
      };
      a.src = src;
    });
    const issue = SoundKit.checkAudio(blob, duration);
    if (issue) throw Error(issue);
    const row = {
      key: crypto.randomUUID(),
      at: Date.now(),
      blob,
      duration,
      start: 0,
      shortClip: true,
      end: Math.min(duration, SoundKit.limits.initial),
      ...meta,
    };
    rows.unshift(row);
    await persist(row);
    return row;
  }
  async function importFiles(files, voice = false) {
    if (importing || !files.length) return;
    importing = true;
    stopSound();
    let first;
    const errors = new Set();
    let fail = 0;
    const was = recSeq;
    for (const blob of files) {
      try {
        notify(tr("Reading audio…", "Membaca audio…"));
        const issue = SoundKit.checkAudio(blob);
        if (issue) throw Error(issue);
        const meta = voice
          ? {
              title:
                tr("Recording ", "Rekaman ") +
                new Date().toLocaleTimeString(id ? "id" : "en"),
              artist: tr("Microphone", "Mikrofon"),
            }
          : await metadata(blob);
        const row = await addFile(blob, meta);
        first ??= row;
      } catch (error) {
        errors.add(
          error.message === "size"
            ? tr("File exceeds 10 MB.", "Ukuran melebihi 10 MB.")
            : error.message === "duration"
              ? tr("Audio exceeds 5 minutes.", "Durasi melebihi 5 menit.")
              : tr("Unsupported audio format.", "Format audio tidak didukung."),
        );
        fail++;
      }
    }
    importing = false;
    if (!opened() || was !== recSeq) return;
    if (first) {
      cfg.key = first.key;
      cfg.source = "local";
      save();
    }
    render();
    notify(
      fail
        ? tr(
            "Skipped " + fail + (fail === 1 ? " file. " : " files. "),
            fail + " berkas dilewati. ",
          ) + [...errors].join(" ")
        : temporary
          ? tr("Only saved for this tab.", "Hanya disimpan di tab ini.")
          : tr("Saved on this device.", "Tersimpan di perangkat ini."),
    );
  }
  function stopRecording(discard) {
    if (discard) recSeq++;
    clearInterval(recTimer);
    if (recording) {
      if (recording.state !== "inactive") recording.stop();
      recording.stream.getTracks().forEach((t) => t.stop());
      recording = null;
    }
  }
  async function record() {
    if (recording) {
      stopRecording(false);
      return;
    }
    if (importing) return;
    stopSound();
    const seq = ++recSeq;
    let stream;
    try {
      $("sndRecord").disabled = true;
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (seq !== recSeq || !opened()) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const rec = (recording = new MediaRecorder(stream)),
        chunks = [];
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (seq === recSeq && opened()) {
          recording = null;
          clearInterval(recTimer);
          render();
          importFiles(
            [new Blob(chunks, { type: rec.mimeType || chunks[0]?.type })],
            true,
          );
        }
      };
      rec.start();
      render();
      let time = 0;
      recTimer = setInterval(() => {
        time++;
        if (time >= 60) return stopRecording(false);
        if ($("sndRecord"))
          $("sndRecord").textContent = tr("Stop", "Stop") + " · " + clock(time);
      }, 1000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      recording = null;
      if (opened()) {
        render();
        notify(
          tr(
            "Microphone unavailable. Check permission or choose a file.",
            "Mikrofon tidak tersedia. Cek izin atau pilih berkas.",
          ),
        );
      }
    }
  }
  function arm() {
    if (mode === 1) return;
    armed = cfg.source === "local" ? pick(rows, cfg.key) : null;
    if (armed && ctx) decode(armed).catch(() => {});
  }
  function decode(row) {
    if (prepared?.key === row.key && prepared.ctx === ctx)
      return prepared.promise;
    const snapshot = ctx;
    const promise = row.blob
      .arrayBuffer()
      .then((data) => snapshot.decodeAudioData(data));
    prepared = { key: row.key, ctx: snapshot, promise };
    promise.catch(() => {
      if (prepared?.promise === promise) prepared = null;
    });
    return promise;
  }
  function updateGain(entry) {
    if (!entry.gain) return;
    const p = entry.gain.gain,
      t = ctx.currentTime,
      v = cfg.level / 100;
    p.cancelScheduledValues(t);
    if (ramp9 && !entry.test && t - entry.time < 10) {
      p.setValueAtTime(v * (0.24 + 0.076 * (t - entry.time)), t);
      p.linearRampToValueAtTime(v, entry.time + 10);
    } else p.setTargetAtTime(v, t, 0.012);
  }
  function pulse(entry) {
    if (!ctx || !entry.gain) return;
    const index = entry.backup ? 0 : cfg.tone;
    const origin = ctx.currentTime;
    for (const [
      pitch,
      times,
      duration,
      type,
      sweep,
      peak = 0.22,
      attack = 0.023,
    ] of (!entry.backup&&rewardTone()?[Journey.sounds[rewardTone()]]:tones[index][4]))
      for (const delay of times) {
        const t = origin + delay,
          o = ctx.createOscillator(),
          g = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(pitch, t);
        o.frequency.exponentialRampToValueAtTime(pitch * sweep, t + duration);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(peak, t + attack);
        g.gain.exponentialRampToValueAtTime(0.001, t + duration);
        o.connect(g).connect(entry.gain);
        entry.nodes.add(o);
        o.onended = () => {
          entry.nodes.delete(o);
          o.disconnect();
          g.disconnect();
        };
        o.start(t);
        o.stop(t + duration);
      }
  }
  function clearVideo(entry) {
    clearTimeout(entry.guard);
    clearInterval(entry.monitor);
    if (entry.player)
      try {
        entry.player.destroy();
      } catch {}
    entry.player = null;
    $("film12").hidden = true;
    $("yt12").replaceChildren();
  }
  function stop() {
    armed = null;
    if (!play) return;
    const entry = play;
    play = null;
    clearVideo(entry);
    cancelAnimationFrame(entry.raf);
    clearTimeout(entry.end);
    clearInterval(entry.pulses);
    for (const node of entry.nodes)
      try {
        node.stop();
      } catch {}
    entry.gain?.disconnect();
    entry.analyser?.disconnect();
    $("playing12").hidden = true;
    previewUI(false);
  }
  function finishTest() {
    stopSound();
    if (opened()) notify("");
  }
  function fallback(entry) {
    if (play !== entry || entry.backup) return;
    entry.backup = true;
    entry.kind = "tone";
    clearVideo(entry);
    notify(
      tr(
        "Audio unavailable. Playing Classic instead.",
        "Audio tidak tersedia. Nada Klasik diputar.",
      ),
    );
    pulse(entry);
    nowPlaying(entry);
    if (entry.test) {
      clearTimeout(entry.end);
      entry.end = setTimeout(() => {
        if (play === entry) stopSound();
      }, 3300);
    }
  }
  function nowPlaying(entry) {
    const name = entry.backup ? names()[0] : entry.row?.title || title();
    if (opened()) $("sndPlaying").textContent = name;
    if (entry.test) return;
    const area = $("playing12");
    area.hidden = false;
    area.querySelector("span").textContent = name;
    const sp = area.querySelector("a"),
      spotify = link(cfg.spotify);
    sp.hidden = !spotify;
    if (spotify) sp.href = spotify.url;
  }
  function local(entry) {
    if (!entry.row || !ctx) return fallback(entry);
    entry.guard = setTimeout(() => fallback(entry), 4000);
    decode(entry.row)
      .then((buffer) => {
        if (play !== entry || entry.backup) return;
        clearTimeout(entry.guard);
        const s = ctx.createBufferSource(),
          { start, end } = clip(entry.row, buffer.duration);
        s.buffer = buffer;
        s.loop = cfg.loop;
        s.loopStart = start;
        s.loopEnd = end;
        s.connect(entry.gain);
        entry.nodes.add(s);
        s.onended = () => {
          if (play === entry && entry.test) finishTest();
        };
        if (cfg.loop) s.start(0, start);
        else s.start(0, start, end - start);
        if (entry.test)
          entry.end = setTimeout(() => {
            if (play === entry) finishTest();
          }, 12000);
      })
      .catch(() => fallback(entry));
  }
  let ytReady;
  function api() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    return (ytReady ??= new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      window.onYouTubeIframeAPIReady = () => resolve(window.YT);
      tag.onerror = () => {
        ytReady = null;
        tag.remove();
        reject(Error("network"));
      };
      document.head.append(tag);
    }));
  }
  async function video(entry) {
    const video = link(cfg.video);
    if (!video || document.hidden || !navigator.onLine || device)
      return fallback(entry);
    const holder = $("film12"),
      box = $("yt12");
    (entry.test && opened() ? $("videoSlot") : $("ticket")).append(holder);
    holder.hidden = false;
    if (!opened()) $("stopBox").before(holder);
    holder.scrollIntoView({ block: "nearest" });
    const node = document.createElement("div");
    box.replaceChildren(node);
    const visible = () => {
      const b = box.getBoundingClientRect(),
        parent = (
          opened() ? $("sndBody") : $("ticket")
        ).getBoundingClientRect();
      const height =
        Math.min(innerHeight, parent.bottom, b.bottom) -
        Math.max(0, parent.top, b.top);
      return (
        !document.hidden &&
        b.width >= 200 &&
        b.height >= 200 &&
        height > b.height * 0.55
      );
    };
    entry.guard = setTimeout(() => fallback(entry), 5500);
    try {
      const YT = await api();
      if (play === entry && !entry.backup)
        holder.scrollIntoView({ block: "nearest" });
      if (play !== entry || entry.backup) return;
      if (!visible()) return fallback(entry);
      entry.player = new YT.Player(node, {
        width: "100%",
        height: 220,
        videoId: video.id,
        playerVars: { origin: location.origin, playsinline: 1, controls: 1 },
        events: {
          onReady: (e) => {
            if (play !== entry || entry.backup) return;
            if (!visible()) return fallback(entry);
            e.target.setVolume(
              ramp9 && !entry.test ? Math.round(cfg.level * 0.24) : cfg.level,
            );
            e.target.playVideo();
          },
          onAutoplayBlocked: () => fallback(entry),
          onError: () => fallback(entry),
          onStateChange: (e) => {
            if (play !== entry || entry.backup) return;
            if (e.data === 1) {
              clearTimeout(entry.guard);
              if (entry.test && !entry.end)
                entry.end = setTimeout(() => {
                  if (play === entry) finishTest();
                }, 12000);
            }
            if (e.data === 0) {
              if (!entry.test && cfg.loop && visible()) e.target.playVideo();
              else if (entry.test) finishTest();
              else {
                clearVideo(entry);
                entry.kind = "ended";
              }
            }
            if (e.data === 2 && entry.test) finishTest();
            if (e.data === 3 || e.data === 2) {
              clearTimeout(entry.guard);
              entry.guard = setTimeout(() => fallback(entry), 4000);
            }
          },
        },
      });
      entry.monitor = setInterval(() => {
        if (!visible()) return fallback(entry);
        const age = Date.now() - ringStart;
        if (!entry.test && ramp9 && age < 10500)
          entry.player?.setVolume?.(
            Math.round(cfg.level * Math.min(1, 0.24 + 0.000076 * age)),
          );
      }, 500);
    } catch {
      fallback(entry);
    }
  }
  function start(test = false, force = false) {
    const kind = cfg.source;
    const entry = (play = {
      test,
      kind,
      time: ctx?.currentTime || 0,
      nodes: new Set(),
      row: kind === "local" ? armed || pick(rows, cfg.key) : null,
    });
    if (mode !== 0 && !force) navigator.vibrate?.(patterns[cfg.pattern]);
    if (mode === 1 && !force) return;
    if (!ctx) {
      notify(
        tr(
          "Sound unavailable. Check browser audio.",
          "Suara tidak tersedia. Cek audio browser.",
        ),
      );
      return;
    }
    entry.analyser = ctx.createAnalyser();
    entry.analyser.fftSize = 256;
    entry.gain = ctx.createGain();
    entry.gain.connect(entry.analyser).connect(ctx.destination);
    entry.gain.gain.value = cfg.level / 100;
    updateGain(entry);
    nowPlaying(entry);
    if (kind === "local") local(entry);
    else if (kind === "youtube") video(entry).catch(() => fallback(entry));
    else {
      pulse(entry);
      if (test)
        entry.end = setTimeout(() => {
          if (play === entry) finishTest();
        }, 3350);
    }
    if (test && opened()) {
      previewUI(true);
      visualize(entry);
    }
  }
  function tick(force = false) {
    if (!play) return start(force || state !== "ring", force);
    if (mode !== 0 && !force && (cfg.loop || play.backup))
      navigator.vibrate?.(patterns[cfg.pattern]);
    if (play.kind === "tone" && (cfg.loop || play.backup)) pulse(play);
  }
  function test(force) {
    if (state || recording) return;
    if (play?.test) {
      finishTest();
      return;
    }
    stopSound();
    audioReady(true);
    start(true, force);
    if (mode === 1 && !force) {
      if (vibWarning())
        notify(tr("Vibration unavailable", "Getaran tidak tersedia"));
      testTimer = setTimeout(stopSound, 1500);
    } else {
      play.pulses = setInterval(() => {
        if (play?.test) tick(force);
      }, 1700);
      if (!play.backup)
        notify(tr("Testing audio · ", "Tes audio · ") + output());
    }
  }
  async function outputs() {
    const list = $("sndDevice");
    if (!list) return;
    const enabled = !!(
      window.AudioContext?.prototype.setSinkId &&
      navigator.mediaDevices?.enumerateDevices
    );
    $("sndFallback").disabled = !enabled || !device;
    list.disabled = !enabled;
    list.replaceChildren(
      new Option(tr("System default", "Bawaan perangkat"), ""),
    );
    $("sndChoose").hidden = !(
      enabled && navigator.mediaDevices.selectAudioOutput
    );
    if (!enabled) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const system = devices.find(
        (d) => d.kind === "audiooutput" && d.deviceId === "default",
      );
      if (system?.label) list.options[0].textContent = system.label;
      for (const d of devices)
        if (
          d.kind === "audiooutput" &&
          d.deviceId &&
          d.deviceId !== "default" &&
          d.deviceId !== "communications"
        ) {
          list.add(
            new Option(
              d.label || tr("Audio output ", "Output suara ") + list.length,
              d.deviceId,
            ),
          );
        }
      if (device && ![...list.options].some((o) => o.value === device))
        list.add(new Option(deviceName, device));
      list.value = device;
      if (list.length === 1) list.disabled = true;
    } catch {
      list.disabled = true;
    }
  }
  async function route(value, name) {
    audioReady(true);
    if (!ctx?.setSinkId) return;
    try {
      await ctx.setSinkId(value);
      device = value;
      deviceName = value ? name : "";
      await outputs();
      notify(
        tr(
          "Test the output before you start.",
          "Tes output sebelum berangkat.",
        ),
      );
    } catch {
      notify(
        tr(
          "Cannot switch output. Check Bluetooth and try again.",
          "Output gagal diubah. Cek Bluetooth dan coba lagi.",
        ),
      );
      outputs();
    }
  }
  async function deviceChange() {
    try {
      const available = await navigator.mediaDevices.enumerateDevices();
      if (
        device &&
        !available.some(
          (d) => d.deviceId === device && d.kind === "audiooutput",
        )
      ) {
        if (cfg.returnDefault) {
          await route("", "");
          if (ctx?.state === "suspended") ctx.resume().catch(() => {});
          notify(
            tr(
              "Selected output disconnected. Check system audio.",
              "Output terputus. Cek audio perangkat.",
            ),
          );
        } else
          notify(
            tr(
              "Selected output disconnected. Reconnect or change output.",
              "Output terputus. Sambungkan ulang atau ganti output.",
            ),
          );
      } else if (!device && state && mode !== 1)
        notify(
          tr(
            "Devices changed. Check audio output.",
            "Perangkat berubah. Periksa output suara.",
          ),
        );
      if (opened()) outputs();
    } catch {}
  }
  // Hand-drawn listening pose, shown only in the sound controls.
  const owlArt = `<svg class="listenOwl" aria-hidden="true" viewBox="0 0 110 94">
 <path d="M24 86Q29 66 42 65h26q12 3 18 21" fill="#c28bdf" stroke="#351635" stroke-width="3"/>
 <path d="M50 72l6 9 7-9M55 83v6" stroke="#fff6df" stroke-width="3" fill="none"/>
 <g class="listenHead" stroke="#351635" stroke-width="3.1" stroke-linejoin="round">
 <path d="M24 34C31 5 79 5 86 34q12 42-31 42T24 34Z" fill="#943eac"/>
 <path d="M55 71C2 62 31 10 55 35 81 10 107 62 55 71" fill="#fff6df" stroke="none"/>
 <path d="M19 45C16-9 94-9 91 45" stroke-width="9" fill="none"/>
 <path d="M19 42C17-6 93-6 91 42" stroke="#ffcb62" stroke-width="3.8" fill="none"/>
 <g fill="#ffbf43"><rect x="9" y="35" width="17" height="27" rx="8"/><rect x="84" y="35" width="17" height="27" rx="8"/></g>
 <path d="M23 34v29m64-29v29" stroke-width="7" stroke-linecap="round"/>
 <path d="M35 45q5 7 12 0m16 0q7 7 12 0" fill="none" stroke-linecap="round"/>
 <path d="M49 52Q55 47 61 52L55 60Z" fill="#ffb629" stroke-width="1.5"/>
 <path d="M33 54h5m34 0h5" stroke-linecap="round" stroke="#ffad9e"/>
 </g></svg>`;
  const icons12 = {
    play: "M7 4v16l12-8Z",
    stop: "M5 5h14v14H5Z",
    close: "M5 5l14 14M19 5 5 19",
    plus: "M5 12h14M12 5v14",
    music:
      "M9 18V5l11-2v13M9 9l11-2M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0m11-2a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    mic: "M9 5a3 3 0 0 1 6 0v6a3 3 0 1 1-6 0ZM5 10v1a7 7 0 0 0 14 0v-1m-7 8v4",
    check: "M4 12l5 5L20 6",
    bin: "M4 6h16M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7",
    wire: "M3 15V11a9 9 0 0 1 18 0v4M3 14q0-2 4-2v8q-4 0-4-2Zm18 0q0-2-4-2v8q4 0 4-2Z",
  };
  const ico = (k) =>
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    icons12[k] +
    '"/></svg>';
  function previewUI(on) {
    if (!$("sndPreview")) return;
    $("sndPreview").innerHTML =
      ico(on ? "stop" : "play") +
      (on ? tr("Stop", "Stop") : tr("Test audio", "Tes suara"));
    panel().classList.toggle("listening", on);
    if (!on) {
      $("sndPlaying").textContent = title();
      $("sndEQ").replaceChildren();
    }
  }
  function visualize(entry) {
    if (
      !motion ||
      matchMedia("(prefers-reduced-motion:reduce)").matches ||
      entry.kind === "youtube"
    )
      return;
    const eq = $("sndEQ"),
      data = new Uint8Array(entry.analyser.frequencyBinCount);
    eq.innerHTML = "<b></b>".repeat(12);
    const frame = () => {
      if (play !== entry || !opened()) return;
      entry.analyser.getByteFrequencyData(data);
      [...eq.children].forEach(
        (bar, i) =>
          (bar.style.height =
            3 + Math.max(...data.slice(i * 2, i * 2 + 3)) * 0.07 + "px"),
      );
      entry.raf = requestAnimationFrame(frame);
    };
    frame();
  }
  function player() {
    const row = cfg.source === "local" ? active() : null;
    if (coverURL) URL.revokeObjectURL(coverURL);
    coverURL = row?.cover instanceof Blob ? URL.createObjectURL(row.cover) : "";
    $("sndArt").innerHTML = coverURL
      ? '<img alt="" src="' + coverURL + '">'
      : owlArt;
    $("sndPlaying").textContent = title();
    $("sndArtist").textContent =
      row?.artist ||
      {
        tone: tr("Built-in alarm", "Nada bawaan"),
        local:
          cfg.key === "random"
            ? tr("Random track per alarm", "Lagu acak per alarm")
            : tr("On this device", "Di perangkat ini"),
        youtube: tr("Visible video only", "Video harus terlihat"),
      }[cfg.source];
    previewUI(false);
    label();
  }
  function check(name, text, checked) {
    return (
      '<label class="sndSwitch"><input type="checkbox" id="' +
      name +
      '" ' +
      (checked ? "checked" : "") +
      "><span>" +
      text +
      "</span></label>"
    );
  }
  function tabs() {
    $("sndTabs").innerHTML = ["tone", "local", "link"]
      .map(
        (k, i) =>
          '<button data-page12="' +
          k +
          '" aria-pressed="' +
          (page === k) +
          '">' +
          tr(["Tones", "My audio", "Links"], ["Nada", "Audio saya", "Tautan"])[
            i
          ] +
          "</button>",
      )
      .join("");
  }
  function tonePage() {
    const captions = tones.map((tone) => tr(tone[2], tone[3]));
    return (
      (equippedTone()?'<div class="toneRows"><button data-award="use" aria-pressed="'+(!!rewardTone()&&cfg.source==='tone')+'"><span>'+equippedTone()+'</span><small>'+tr('Reward','Hadiah')+'</small></button></div>':'')+
      '<div class="toneRows">' +
      names()
        .map((name, i) => {
          const selected = cfg.source === "tone" && !rewardTone() && i === cfg.tone;
          return (
            '<button data-tone="' +
            i +
            '" aria-pressed="' +
            selected +
            '"><span>' +
            name +
            "</span><small>" +
            captions[i] +
            "</small>" +
            (selected ? ico("check") : "") +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function localPage() {
    const row = active();
    let html =
      '<div class="sndActions"><button id="sndAdd">' +
      ico("plus") +
      tr("Add files", "Pilih berkas") +
      '</button><input type="file" id="sndFiles" accept="audio/*,.flac,.ogg,.wav,.mp3,.m4a,.opus,.aac" multiple hidden>';
    if (window.MediaRecorder && navigator.mediaDevices?.getUserMedia)
      html +=
        '<button id="sndRecord">' +
        ico(recording ? "stop" : "mic") +
        (recording ? tr("Stop", "Stop") : tr("Record", "Rekam")) +
        "</button>";
    html +=
      "</div><small>" +
      tr(
        "Up to 10 MB and 5 min per file. Record up to 60 s. Audio stays in this browser.",
        "Maksimal 10 MB dan 5 menit per file. Rekam hingga 60 detik. Audio disimpan di browser ini.",
      ) +
      "</small>";
    if (!loaded)
      return (
        html + "<p>" + tr("Opening your library…", "Membuka koleksi…") + "</p>"
      );
    if (!rows.length) return html;
    if (rows.length > 1)
      html += check(
        "sndShuffle",
        tr("Shuffle on each alarm", "Acak setiap alarm"),
        cfg.source === "local" && cfg.key === "random",
      );
    html +=
      '<div class="sndFiles">' +
      rows
        .map(
          (r, i) =>
            '<div><button data-track="' +
            i +
            '" aria-pressed="' +
            (cfg.source === "local" && cfg.key === r.key) +
            '"><span>' +
            safe(r.title) +
            "</span><small>" +
            clock(r.duration) +
            '</small></button><button data-remove="' +
            i +
            '" aria-label="' +
            tr("Remove ", "Hapus ") +
            safe(r.title) +
            '">' +
            ico("bin") +
            "</button></div>",
        )
        .join("") +
      "</div>";
    if (row && cfg.source === "local") {
      const { start, end } = clip(row, row.duration);
      html +=
        (row.shortClip
          ? "<small>" +
            tr(
              "Choose up to 60 s. Move Start to shift the clip.",
              "Pilih hingga 60 detik. Geser Mulai untuk memindahkan cuplikan.",
            ) +
            "</small>"
          : "") +
        '<div class="sndCut">' +
        [
          ["start", tr("Start", "Mulai"), start],
          ["end", tr("End", "Akhir"), end],
        ]
          .map(
            ([k, s, n]) =>
              "<label>" +
              s +
              ' <output id="' +
              k +
              '12">' +
              clock(n) +
              '</output><input type="range" aria-label="' +
              s +
              '" min="' +
              (k === "start" ? 0 : Math.min(start + 1, row.duration)) +
              '" max="' +
              (k === "start"
                ? Math.max(0, row.duration - 1)
                : row.shortClip
                  ? Math.min(row.duration, start + SoundKit.limits.clip)
                  : row.duration) +
              '" step="0.1" value="' +
              n +
              '" data-cut="' +
              k +
              '"></label>',
          )
          .join("") +
        "</div>";
    }
    return html;
  }
  function linkPage() {
    return (
      '<form id="sndLinkForm"><label for="sndUrl">' +
      tr("YouTube video or Spotify link", "Video YouTube atau tautan Spotify") +
      '</label><div class="sndActions"><input type="url" required maxlength="500" id="sndUrl" placeholder="https://…" autocomplete="off"><button>' +
      tr("Add", "Tambah") +
      "</button></div></form>" +
      "<small>" +
      tr(
        "Use a YouTube video you can play here. Playback requires a visible player and a connection. Classic takes over if playback fails.",
        "Pakai video YouTube yang boleh kamu putar. Pemutar harus terlihat dan online. Jika gagal, nada Klasik berbunyi.",
      ) +
      "</small>" +
      ["video", "spotify"]
        .map((k) => {
          const l = link(cfg[k]);
          if (!l) return "";
          return (
            '<div class="sndActions"><a href="' +
            safe(l.url) +
            '" rel="noopener noreferrer" target="_blank">' +
            (k === "video" ? "YouTube · " + l.id : "Spotify") +
            ' ↗</a><button data-unlink="' +
            k +
            '" aria-label="' +
            tr("Remove link", "Hapus tautan") +
            '">' +
            ico("bin") +
            "</button></div>" +
            (k === "video"
              ? check(
                  "sndVideo",
                  tr("Use video as alarm", "Gunakan video untuk alarm"),
                  cfg.source === "youtube",
                ) +
                "<small>" +
                tr(
                  "YouTube uses system output. A custom output uses Classic instead.",
                  "YouTube memakai output sistem. Jika memilih output khusus, nada Klasik dipakai.",
                ) +
                "</small>"
              : "")
          );
        })
        .join("") +
      "<p>" +
      tr(
        "Spotify links open manually. They cannot replace your alarm sound.",
        "Tautan Spotify dibuka manual dan tidak mengganti suara alarm.",
      ) +
      "</p>"
    );
  }
  function render() {
    if (!opened()) return;
    tabs();
    player();
    $("sndSource").innerHTML =
      page === "tone"
        ? tonePage()
        : page === "local"
          ? localPage()
          : linkPage();
    for (const b of panel().querySelectorAll(
      "[data-page12],#sndAdd,#sndPreview,[data-remove],[data-track]",
    ))
      b.disabled = !!recording;
    $("sndPreview").disabled = !!recording;
    if ($("sndShuffle")) $("sndShuffle").disabled = !!recording;
    if ($("sndAdd")) $("sndAdd").disabled = !!recording || !loaded || importing;
    if ($("sndRecord")) $("sndRecord").disabled = !loaded || importing;
    if (temporary)
      $("sndNotice").textContent = tr(
        "Device storage unavailable. Imported files last for this tab.",
        "Penyimpanan tidak tersedia. Berkas hanya ada di tab ini.",
      );
    $("sndLoop").checked = cfg.loop;
    $("sndFade").checked = ramp9;
    $("sndLevel").value = cfg.level;
    $("sndPct").textContent = cfg.level + "%";
    $("sndSnooze").value = cfg.snooze;
    $("sndPattern").value = cfg.pattern;
    $("sndFallback").checked = cfg.returnDefault;
    $("sndHint").textContent =
      mode === 1
        ? tr(
            "Vibrate only is selected. Choose Sound or Both on your ticket to hear an alarm.",
            "Mode Getar aktif. Pilih Suara atau Keduanya pada tiket agar alarm berbunyi.",
          )
        : "";
    if ($("sndLinkForm"))
      $("sndLinkForm").onsubmit = (e) => {
        e.preventDefault();
        const l = link($("sndUrl").value);
        if (!l)
          return notify(
            tr(
              "Use a valid YouTube video or open.spotify.com link.",
              "Pakai tautan video YouTube atau open.spotify.com yang valid.",
            ),
          );
        stopSound();
        if (l.kind === "youtube") {
          cfg.video = l.url;
          cfg.source = "youtube";
        } else cfg.spotify = l.url;
        save();
        render();
        notify(
          l.kind === "youtube"
            ? tr(
                "Video selected. Test it before you travel.",
                "Video dipilih. Tes sebelum berangkat.",
              )
            : tr("Spotify shortcut saved.", "Pintasan Spotify tersimpan."),
        );
      };
  }
  function open() {
    if (state || draw) return;
    stopSound();
    closeSearch();
    if ($("dialog").open) $("dialog").close();
    page = cfg.source === "youtube" ? "link" : cfg.source;
    panel().showModal();
    $("sndBody").scrollTop = 0;
    notify("");
    render();
    outputs();
    $("sndAdvanced").open = false;
    $("sndClose").setAttribute("aria-label", tr("Close", "Tutup"));
    $("sndTabs").setAttribute(
      "aria-label",
      tr("Sound sources", "Sumber suara"),
    );
    $("sndOutputHint").textContent = tr(
      "Connect your headphones or speaker in Bluetooth settings first. If disconnected, audio may switch to the built-in speaker.",
      "Sambungkan headphone atau speaker lewat Bluetooth. Jika terputus, suara bisa beralih ke speaker bawaan.",
    );
  }
  function select(source, values = {}) {
    stopSound();
    Object.assign(cfg, values, { source });
    save();
    render();
    notify("");
  }
  async function click(e) {
    const b = e.target.closest("button");
    if (!b) return;
    const a = b.dataset;
    if (b.id === "sndClose" || b.id === "sndDone") return panel().close();
    if (b.id === "sndPreview") return test(true);
    if (b.id === "sndRecord") return record();
    if (b.id === "sndAdd" && !importing) return $("sndFiles").click();
    if (b.id === "sndChoose") {
      try {
        const d = await navigator.mediaDevices.selectAudioOutput();
        await route(
          d.deviceId,
          d.label || tr("Selected output", "Output dipilih"),
        );
      } catch {
        notify(tr("Output unchanged.", "Output tidak berubah."));
      }
      return;
    }
    if (b.id === "sndVibrate")
      return notify(
        navigator.vibrate?.(patterns[cfg.pattern])
          ? tr("Testing vibration", "Menguji getaran")
          : tr("Vibration unavailable.", "Getaran tidak tersedia."),
      );
    if (a.page12) {
      stopSound();
      page = a.page12;
      render();
      notify("");
      $("sndTabs").querySelector('[aria-pressed="true"]').focus();
      return;
    }
    if(a.award){
      try{localStorage.removeItem('napzo.v13.standardTone')}catch{}
      return select('tone');
    }
    if (a.tone !== undefined) {
      if(equippedTone())try{localStorage.setItem('napzo.v13.standardTone',equippedTone())}catch{}
      select("tone", { tone: +a.tone });
      $("sndSource").querySelector('[aria-pressed="true"]').focus();
      return;
    }
    if (a.track !== undefined)
      return select("local", { key: rows[+a.track].key });
    if (a.remove !== undefined) {
      const row = rows[+a.remove];
      if (
        !confirm(
          tr("Remove from this browser? ", "Hapus dari browser ini? ") +
            row.title,
        )
      )
        return;
      stopSound();
      try {
        await library("delete", row.key);
      } catch {
        if (!temporary)
          return notify(
            tr("Removal failed. Try again.", "Gagal dihapus. Coba lagi."),
          );
      }
      rows = rows.filter((r) => r !== row);
      prepared = null;
      if (cfg.key === row.key || (cfg.key === "random" && rows.length <= 1))
        cfg.key = rows[0]?.key || "";
      if (!rows.length && cfg.source === "local") cfg.source = "tone";
      save();
      render();
      return;
    }
    if (a.unlink) {
      cfg[a.unlink] = "";
      select(
        a.unlink === "video" && cfg.source === "youtube" ? "tone" : cfg.source,
      );
    }
  }
  function input(e) {
    const el = e.target;
    if (el.id === "sndLevel") {
      cfg.level = +el.value;
      $("sndPct").textContent = cfg.level + "%";
      if (play) {
        updateGain(play);
        play.player?.setVolume?.(cfg.level);
      }
      save();
    }
    if (el.dataset.cut) {
      const r = active();
      if (!r) return;
      stopSound();
      const times = SoundKit.moveCut(r, el.dataset.cut, +el.value);
      for (const control of $("sndSource").querySelectorAll("[data-cut]")) {
        const edge = control.dataset.cut;
        const n = times[edge];
        if (edge === "end") {
          control.min = Math.min(r.duration, times.start + 1);
          control.max = r.shortClip
            ? Math.min(r.duration, times.start + SoundKit.limits.clip)
            : r.duration;
        }
        control.value = n;
        $(edge + "12").textContent = clock(n);
        control.setAttribute("aria-valuetext", clock(n));
      }
    }
  }
  function change(e) {
    const el = e.target;
    if (el.dataset.cut) return persist(active());
    if (el.id === "sndFiles") return importFiles([...el.files]);
    if (el.id === "sndShuffle")
      return select("local", { key: el.checked ? "random" : rows[0].key });
    if (el.id === "sndVideo") return select(el.checked ? "youtube" : "tone");
    if (el.id === "sndDevice")
      return route(el.value, el.selectedOptions[0].textContent);
    if (el.id === "sndSnooze") {
      cfg.snooze = clamp(Math.round(+el.value || 5), 1, 30);
      el.value = cfg.snooze;
    }
    if (el.id === "sndFade") {
      ramp9 = el.checked;
      save9("fade", +ramp9);
    }
    if (el.id === "sndPattern") cfg.pattern = +el.value;
    if (el.id === "sndLoop") {
      cfg.loop = el.checked;
      stopSound();
    }
    if (el.id === "sndFallback") cfg.returnDefault = el.checked;
    save();
  }
  function init() {
    window.addEventListener("napzo-style",label);
    $("soundOpen").onclick = open;
    panel().addEventListener("click", click);
    panel().addEventListener("input", input);
    panel().addEventListener("change", change);
    panel().addEventListener("close", () => {
      stopRecording(true);
      if (!state) stopSound();
      if (coverURL) URL.revokeObjectURL(coverURL);
      label();
    });
    navigator.mediaDevices?.addEventListener?.("devicechange", deviceChange);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (recording) stopRecording(false);
        if (play?.kind === "youtube") fallback(play);
      }
    });
    window.addEventListener("pagehide", () => {
      stopRecording(true);
      if (play?.test) stopSound();
    });
    load();
  }
  return { init, label, open, stop, arm, tick, test, headphones:()=>!!device&&/headphone|earphone|headset|earbud|airpods|buds|tws|in.ear/i.test(deviceName), snooze: () => cfg.snooze };
})();
