'use strict';
/* N0BODY UI: the 36px live window and its popover (mood chips, Disturb, Customize). Persists in localStorage "n0ise.n0body.v1".
   Nothing here knows about Studio: mount({slot}) can be used by any page that loads popover.js and n0body.js. */
const StudioN0body = (() => {
  const KEY = 'n0ise.n0body.v1';
  const DEFAULT = { show: true, effect: 'DITHER', grain: 45, flow: 45, depth: 65, crt: false, reverse: false, matchTheme: false, reacts: true, calm: false, paused: false };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const load = () => { try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULT }; } };

  function mount({ slot, theme, head }) {
    const mq = typeof matchMedia === 'function' ? matchMedia('(max-width:700px)') : { matches: false, addEventListener() {} };
    const prefs = load();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {} };
    slot.classList.add('n0b-dock');
    const frame = el('button', 'n0b-btn'); frame.type = 'button'; frame.setAttribute('aria-label', 'n0body. Tap to disturb'); frame.title = 'Tap to disturb n0body';
    const mini = el('canvas', 'n0b-mini'); mini.setAttribute('aria-hidden', 'true'); frame.append(mini);
    const side = el('div', 'n0b-side');
    const say = el('div', 'n0b-say', 'Watching.'); say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite');
    const mood = el('div', 'n0b-mood', 'idle');
    const btns = el('div', 'n0b-actions');
    const pauseB = el('button', 'n0b-gear', 'Pause'); pauseB.type = 'button'; pauseB.setAttribute('aria-pressed', 'false');
    const hideB = el('button', 'n0b-gear', 'Hide'); hideB.type = 'button'; hideB.title = 'Shrink n0body to a small circle';
    const more = el('button', 'n0b-gear', 'Settings'); more.type = 'button'; more.setAttribute('aria-haspopup', 'dialog'); more.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-label', 'n0body settings');
    btns.append(pauseB, hideB, more); side.append(mood, say, btns);
    const dot = el('button', 'n0b-dot'); dot.type = 'button'; dot.setAttribute('aria-label', 'Show n0body'); dot.title = 'Bring n0body back';
    const tinyC = el('canvas', 'n0b-tiny'); tinyC.setAttribute('aria-hidden', 'true'); dot.append(tinyC);
    slot.append(frame, side, dot);
    /* phone: just the circle, in the header; tap it for the mood and settings popover */
    const phone = () => !!(head && mq.matches);
    const place = () => { if (phone()) head.append(dot); else slot.append(dot); };
    const anchor = () => (phone() ? dot : more);
    const optionsOf = () => ({ effect: prefs.effect, grain: prefs.grain, flow: prefs.flow, depth: prefs.depth, crt: prefs.crt, reverse: prefs.reverse || (prefs.matchTheme && (theme ? theme() === 'dark' : true)), calm: prefs.calm, reacts: prefs.reacts });
    let pop = null, chipsUpdate = () => {}, sayT = 0;
    const small = N0body.create({ canvas: mini, size: 200, crisp: true, ignoreReduced: true, options: optionsOf(), fps: 30,
      onMood: m => { mood.textContent = m.toLowerCase(); chipsUpdate(m); },
      onNote: t => { say.textContent = t; say.classList.remove('fresh'); void say.offsetWidth; say.classList.add('fresh'); clearTimeout(sayT); sayT = setTimeout(() => { say.textContent = 'Watching.'; }, 6000); } });
    /* the collapsed circle is a second, live n0body (same look, cropped to the face) */
    const tiny = N0body.create({ canvas: tinyC, size: 36, crop: [22, 14, 116, 116], crisp: true, ignoreReduced: true, options: optionsOf(), fps: 24 });
    frame.onclick = () => small.poke();
    dot.onclick = () => { if (phone()) togglePop(); else setShow(true); };
    const apply = () => { save(); small.setOptions(optionsOf()); tiny.setOptions(optionsOf()); };
    /* animate constantly unless paused: only the visible body runs */
    const run = () => {
      pauseB.textContent = prefs.paused ? 'Play' : 'Pause'; pauseB.setAttribute('aria-pressed', String(!!prefs.paused));
      const wide = prefs.show && !phone(), a = wide ? small : tiny, b = wide ? tiny : small;
      b.pause(); if (prefs.paused) a.pause(); else a.resume(); a.redraw();
    };
    const setPaused = on => { prefs.paused = on; save(); run(); };
    function setShow(on) { prefs.show = on; save(); slot.classList.toggle('collapsed', !on); if (!on) pop?.close(); run(); }
    pauseB.onclick = () => setPaused(!prefs.paused);
    hideB.onclick = () => setShow(false);
    slot.classList.toggle('collapsed', !prefs.show); run();

    function openPop() {
      pop = StudioPopover.open({ anchor: anchor(), label: 'n0body settings', className: 'n0b-pop', width: 248, onClose: () => { pop = null; chipsUpdate = () => {}; } });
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
      sw('Expanded', 'show', 'Off shrinks n0body to a small circle. Tap the circle to bring it back.');
      const acts = el('div', 'n0b-row');
      const pauseBtn = el('button', 'softbtn', prefs.paused ? 'Play' : 'Pause'); pauseBtn.type = 'button';
      pauseBtn.onclick = () => { setPaused(!prefs.paused); pauseBtn.textContent = prefs.paused ? 'Play' : 'Pause'; };
      const png = el('button', 'softbtn', 'Save PNG'); png.type = 'button'; png.onclick = () => small.save();
      acts.append(pauseBtn, png); adv.append(acts);
      body.append(moods, row, more2, adv);
      pop.place();
    }
    const togglePop = () => { if (pop && StudioPopover.current === pop) pop.close(true); else openPop(); };
    more.onclick = togglePop;
    const mode = () => { pop?.close(); place(); slot.classList.toggle('collapsed', !prefs.show); run(); };
    mq.addEventListener?.('change', mode); place(); run();
    const api = {
      react: (ev, note) => { small.react(ev, note); tiny.react(ev, note); },
      get prefs() { return prefs; },
      get show() { return prefs.show; }, setShow,
      get tiny() { return tiny; }, get dot() { return dot; }, get mini() { return small; }, get big() { return small; }, get button() { return more; }, get frame() { return frame; },
      destroy() { pop?.close(); small.destroy(); tiny.destroy(); slot.textContent = ''; }
    };
    return api;
  }
  return { mount, KEY, DEFAULT };
})();
