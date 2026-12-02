'use strict';
/* N0BODY UI: the 36px live window and its popover (mood chips, Disturb, Customize). Persists in localStorage "n0ise.n0body.v1".
   Nothing here knows about Studio: mount({slot}) can be used by any page that loads popover.js and n0body.js. */
const StudioN0body = (() => {
  const KEY = 'n0ise.n0body.v1';
  const DEFAULT = { show: true, effect: 'DITHER', grain: 45, flow: 45, depth: 65, crt: false, reverse: false, matchTheme: false, reacts: true, calm: false, paused: false };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const load = () => { try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULT }; } };

  function mount({ slot, theme }) {
    const prefs = load();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} };
    const btn = el('button', 'n0b-btn'); btn.type = 'button'; btn.setAttribute('aria-label', 'n0body companion'); btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false'); btn.title = 'n0body';
    const mini = el('canvas', 'n0b-mini'); mini.setAttribute('aria-hidden', 'true'); btn.append(mini);
    slot.append(btn);
    const optionsOf = () => ({ effect: prefs.effect, grain: prefs.grain, flow: prefs.flow, depth: prefs.depth, crt: prefs.crt, reverse: prefs.reverse || (prefs.matchTheme && (theme ? theme() === 'dark' : true)), calm: prefs.calm, reacts: prefs.reacts });
    let big = null, pop = null, chipsUpdate = () => {};
    const small = N0body.create({ canvas: mini, size: 34, crop: [20, 8, 120, 120], options: optionsOf(), onMood: m => { chipsUpdate(m); } });
    if (prefs.paused) small.pause();
    const bodies = () => [small, big].filter(Boolean);
    const apply = () => { save(); for (const b of bodies()) b.setOptions(optionsOf()); };
    const setShow = on => { prefs.show = on; save(); slot.hidden = !on; if (!on) { pop?.close(); small.pause(); } else if (!prefs.paused) small.resume(); };
    slot.hidden = !prefs.show;

    function openPop() {
      pop = StudioPopover.open({ anchor: btn, label: 'n0body', className: 'n0b-pop', width: 248, onClose: () => { big?.destroy(); big = null; pop = null; chipsUpdate = () => {}; } });
      const body = pop.body;
      const view = el('canvas', 'n0b-view'); view.setAttribute('role', 'img'); view.setAttribute('aria-label', 'n0body, a three-eyed pixel ghost');
      big = N0body.create({ canvas: view, size: 160, options: optionsOf(), onMood: m => chipsUpdate(m) });
      big.setMood(small.mood); if (small.mood === 'IDLE') big.setMood('IDLE');
      if (prefs.paused) big.pause();
      view.addEventListener('pointerdown', () => bodies().forEach(b => b.poke()));
      const status = el('div', 'n0b-status'); status.setAttribute('role', 'status');
      const moods = el('div', 'n0b-chips'); moods.setAttribute('role', 'group'); moods.setAttribute('aria-label', 'Mood');
      const chipBtn = (parent, label, run, pressed) => { const b = el('button', '', label); b.type = 'button'; b.setAttribute('aria-pressed', String(!!pressed)); b.onclick = run; parent.append(b); return b; };
      const moodBtns = N0body.moods.map(m => chipBtn(moods, m.toLowerCase(), () => { bodies().forEach(b => b.setMood(m)); paintMood(m); }, m === small.mood));
      const paintMood = m => { moodBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(N0body.moods[i] === m))); status.textContent = 'mood: ' + m.toLowerCase(); };
      chipsUpdate = paintMood; paintMood(small.mood);
      const row = el('div', 'n0b-row'); const disturb = el('button', 'softbtn', 'Disturb'); disturb.type = 'button'; disturb.onclick = () => bodies().forEach(b => b.poke()); row.append(disturb, status);

      const more = el('button', 'n0b-more', 'Customize'); more.type = 'button'; more.setAttribute('aria-expanded', 'false');
      const adv = el('div', 'n0b-adv'); adv.hidden = true;
      more.onclick = () => { adv.hidden = !adv.hidden; more.setAttribute('aria-expanded', String(!adv.hidden)); pop.place(); };
      const label = t => el('div', 'chroma-label', t);
      adv.append(label('PRINT'));
      const fx = el('div', 'n0b-chips'); fx.setAttribute('role', 'group'); fx.setAttribute('aria-label', 'Print process');
      const fxBtns = N0body.effects.map(f => chipBtn(fx, f.toLowerCase(), () => { prefs.effect = f; fxBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(N0body.effects[i] === f))); apply(); }, f === prefs.effect));
      adv.append(fx);
      for (const [k, name] of [['grain', 'Grain'], ['flow', 'Flow'], ['depth', 'Relief']]) {
        const l = el('label', 'n0b-slider'); const t = el('span', '', name), r = document.createElement('input');
        r.type = 'range'; r.min = 0; r.max = 100; r.value = prefs[k]; r.setAttribute('aria-label', name);
        r.oninput = () => { prefs[k] = r.valueAsNumber; apply(); };
        l.append(t, r); adv.append(l);
      }
      const sw = (name, key, hint) => { const l = el('label', 'n0b-sw'); const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!prefs[key]; c.setAttribute('aria-label', name); if (hint) l.title = hint;
        c.onchange = () => { prefs[key] = c.checked; if (key === 'show') setShow(c.checked); else apply(); }; l.append(el('span', '', name), c); adv.append(l); return c; };
      sw('CRT display', 'crt'); sw('Reverse ink', 'reverse'); sw('Match theme', 'matchTheme', 'Light ink on the dark interface');
      sw('Reacts to my work', 'reacts', 'Moods follow what you do: new layer, save, undo, delete…'); sw('Calm mode', 'calm', 'No animation. One still frame per change.');
      sw('Show in inspector', 'show', 'Hide the widget. Bring it back from the Studio menu.');
      const acts = el('div', 'n0b-row');
      const pauseBtn = el('button', 'softbtn', prefs.paused ? 'Play' : 'Pause'); pauseBtn.type = 'button';
      pauseBtn.onclick = () => { prefs.paused = !prefs.paused; save(); for (const b of bodies()) prefs.paused ? b.pause() : b.resume(); pauseBtn.textContent = prefs.paused ? 'Play' : 'Pause'; };
      const png = el('button', 'softbtn', 'Save PNG'); png.type = 'button'; png.onclick = () => big.save();
      acts.append(pauseBtn, png); adv.append(acts);
      body.append(view, moods, row, more, adv);
      pop.place();
    }
    btn.onclick = () => { if (pop && StudioPopover.current === pop) pop.close(true); else openPop(); };
    const api = {
      react: ev => bodies().forEach(b => b.react(ev)),
      get prefs() { return prefs; },
      get show() { return prefs.show; }, setShow,
      get mini() { return small; }, get big() { return big; }, get button() { return btn; },
      destroy() { pop?.close(); small.destroy(); btn.remove(); }
    };
    return api;
  }
  return { mount, KEY, DEFAULT };
})();
