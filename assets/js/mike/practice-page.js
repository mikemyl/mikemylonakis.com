(() => {
  const $ = (id) => document.getElementById(id);
  const TITLES = { key: 'Key of the day', chain: 'Chain the patterns', improvise: 'Improvise', song: 'Song' };

  const store = { level: { sub: 0, bpm: Practice.FIRST_BPM }, log: [], song: '', melody: '', lick: '', subClicks: false, drone: 'chord' };
  try { Object.assign(store, JSON.parse(localStorage.getItem('practice') || '{}')); } catch (e) { /* no storage */ }
  const save = () => { try { localStorage.setItem('practice', JSON.stringify(store)); } catch (e) { /* no storage */ } };

  const today = () => Practice.dayNumber(new Date());
  const key = () => Practice.keyOfDay(today());
  const sub = () => Practice.SUBS[store.level.sub];

  // ---- sound ----
  let ctx = null;
  const audio = () => {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const tone = (hz, at, length, gain) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = hz;
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + length);
    o.connect(g).connect(ctx.destination);
    o.start(at); o.stop(at + length + 0.02);
  };
  const chime = () => { const t = audio().currentTime; tone(660, t, 0.25, 0.3); tone(880, t + 0.2, 0.5, 0.3); };

  const metro = { timer: null, next: 0, i: 0 };
  const metroTick = () => {
    const per = sub().perBeat, gap = 60 / store.level.bpm / per;
    while (metro.next < ctx.currentTime + 0.12) {
      const beat = metro.i % per === 0;
      if (beat) tone(1500, metro.next, 0.05, 0.5);
      else if (store.subClicks) tone(900, metro.next, 0.05, 0.18);
      metro.next += gap; metro.i++;
    }
  };
  const metroStop = () => { clearInterval(metro.timer); metro.timer = null; };
  const metroStart = () => {
    metroStop();
    metro.next = audio().currentTime + 0.1; metro.i = 0;
    metro.timer = setInterval(metroTick, 25);
  };

  // Voices: semitones above the tonic, and level. The levels are from a measurement of a chord drone
  // recording: a strong low tonic, its octaves, and a quiet 3rd and 5th.
  const DRONES = {
    chord: { label: 'Major chord', voices: [[-12, 0.15], [0, 1], [7, 0.1], [12, 0.26], [16, 0.03], [19, 0.07], [24, 0.18], [28, 0.08], [31, 0.035], [40, 0.055]] },
    root: { label: 'Root only', voices: [[-12, 0.15], [0, 1], [12, 0.26], [24, 0.18]] },
  };
  let drone = null;
  const droneStop = () => {
    if (!drone) return;
    drone.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    drone.oscs.forEach((o) => o.stop(ctx.currentTime + 1));
    drone = null;
  };
  const droneStart = () => {
    droneStop();
    const hz = Practice.droneHz(key()), a = audio();
    const gain = a.createGain(), swell = a.createGain(), lfo = a.createOscillator(), depth = a.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(0.3, a.currentTime, 0.5);
    lfo.frequency.value = 0.11; depth.gain.value = 0.18;      // slow change of loudness
    lfo.connect(depth).connect(swell.gain); lfo.start();
    swell.connect(gain).connect(a.destination);
    const oscs = [lfo];
    for (const [semitones, level] of (DRONES[store.drone] || DRONES.chord).voices) {
      for (const cents of [-4, 4]) {                           // two sines, a little apart: a slow beat
        const o = a.createOscillator(), g = a.createGain();
        o.frequency.value = hz * 2 ** (semitones / 12 + cents / 1200); g.gain.value = level / 2;
        o.connect(g).connect(swell); o.start();
        oscs.push(o);
      }
    }
    drone = { gain, oscs };
  };
  const silence = () => { metroStop(); droneStop(); };

  // ---- session ----
  let session = null;   // { blocks, i, left (ms), deadline (ms or null when paused), minutes }
  let ticker = null, lock = null;

  const clock = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const left = () => (session.deadline ? session.deadline - Date.now() : session.left);

  const begin = (minutes) => {
    audio();
    session = { blocks: Practice.plan(minutes), i: -1, minutes };
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then((l) => { lock = l; }).catch(() => {});
    ticker = setInterval(tick, 250);
    advance();
  };
  const end = (done) => {
    silence();
    clearInterval(ticker);
    if (lock) { lock.release(); lock = null; }
    if (done) { store.log.push({ day: today(), minutes: session.minutes }); save(); }
    session = null;
    render(done ? 'Session done.' : '');
  };
  const advance = () => {
    silence();
    session.i++;
    if (session.i >= session.blocks.length) { chime(); end(true); return; }
    if (session.i > 0) chime();
    session.left = session.blocks[session.i].minutes * 60000;
    session.deadline = Date.now() + session.left;
    render();
  };
  const tick = () => {
    if (!session) return;
    if (session.deadline && left() <= 0) { advance(); return; }
    $('clock').textContent = clock(left());
  };

  // ---- views ----
  const levelText = () => `${sub().name} at ${store.level.bpm} bpm`;
  const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toggle = (act, on, label) => `<button type="button" class="btn${on ? ' on' : ''}" data-act="${act}" aria-pressed="${on}">${label}</button>`;

  const body = {
    key: () => `
      <p>Write the seven notes of <b>${key()} major</b> on paper. Then write the seven chords of the key, and the three notes of each chord.</p>
      <div class="row"><button type="button" class="btn" data-act="answer">Show the answer</button></div>
      <div id="answer" hidden>
        <p class="big">${Practice.scale(key()).join(' ')}</p>
        <div class="triads">${Practice.chords(key()).map((name, i) => `<span><b>${name}</b>${Practice.triads(key())[i].join(' ')}</span>`).join('')}</div>
        <p class="note">Each chord is a scale note, plus each second note above it: 1 3 5, 2 4 6, 3 5 7, and so on.</p>
      </div>`,
    chain: () => {
      const pc = Practice.pitchClass(key());
      const frets = [1, 2, 3, 4, 5, 6, 7].map((n) => `<span><small>${n}</small>${Patterns.startFret(pc, n)}</span>`).join('');
      return `
      <p>Down pattern 1, up pattern 2, down pattern 3, and so on, in <b>${key()} major</b>. Play <b>${levelText()}</b>.</p>
      <div class="frets" aria-label="Fret on the low E string where each pattern starts">${frets}</div>
      <p class="note">Pattern number and its first fret on the low E string. <a href="/tools/major-scale-patterns/" data-act="sheet">Open the cheatsheet in ${key()}</a>.</p>
      <div class="row">
        ${toggle('metro', !!metro.timer, metro.timer ? 'Stop metronome' : 'Start metronome')}
        <button type="button" class="btn" data-act="slower" aria-label="4 bpm slower">−</button>
        <span class="bpm">${store.level.bpm}</span>
        <button type="button" class="btn" data-act="faster" aria-label="4 bpm faster">+</button>
        ${toggle('subClicks', store.subClicks, `Click the ${sub().name}`)}
      </div>
      <p class="note">The click is the beat. You play ${sub().perBeat} notes for each click.</p>
      <div class="row"><button type="button" class="btn" data-act="clean">Clean run: next level</button></div>
      <p class="note">A clean run is all seven patterns with no stop and no wrong note. If it is not clean, stay at this tempo.</p>`;
    },
    improvise: () => `
      <p>Start the drone and play in <b>${key()} major</b>.</p>
      <div class="row">${toggle('drone', !!drone, drone ? 'Stop drone' : `Start ${key()} drone`)}</div>
      <div class="row">${Object.entries(DRONES).map(([id, d]) => `<button type="button" class="btn${store.drone === id ? ' on' : ''}" data-act="droneType" data-value="${id}" aria-pressed="${store.drone === id}">${d.label}</button>`).join('')}</div>
      <div class="step">
        <p class="label">First 2 minutes: the lick of the week</p>
        <label class="field"><span class="note">Its name or source, and its scale degrees. Keep it for 7 days.</span>
          <input type="text" data-store="lick" value="${esc(store.lick)}" placeholder="Example: Korey week 37, 5 6 1 | 3 2 1"></label>
        <ol>
          <li>Play it in ${key()} major. Say the degrees.</li>
          <li>Change it: a different rhythm, then a different last note.</li>
          <li>Play it in a second pattern.</li>
        </ol>
      </div>
      <div class="step">
        <p class="label">Then: today's limit</p>
        <p class="big">${Practice.limitOfDay(today())}</p>
        <p class="note">Use the lick between your own phrases. Leave rests. A short phrase that you can sing is better than a long run.</p>
      </div>`,
    song: () => `
      <p>Find the <b>vocal melody</b> of a song by ear, from a recording. Only the melody: one note at a time, the line that the singer sings.</p>
      <ol>
        <li>Play 2 to 5 seconds of the recording. Loop them. Use 0.75 speed if necessary.</li>
        <li>Sing the phrase.</li>
        <li>Find it on the guitar.</li>
        <li>Play it with the recording. Your notes must be the same as the singer's notes.</li>
        <li>Write its scale degrees below.</li>
      </ol>
      <label class="field"><span class="label">Bookmark: song and time where you stopped</span>
        <input type="text" data-store="song" value="${esc(store.song)}" placeholder="Example: How Far I'll Go, 0:48"></label>
      <label class="field"><span class="label">The melody so far: key, first note, scale degrees</span>
        <textarea data-store="melody" rows="5" placeholder="Example: key E, starts on degree 3&#10;3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3 2 2">${esc(store.melody)}</textarea></label>
      <p class="note">The page keeps one song. When the song is complete, copy the melody to your notes and start the next song.</p>`,
  };

  const renderRun = () => {
    const block = session.blocks[session.i];
    $('app').innerHTML = `
      <div class="run">
        <p class="label">Block ${session.i + 1} of ${session.blocks.length}</p>
        <div class="head"><h2>${TITLES[block.id]}</h2><span class="clock" id="clock">${clock(left())}</span></div>
        ${body[block.id]()}
        <div class="row end">
          ${toggle('pause', !session.deadline, session.deadline ? 'Pause' : 'Resume')}
          <button type="button" class="btn" data-act="next">Next block</button>
          <button type="button" class="btn quiet" data-act="stop">Stop session</button>
        </div>
      </div>`;
  };

  const renderIdle = (message) => {
    const day = today();
    const days = store.log.map((x) => x.day);
    const run = Practice.streak(days, day);
    const dots = Array.from({ length: 14 }, (_, i) => day - 13 + i)
      .map((d) => `<span class="${days.includes(d) ? 'done' : ''}${d === day ? ' today' : ''}"></span>`).join('');
    $('app').innerHTML = `
      ${message ? `<p class="flash" role="status">${message}</p>` : ''}
      <div class="today">
        <p class="label">Today</p>
        <p class="big"><b>${key()} major</b> · ${levelText()}</p>
        <p>${Practice.limitOfDay(day)}</p>
      </div>
      <div class="row">
        <button type="button" class="btn primary" data-act="start20">Start: 20 minutes</button>
        <button type="button" class="btn" data-act="start5">Start: 5 minutes</button>
      </div>
      <div>
        <p class="label">Last 14 days · streak ${run} ${run === 1 ? 'day' : 'days'}</p>
        <div class="dots" aria-hidden="true">${dots}</div>
      </div>`;
  };

  const render = (message) => (session ? renderRun() : renderIdle(message));

  const actions = {
    start20: () => begin(20),
    start5: () => begin(5),
    answer: () => { $('answer').hidden = false; },
    metro: () => { if (metro.timer) metroStop(); else metroStart(); render(); },
    slower: () => { store.level.bpm = Math.max(40, store.level.bpm - 4); save(); render(); },
    faster: () => { store.level.bpm = Math.min(200, store.level.bpm + 4); save(); render(); },
    clean: () => { store.level = Practice.nextLevel(store.level, true); save(); if (metro.timer) metroStart(); render(); },
    drone: () => { if (drone) droneStop(); else droneStart(); render(); },
    droneType: (el) => { store.drone = el.dataset.value; save(); if (drone) droneStart(); render(); },
    subClicks: () => { store.subClicks = !store.subClicks; save(); render(); },
    pause: () => {
      if (session.deadline) { session.left = left(); session.deadline = null; silence(); }
      else session.deadline = Date.now() + session.left;
      render();
    },
    next: advance,
    stop: () => end(false),
    sheet: () => {
      try {
        const sheet = JSON.parse(localStorage.getItem('na-position') || '{}');
        localStorage.setItem('na-position', JSON.stringify({ ...sheet, key: Practice.pitchClass(key()) }));
      } catch (e) { /* no storage */ }
    },
  };

  $('app').addEventListener('click', (event) => {
    const el = event.target.closest('[data-act]');
    if (el) actions[el.dataset.act](el);
  });
  $('app').addEventListener('input', (event) => {
    const field = event.target.dataset.store;
    if (field) { store[field] = event.target.value; save(); }
  });

  render();
})();
