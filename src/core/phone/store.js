import {gameStorage} from '../game-storage.js';
// Phone data: everything the phone remembers, on top of the game save (gamesave.js), so it follows the player's slot and never the project. Messages, contacts met, the call log, alerts, settings,
// battery and the waypoint live under save.phone.*; photos are small JPEGs in their own localStorage key (the gallery) because they are too big for the save. No rendering here.
const PHOTO_KEY = 'n0.core.photos.v1', PHOTO_MAX = 24;
export const SETTINGS = { wall: 0, theme: 'light', tone: 'Ripple', sound: true, haptics: true, notifications: true, large: false, contrast: false, motion: true };
export const BASE_CONTACTS = [{ name: 'Ines', role: 'Friend' }, { name: 'Kai', role: 'Mechanic' }, { name: 'Dealer', role: 'Motör dealer' }];
export const hh = t => { const h = Math.floor(t) % 24, m = Math.floor((t % 1) * 60); return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'); };

export function createStore(app) {
  const S = app.save, ev = app.events, listeners = new Set(); let photos = null;
  const bump = () => { for (const f of listeners) f(); };
  const time = () => (app.env && app.env.p ? app.env.p.time : 12);
  const st = {
    onChange(f) { listeners.add(f); return () => listeners.delete(f); }, bump, time,
    // ---- settings ----
    settings() { const s = S.get('phone.settings') || {}, legacy = S.get('phone.tone'); return { ...SETTINGS, ...(legacy && !s.tone ? { tone: legacy } : {}), ...s }; },
    setting(k, v) { S.set('phone.settings', { ...(S.get('phone.settings') || {}), [k]: v }); bump(); },
    // ---- messages: one list, threads are grouped by sender name ----
    messages() { return S.get('phone.messages') || []; },
    say(from, text, o = {}) { const m = { from, text: String(text).slice(0, 400), t: time(), n: Date.now() + Math.random(), out: !!o.out, read: !!o.out || !!o.read }; if (o.loc) m.loc = o.loc; S.push('phone.messages', m, 120); ev.emit(o.out ? 'phone.sent' : 'phone.message', { from, text }); if (!o.out && !o.silent) st.notify(from, text, 'messages', from); bump(); return m; },
    threads() { const by = new Map(); for (const m of st.messages()) { let t = by.get(m.from); if (!t) by.set(m.from, t = { from: m.from, last: m, unread: 0 }); t.last = m; if (!m.read && !m.out) t.unread++; } return [...by.values()].sort((a, b) => b.last.n - a.last.n); },
    thread(from) { return st.messages().filter(m => m.from === from).slice(-30); },
    unread() { return st.messages().filter(m => !m.read && !m.out).length; },
    markRead(from) { const ms = st.messages(); let ch = false; for (const m of ms) if (m.from === from && !m.read) { m.read = true; ch = true; } if (ch) { S.set('phone.messages', ms.slice()); st.readNotes(from); bump(); } },
    migrate() { const ms = st.messages(); if (ms.some(m => m.read === undefined)) { for (const m of ms) if (m.read === undefined) m.read = true; S.set('phone.messages', ms.slice()); } },
    // ---- contacts: the authored few plus everyone you have met or called ----
    contacts() { const seen = new Set(), out = []; for (const c of [...BASE_CONTACTS, ...(S.get('phone.contacts') || [])]) { if (seen.has(c.name)) continue; seen.add(c.name); out.push(c); } return out; },
    meet(name, role = 'Local') { if (!name || st.contacts().some(c => c.name === name)) return false; S.push('phone.contacts', { name, role }, 40); st.notify('New contact', name + ' was added to Contacts.', 'contacts', name); bump(); return true; },
    // ---- calls ----
    calls() { return S.get('phone.calls') || []; },
    logCall(name, kind) { S.push('phone.calls', { name, kind, t: time(), n: Date.now() }, 30); bump(); },
    // ---- alerts (the notification centre) ----
    notes() { return S.get('phone.notes') || []; },
    notify(title, text, app_ = 'reminders', data = null) { const n = { id: Date.now() + Math.random(), title, text: String(text).slice(0, 160), app: app_, data, t: time(), read: false }; S.push('phone.notes', n, 30); ev.emit('phone.notify', n); bump(); return n; },
    readNotes(data) { const ns = st.notes(); let ch = false; for (const n of ns) if (!n.read && (data == null || n.data === data)) { n.read = true; ch = true; } if (ch) S.set('phone.notes', ns.slice()); },
    unreadNotes() { return st.notes().filter(n => !n.read).length; },
    clearNotes() { S.set('phone.notes', []); bump(); },
    // ---- battery: drains while the screen is lit, slower in the pocket, tops up in a car ----
    battery() { const b = S.get('phone.battery'); return b == null ? 86 : b; },
    setBattery(v) { S.set('phone.battery', Math.max(1, Math.min(100, v))); },
    // ---- waypoint ----
    waypoint() { return S.get('phone.waypoint') || null; },
    setWaypoint(w) { S.set('phone.waypoint', w); ev.emit('phone.waypoint', w || {}); bump(); },
    // ---- photos ----
    photos() { if (!photos) { try { photos = JSON.parse(gameStorage.getItem(PHOTO_KEY) || '[]'); } catch (e) { photos = []; } } return photos; },
    addPhoto(p) { const a = st.photos(); a.unshift(p); while (a.length > PHOTO_MAX) a.pop(); try { gameStorage.setItem(PHOTO_KEY, JSON.stringify(a)); } catch (e) { while (a.length > 1) { a.pop(); try { gameStorage.setItem(PHOTO_KEY, JSON.stringify(a)); break; } catch (e2) { } } } S.add('phone.photos', 1); bump(); return p; },
    deletePhoto(id) { photos = st.photos().filter(p => p.id !== id); try { gameStorage.setItem(PHOTO_KEY, JSON.stringify(photos)); } catch (e) { } bump(); },
  };
  st.migrate(); return st;
}
