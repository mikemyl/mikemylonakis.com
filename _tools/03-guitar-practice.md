---
title:  "Guitar practice session"
permalink: /tools/guitar-practice/
excerpt: "A guitar practice session with fixed blocks: the key of the day, the major scale patterns with a metronome, improvisation on a drone, and a song"
classes: wide
comments: false
share: false
last_modified_at: 2026-11-23T14:00:00+02:00
---
<style>
  .prs {
    --ink: #17211c; --muted: #5d6b63; --line: #d3dad4; --surface: #ffffff; --soft: #e7ebe5;
    --root: #b3243f; --na: #1b6a86;
    color: var(--ink); display: flex; flex-direction: column; gap: 1.5rem; max-width: 40rem;
  }
  .prs #app, .prs .run, .prs .today { display: flex; flex-direction: column; gap: 1rem; }
  .prs .today { gap: 0.3rem; }
  .prs h2 { margin: 0; padding: 0; border: 0; font-size: 1.4em; }
  .prs p { margin: 0; }
  .prs .lede, .prs .note { color: var(--muted); }
  .prs .note { font-size: 0.85rem; }
  .prs .label { margin: 0 0 0.3rem; font-size: 0.7rem; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); }
  .prs .big { font-size: 1.25rem; line-height: 1.4; }
  .prs .head { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; }
  .prs .clock { font-size: 2.6rem; font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1; }
  .prs .row { display: flex; flex-wrap: wrap; gap: 0.6rem; align-items: center; }
  .prs .row.end { padding-top: 1rem; border-top: 1px solid var(--line); }
  .prs .btn {
    font: inherit; font-size: 0.95rem; color: var(--ink); margin: 0; cursor: pointer;
    background: var(--surface); border: 1px solid var(--line); border-radius: 6px;
    padding: 0.5rem 0.9rem; min-height: 2.9rem; min-width: 2.9rem;
  }
  .prs .btn.primary, .prs .btn.on { background: var(--ink); border-color: var(--ink); color: var(--surface); }
  .prs .btn.quiet { border-color: transparent; color: var(--muted); margin-left: auto; }
  .prs :focus-visible { outline: 2px solid var(--na); outline-offset: 2px; }
  .prs .bpm { font-size: 1.4rem; font-weight: 700; font-variant-numeric: tabular-nums; min-width: 3ch; text-align: center; }
  .prs .frets { display: grid; grid-template-columns: repeat(7, 1fr); gap: 0.3rem; }
  .prs .frets span { display: flex; flex-direction: column; align-items: center; background: var(--soft); border-radius: 6px; padding: 0.3rem 0; font-size: 1.2rem; font-weight: 700; font-variant-numeric: tabular-nums; }
  .prs .frets small { font-size: 0.65rem; font-weight: 600; color: var(--muted); }
  .prs .triads { display: grid; grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr)); gap: 0.4rem; }
  .prs .triads span { display: flex; flex-direction: column; background: var(--soft); border-radius: 6px; padding: 0.35rem 0.6rem; font-variant-numeric: tabular-nums; }
  .prs .board { background: var(--soft); border-radius: 10px; padding: 0.5rem; overflow-x: auto; }
  .prs .board svg { display: block; width: 100%; min-width: 20rem; height: auto; }
  .prs .board text { text-anchor: middle; dominant-baseline: central; font-variant-numeric: tabular-nums; pointer-events: none; }
  .prs .wire { stroke: #a3aea7; }
  .prs .str { stroke: #6f7c74; }
  .prs .sname { fill: var(--muted); font-size: 13px; font-weight: 600; }
  .prs .fnum { fill: var(--muted); font-size: 12px; }
  .prs .dot circle { fill: var(--ink); stroke: var(--ink); stroke-width: 2; }
  .prs .dot text { fill: #ffffff; font-size: 15px; font-weight: 700; }
  .prs .dot.tap { cursor: pointer; }
  .prs .dot.hit circle { fill: var(--na); stroke: var(--na); }
  .prs .dot.miss circle { fill: var(--root); stroke: var(--root); }
  .prs .dot.ask circle { fill: #ffffff; stroke: var(--root); stroke-width: 4; }
  .prs .dot.ask text { fill: var(--root); }
  .prs .btn:disabled { opacity: 0.4; cursor: default; }
  .prs .btn.on:disabled { opacity: 1; }
  .prs .field { display: flex; flex-direction: column; margin: 0; }
  .prs .step { display: flex; flex-direction: column; gap: 0.5rem; padding-left: 0.9rem; border-left: 2px solid var(--line); }
  .prs textarea { resize: vertical; font-variant-numeric: tabular-nums; line-height: 1.5; }
  .prs input[type="text"], .prs textarea {
    display: block; width: 100%; margin: 0; font: inherit; font-size: 0.95rem; color: inherit; box-shadow: none;
    background: var(--surface); border: 1px solid var(--line); border-radius: 6px; padding: 0.5rem 0.6rem; height: auto;
  }
  .prs .dots { display: grid; grid-template-columns: repeat(14, 1fr); gap: 0.3rem; max-width: 22rem; }
  .prs .dots span { aspect-ratio: 1; border-radius: 4px; background: var(--line); }
  .prs .dots span.done { background: var(--ink); }
  .prs .dots span.today { outline: 2px solid var(--root); outline-offset: 1px; }
  .prs .flash { padding: 0.6rem 0.8rem; border-left: 3px solid var(--root); background: var(--soft); }
  .prs ol { margin: 0; padding-left: 1.2rem; display: flex; flex-direction: column; gap: 0.4rem; }
  .prs li { margin: 0; }
  .prs section { display: flex; flex-direction: column; gap: 0.6rem; }
  .prs section h2 { font-size: 1.1em; }
</style>

<div class="prs">
  <p class="lede">One button, no decisions. The page gives the key, the tempo and the limit for today. Push start and play.</p>

  <div id="app"></div>

  <section>
    <h2 id="rules">Rules</h2>
    <ol>
      <li>A session of 5 minutes counts. Start the short session on a bad day.</li>
      <li>The key changes each day, up a 4th. Do not select the key.</li>
      <li>The tempo goes up only after a clean run. If the run is not clean, the tempo stays.</li>
      <li>Do not skip the improvisation block. It is the block that you do not have yet.</li>
    </ol>
    <p class="note">The page keeps the log, the tempo and the song in this browser only.</p>
  </section>
</div>

<script type="text/javascript" src="{{site.baseurl}}/assets/js/mike/scale-patterns.js?v={{ site.time | date: '%s' }}"></script>
<script type="text/javascript" src="{{site.baseurl}}/assets/js/mike/practice.js?v={{ site.time | date: '%s' }}"></script>
<script type="text/javascript" src="{{site.baseurl}}/assets/js/mike/practice-page.js?v={{ site.time | date: '%s' }}"></script>
