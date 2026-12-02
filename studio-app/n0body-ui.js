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
    slot.classList.add('n0b-dock');
    const frame = el('button', 'n0b-btn'); frame.type = 'button'; frame.setAttribute('aria-label', 'n0body. Tap to disturb'); frame.title = 'Tap to disturb n0body';
    const mini = el('canvas', 'n0b-mini'); mini.setAttribute('aria-hidden', 'true'); frame.append(mini);
    const side = el('div', 'n0b-side');
    const say = el('div', 'n0b-say', 'Watching.'); say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite');
    const mood = el('div', 'n0b-mood', 'idle');
    const btns = el('div', 'n0b-actions');
    const more = el('button', 'n0b-gear', 'Settings'); more.type = 'button'; more.setAttribute('aria-haspopup', 'dialog'); more.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-label', 'n0body settings');
    btns.append(more); side.append(mood, say, btns);
    slot.append(frame, side);
    const btn = more;
    const optionsOf = () => ({ effect: prefs.effect, grain: prefs.grain, flow: prefs.flow, depth: prefs.depth, crt: prefs.crt, reverse: prefs.reverse || (prefs.matchTheme && (theme ? theme() === 'dark' : true)), calm: prefs.calm, reacts: prefs.reacts });
    let pop = null, chipsUpdate = () => {}, sayT = 0;
    const small = N0body.create({ canvas: mini, size: 112, options: optionsOf(), fps: 20,
      onMood: m => { mood.textContent = m.toLowerCase(); chipsUpdate(m); },
      onNote: t => { say.textContent = t; say.classList.remove('fresh'); void say.offsetWidth; say.classList.add('fresh'); clearTimeout(sayT); sayT = setTimeout(() => { say.textContent = 'Watching.'; }, 6000); } });
    if (prefs.paused) small.pause();
    frame.onclick = () => small.poke();
    const bodies = () => [small];
    const apply = () => { save(); small.setOptions(optionsOf()); };
    const setShow = on => { prefs.show = on; save(); slot.hidden = !on; if (!on) { pop?.close(); small.pause(); } else if (!prefs.paused) small.resume(); };
    slot.hidden = !prefs.show;

    function openPop() {
      pop = StudioPopover.open({ anchor: btn, label: 'n0body settings', className: 'n0b-pop', width: 248, onClose: () => { pop = null; chipsUpdate = () => {}; } });
      const body = pop.body;
      const status = el('div', 'n0b-status'); status.setAttribute('role', 'status');
      const moods = el('div', 'n0b-chips'); moods.setAttribute('role', 'group'); moods.setAttribute('aria-label', 'Mood');
      const chipBtn = (parent, label, run, pressed) => { const b = el('button', '', label); b.type = 'button'; b.setAttribute('aria-pressed', String(!!pressed)); b.onclick = run; parent.append(b); return b; };
      const moodBtns = N0body.moods.map(m => chipBtn(moods, m.toLowerCase(), () => { small.setMood(m); paintMood(m); }, m === small.mood));
      const paintMood = m => { moodBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(N0body.moods[i] === m))); status.textContent = 'mood: ' + m.toLowerCase(); };
      chipsUpdate = paintMood; paintMood(small.mood);
      const row = el('div', 'n0b-row'); const disturb = el('button', 'softbtn', 'Disturb'); disturb.type = 'button'; disturb.onclick = () => small.poke(); row.append(disturb, status);
      const more2 = el('button', 'n0b-more', 'Customize'); more2.type = 'button'; more2.setAttribute('aria-expanded', 'false');
      const adv = el('div', 'n0b-adv'); adv.hidden = true;
      more2.onclick = () => { adv.hidden = !adv.hidden; more2.setAttribute('aria-expanded', String(!adv.hidden)); pop.place(); };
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
      pauseBtn.onclick = () => { prefs.paused = !prefs.paused; save(); prefs.paused ? small.pause() : small.resume(); pauseBtn.textContent = prefs.paused ? 'Play' : 'Pause'; };
      const png = el('button', 'softbtn', 'Save PNG'); png.type = 'button'; png.onclick = () => small.save();
      acts.append(pauseBtn, png); adv.append(acts);
      body.append(moods, row, more2, adv);
      pop.place();
    }
    btn.onclick = () => { if (pop && StudioPopover.current === pop) pop.close(true); else openPop(); };
    const api = {
      react: (ev, note) => small.react(ev, note),
      get prefs() { return prefs; },
      get show() { return prefs.show; }, setShow,
      get mini() { return small; }, get big() { return small; }, get button() { return btn; }, get frame() { return frame; },
      destroy() { pop?.close(); small.destroy(); slot.textContent = ''; }
    };
    return api;
  }
  return { mount, KEY, DEFAULT };
})();
