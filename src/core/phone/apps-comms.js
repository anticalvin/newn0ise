// Messages, Phone (calls and contacts) and Alerts. Contacts are real people: the authored few plus anyone you have met in the world, and their pins follow where they actually are.
import { W, H } from './kit.js';
import { hh } from './store.js';
import { fmtDist } from './os.js';

const REPLIES = ['On my way.', 'Where are you?', 'Thanks!', 'Talk later.'];
const roleOf = (st, name) => (st.contacts().find(c => c.name === name) || {}).role || 'Unknown';

export function commsApps(host) {
  const st = host.store;
  const thread = (os, name) => { os.push('thread', name); };
  return [
    { id: 'messages', title: 'Messages',
      draw(os, k, page) { let y = k.startScroll(); const ts = st.threads(); for (const t of ts) { const m = t.last; y = k.row('thread-' + t.from, t.from, y, () => thread(os, t.from), { avatar: t.from, sub: (m.out ? 'You: ' : '') + m.text, value: t.unread ? t.unread + ' new' : hh(m.t), valueColor: t.unread ? k.P.accent : undefined, h: 68, bold: !!t.unread }); }
        if (!ts.length) { k.glyph('messages', W / 2, y + 90, 54, k.P.muted, 1.4); k.text('No conversations yet', W / 2, y + 144, 17, k.P.text, 650, 'center'); k.text('Messages from people and places show up here.', W / 2, y + 168, 13, k.P.muted, 500, 'center'); }
        k.endScroll(y); } },
    { id: 'thread', title: (os, page) => page.data, focus: () => 'compose',
      onOpen(os, page) { st.markRead(page.data); page.stick = true; }, text(os, draft) { os.sendMessage(draft); },
      draw(os, k, page) { const P = k.P, name = page.data; if (page.stick) page.scroll = 1e6; let y = k.startScroll(98, 560); const ms = st.thread(name); let last = -9;
        for (const m of ms) { if (m.t - last > 0.25 || m.t < last) { k.text(hh(m.t), W / 2, y + 9, 10.5, P.muted, 600, 'center'); y += 22; } last = m.t; const lines = k.wrap(m.text, 238, 14.5), h = lines.length * 19 + 20, mw = Math.min(262, Math.max(...lines.map(l => k.measure(l, 14.5)), 30) + 28), x = m.out ? 343 - mw : 17;
          k.rect(x, y, mw, h, m.out ? P.accent : P.card, 18); if (!m.out && !P.dark) { k.g.strokeStyle = P.border; k.rr(x + .5, y + .5, mw - 1, h - 1, 18); k.g.stroke(); } lines.forEach((l, i) => k.text(l, x + 14, y + 20 + i * 19 - 1, 14.5, m.out ? '#fff' : P.text, 450)); y += h + 8;
          if (m.loc) y = k.row('loc-' + m.n, m.loc.name || 'Location', y, () => { host.setPin(m.loc); os.push('map'); }, { icon: 'pin', sub: 'Open in Maps', h: 48 }); }
        const call = host.callable(name); y = k.row('call-' + name, 'Call ' + name, y + 6, () => host.startCall(name), { icon: 'calls', disabled: !call }); k.endScroll(y); if (page.stick) { page.scroll = k.sc.max; page.stick = false; os.dirty = true; }
        // quick replies and the compose bar sit under the scroll region
        k.line(0, 562, W, 562, P.border); let cx = 14; const row = os.draft ? [] : REPLIES; row.forEach((r, i) => { const w = Math.min(150, k.measure(r, 12.5, 600) + 24); if (cx + w > 350) return; k.rect(cx, 570, w, 28, P.card, 14); k.g.strokeStyle = P.border; k.g.lineWidth = 1; k.rr(cx + .5, 570.5, w - 1, 27, 14); k.g.stroke(); k.text(r, cx + w / 2, 584, 12.5, P.accent, 600, 'center'); k.hit('qr-' + i, r, cx, 566, w, 36, () => os.sendMessage(r)); cx += w + 6; });
        k.rect(14, 610, 276, 40, P.card, 20); k.g.strokeStyle = P.border; k.g.lineWidth = 1; k.rr(14.5, 610.5, 275, 39, 20); k.g.stroke(); const blink = Math.floor(os.t * 1.6) % 2 === 0; k.text(k.fit(os.draft || 'Type or pick a reply', 250, 14.5, 450), 28, 630, 14.5, os.draft ? P.text : P.muted, 450); if (os.draft && blink && os.input === 'key') k.rect(28 + k.measure(os.draft, 14.5, 450) + 1, 620, 1.6, 20, P.accent); k.hit('compose', 'Message field', 14, 610, 276, 40, () => os.toast('Type to write, or tap a reply'), {});
        k.button('send', 'Send', 298, 610, 48, 40, () => os.sendMessage(os.draft), { primary: !!os.draft, icon: undefined, noText: true, disabled: !os.draft }); k.glyph('send', 322, 630, 20, os.draft ? '#fff' : P.muted, 2); },
      live: os => !!os.draft } ,
    { id: 'calls', title: 'Phone', onOpen(os, page) { page.tab = 'recents'; },
      draw(os, k, page) { const P = k.P; let y = k.segmented('calls-tab', [['recents', 'Recents'], ['contacts', 'Contacts']], page.tab, 102, v => { page.tab = v; page.scroll = 0; });
        y = k.startScroll(150, 676); const cs = host.callState(); if (cs) y = k.row('active', cs.phase === 'incoming' ? 'Incoming call' : 'Return to call', y, () => os.push('call', cs.name), { icon: 'calls', sub: cs.name, h: 56 });
        if (page.tab === 'recents') { const cl = st.calls().slice().reverse(); for (const c of cl.slice(0, 20)) y = k.row('rc-' + c.n, c.name, y, () => host.startCall(c.name), { avatar: c.name, sub: c.kind, value: hh(c.t), h: 58 }); if (!cl.length) { k.text('No recent calls', W / 2, y + 40, 15, P.muted, 500, 'center'); y += 80; } }
        else for (const c of host.people()) y = k.row('ct-' + c.name, c.name, y, () => host.startCall(c.name), { avatar: c.name, sub: c.role + (c.dist != null ? ' · ' + fmtDist(c.dist) : ''), h: 58, disabled: !c.reachable });
        k.endScroll(y); } },
    { id: 'contacts', title: 'Contacts',
      draw(os, k) { let y = k.startScroll(); y = k.section('People', y + 6); for (const c of host.people()) y = k.row('c-' + c.name, c.name, y, () => os.push('contact', c.name), { avatar: c.name, sub: c.role + (c.dist != null ? ' · ' + fmtDist(c.dist) : ''), h: 58 }); k.endScroll(y); } },
    { id: 'contact', title: 'Contact',
      draw(os, k, page) { const P = k.P, name = page.data, c = host.people().find(q => q.name === name) || { name, role: roleOf(st, name), reachable: false }; k.avatar(name, W / 2, 150, 48); k.text(name, W / 2, 218, 25, P.text, 720, 'center'); k.text(c.role, W / 2, 244, 13, P.muted, 500, 'center');
        k.button('call', 'Call', 20, 280, 154, 52, () => host.startCall(name), { icon: 'calls', primary: true, disabled: !c.reachable }); k.button('msg', 'Message', 186, 280, 154, 52, () => os.push('thread', name), { icon: 'messages' });
        let y = k.row('where', c.reachable ? 'Show on map' : 'Location unavailable', 352, () => { host.setPin({ actor: name, name }); os.push('map'); }, { icon: 'pin', sub: c.dist != null ? fmtDist(c.dist) + ' away' : 'Out of range', disabled: !c.reachable }); k.row('where2', 'Send my location', y, () => { st.say(name, 'I am near ' + host.placeName() + '.', { out: true, loc: host.here() }); os.toast('Location sent'); host.replyLater(name, 'location'); }, { icon: 'send', disabled: false }); } },
    { id: 'call', title: '', noHeader: true, focus: () => host.callState()?.phase==='incoming'?'answer':'end',
      live: () => !!host.callState(),
      draw(os, k, page) { const P = k.P, cs = host.callState(), name = cs ? cs.name : page.data; k.rect(0, 0, W, H, P.bg); const grad = k.g.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, P.dark ? 'rgba(76,141,255,.18)' : 'rgba(76,141,255,.14)'); grad.addColorStop(1, 'rgba(0,0,0,0)'); k.rect(0, 0, W, H, grad);
        k.avatar(name, W / 2, 190, 62); k.text(name, W / 2, 288, 28, P.text, 700, 'center'); const phase = cs ? cs.phase : 'ended'; const sec = cs ? Math.floor((os.t - cs.t0)) : 0;
        k.text(phase === 'connected' ? Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') : phase === 'incoming' ? 'Incoming call…' : phase === 'dialing' ? 'Calling…' : phase === 'unavailable' ? 'Unavailable' : 'Call ended', W / 2, 322, 16, P.muted, 500, 'center');
        if (phase === 'incoming') { const q=cs.offer?.token;if(q){ k.text(k.fit(q.name+' · '+host.cash(q.pay),300,15,700), W/2, 370, 15, P.text, 700, 'center'); k.wrap(q.intro,286,13).slice(0,4).forEach((line,i)=>k.text(line,W/2,400+i*19,13,P.muted,500,'center')); } const pad=host.a.input?.pad, hint=pad?.active?(pad.family==='sony'?'×':'X'):'Enter', no=pad?.active?(pad.family==='sony'?'○':'B'):'Esc'; k.button('answer', 'Answer · '+hint, 28, 520, 304, 56, () => host.answer(), { positive: true, icon: 'calls' }); k.button('end', 'Decline · '+no, 28, 590, 304, 56, () => host.endCall(true), { danger: true, icon: 'phoneoff' }); }
        else { if (phase === 'connected') { k.button('c-loc', 'Send my location', 28, 450, 304, 52, () => { st.say(name, 'I am near ' + host.placeName() + '.', { out: true, loc: host.here() }); os.toast('Location sent to Messages'); }, { icon: 'pin' }); k.button('c-msg', 'Message', 28, 512, 304, 52, () => { host.endCall(); os.stack = [os.stack[0]]; os.push('messages'); os.push('thread', name); }, { icon: 'messages' }); }
          k.button('end', phase === 'connected' || phase === 'dialing' ? 'End call' : 'Close', 28, 590, 304, 56, () => { host.endCall(); if (os.pageId === 'call') os.back(); }, { danger: true, icon: 'phoneoff' }); }
      } },
    { id: 'reminders', title: 'Reminders',
      draw(os, k) { const P = k.P; let y = k.startScroll(); const ns = st.notes().slice().reverse(); for (const n of ns) { const ic = n.app === 'thread' ? 'messages' : n.app; k.rect(17, y, 326, 84, P.card, 14); k.appIcon(ic, 40, y + 24, 13); k.text(k.fit(n.title, 220, 14, 700), 62, y + 24, 14, P.text, 700); k.text(hh(n.t), 328, y + 24, 11, P.muted, 500, 'right'); k.wrap(n.text, 290, 12.5).slice(0, 2).forEach((t, i) => k.text(t, 30, y + 50 + i * 16, 12.5, P.text, 450)); if (!n.read) k.circle(330, y + 66, 4, P.accent); k.hit('n-' + n.id, n.title, 17, y, 326, 84, () => os.openNote(n)); y += 92; }
        if (!ns.length) { k.glyph('reminders', W / 2, y + 90, 54, P.muted, 1.4); k.text('You’re all caught up', W / 2, y + 144, 17, P.text, 650, 'center'); } else y = k.row('clear', 'Clear all', y + 4, () => st.clearNotes(), { icon: 'trash', chevron: false });
        k.endScroll(y); }, onOpen() { st.readNotes(); } },
  ];
}
