// The parts of the internet the big rooms are made of, asked for by the page itself with no key and with nothing about the visitor in the question.
//   programme()   which film is on which screen, and how far in: worked out from the clock, so everybody sees the same frame
//   chapters()    a whole book from Wikisource, cut the way its author cut it
//   skies()       the weather in twelve cities (Open-Meteo)
// Every one of them says where it is from, and says so when it could not be reached.
import { hash } from './symbols.js';
const ASSETS = new URL('../../../assets/neural/', import.meta.url), once = new Map();
const json = async (url, ms = 9000, o = {}) => { const r = await fetch(url, { signal: AbortSignal.timeout(ms), credentials: 'omit', referrerPolicy: 'origin', ...o }); if (!r.ok) throw Error('It answered ' + r.status); return r.json(); };
const kept = (name, key) => { if (!once.has(name)) once.set(name, json(new URL(name, ASSETS)).then(j => j[key]).catch(e => { once.delete(name); throw e; })); return once.get(name); };

// ---------- films ----------
export const films = () => kept('films.json', 'films');
const UP = 'https://upload.wikimedia.org/wikipedia/commons/';
export const filmURL = (f, hd) => UP + 'transcoded/' + f.p + '/' + f.f + '/' + f.f + (hd && f.hd ? '.1080p.vp9.webm' : '.480p.vp9.webm');
export const filmStill = f => UP + 'thumb/' + f.p + '/' + f.f + '/500px--' + f.f + '.jpg';
export const filmPage = f => 'https://commons.wikimedia.org/wiki/File:' + f.f;
export const BILLS = [['Screen 1', 'Dreams and monsters', /Trip to the Moon|Impossible Voyage|Conquest of the Pole|Frankenstein|Caligari|Nosferatu|Lost World|Phantom|Faust|Aelita|20,000|Unknown|Cat and the Canary|Man Who Laughs|Peter Pan|Gertie/], ['Screen 2', 'Laughing', /Kid|Gold Rush|Circus|General|Safety Last|Sherlock|Steamboat|Cameraman|Navigator|Hospitality|One Week|Rink|Adventurer|Floorwalker|Immigrant|One A\.M|Cure|Easy Street|Speedy|Idle Class|Pay Day|Chess Fever|His Girl Friday/], ['Screen 3', 'After midnight', /Living Dead|Last Man on Earth|Carnival of Souls|White Zombie|Plan 9|Little Shop|Manos|Santa Claus|Most Dangerous|Detour|Scarlet Street|Stranger|Little Caesar|Meshes/], ['Screen 4', 'The big ones', /Sunrise|Wings|Potemkin|Crowd|Movie Camera|Nanook|Thief of Bagdad|Greed|Train Robbery|Charade|Star Is Born|Farewell|John Doe|Chang|Gulliver|Hunchback|Bondage|Love Affair|Jazz Singer|Last Command|Broadway|October|Slapped/]];
const GAP = 90;   // seconds of house lights between films
/** What each screen is showing at a moment: {film, at (seconds in), left, next, rest (the lights are up)}. */
export function programme(all, screen, now = Date.now()) {
  const L = all.filter(f => BILLS[screen][2].test(f.t)).sort((a, b) => hash(a.id, screen) - hash(b.id, screen)); if (!L.length) return null; const total = L.reduce((s, f) => s + f.s + GAP, 0); let t = Math.floor(now / 1000) % total; const start = Math.floor(now / 1000) - t; let at = start;
  for (let i = 0; i < L.length; i++) { const f = L[i], long = f.s + GAP; if (t < long) return { film: f, at: t - GAP + (now % 1000) / 1000, rest: t < GAP, left: long - t, starts: (at + GAP) * 1000, next: L[(i + 1) % L.length], nextAt: (at + long + GAP) * 1000 }; t -= long; at += long; } return null;
}

// ---------- books ----------
export const books = () => kept('books.json', 'books');
const WS = 'https://en.wikisource.org/w/api.php?format=json&formatversion=2&origin=*&', pages = new Map(); let turn = Promise.resolve();
// one question at a time: Wikisource is a library and asks people not to shout
const ask = q => (turn = turn.catch(() => {}).then(async () => { const r = await fetch(WS + new URLSearchParams(q), { signal: AbortSignal.timeout(12000), credentials: 'omit', referrerPolicy: 'origin' }), s = await r.text(); let j; try { j = JSON.parse(s); } catch { throw Error('Wikisource is busy. Wait a moment and try again.'); } if (j.error) throw Error('Wikisource has no such page.'); return j; }));
const JUNK = '.ws-noexport,.wst-header,#headerContainer,.headertemplate,.ws-header,.noprint,.mw-editsection,.reference,sup.reference,.references,.pagenum,.ws-pagenum,style,script,.wst-footer,.footertemplate,.licenseContainer,.catlinks,.wst-custom-rule,.navigation-not-searchable,.mw-empty-elt';
const FILES = /^https:\/\/upload\.wikimedia\.org\//;
/** One page of a book as plain blocks: {type:'h'|'p'|'v'|'i', text|src}. Nothing from the site is ever put in the page as markup. */
function blocks(html) {
  const d = new DOMParser().parseFromString(html, 'text/html'), out = []; d.querySelectorAll(JUNK).forEach(n => n.remove()); d.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
  const say = (type, s) => { const t = s.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').replace(type === 'v' ? /\n{3,}/g : /\s+/g, type === 'v' ? '\n\n' : ' ').trim(); if (t) out.push({ type, text: t }); };
  const walk = n => { for (const c of n.childNodes) { if (c.nodeType === 3) { if (c.data.trim().length > 1) say('p', c.data); continue; } if (c.nodeType !== 1) continue; const T = c.tagName; if (/^H[1-6]$/.test(T)) say('h', c.textContent); else if (T === 'IMG') { const src = c.src.startsWith('http') ? c.src : 'https:' + c.getAttribute('src'); if (FILES.test(src) && +c.getAttribute('width') > 80) out.push({ type: 'i', src, text: c.alt || '' }); } else if (c.classList.contains('poem') || c.classList.contains('ws-poem') || T === 'PRE') say('v', c.textContent); else if (/^(P|LI|DD|DT|BLOCKQUOTE|TD|CAPTION|FIGCAPTION)$/.test(T) && !c.querySelector('p,div,table,ul,ol,dl')) { const im = c.querySelector('img'); if (im) walk(c); else say(c.textContent.includes('\n') && c.innerHTML.length < 1200 && /poem|verse/.test(c.className) ? 'v' : 'p', c.textContent); } else if (/^(SPAN|A|I|B|EM|STRONG|SMALL|U|SUP|SUB|CENTER)$/.test(T) && !c.querySelector('img,p,div,table')) say('p', c.textContent); else walk(c); } };
  walk(d.body); const tidy = []; for (const b of out) { const l = tidy.at(-1); if (b.type === 'p' && l?.type === 'p' && (b.text.length < 3 || /^[,.;:)]/.test(b.text))) l.text += b.text; else tidy.push(b); } return tidy;
}
async function pageOfBook(title) { if (pages.has(title)) return pages.get(title); const j = await ask({ action: 'parse', page: title, prop: 'text', redirects: 1, disablelimitreport: 1, disableeditsection: 1 }), v = { title: j.parse.title, html: j.parse.text }; pages.set(title, v); if (pages.size > 40) pages.delete(pages.keys().next().value); return v; }
/** {title, parts:[{page,name}]}: the parts of a book in the order its contents page gives them. */
export async function chapters(page) {
  const v = await pageOfBook(page), d = new DOMParser().parseFromString(v.html, 'text/html'), seen = new Set(), parts = [], root = v.title + '/'; for (const a of d.querySelectorAll('a[href^="/wiki/"]')) { let t; try { t = decodeURIComponent(a.getAttribute('href').slice(6).split('#')[0]).replace(/_/g, ' '); } catch { continue; } if (!t.startsWith(root) || seen.has(t)) continue; seen.add(t); const tail = t.slice(root.length), txt = a.textContent.trim(); parts.push({ page: t, name: /^[\divxlc.\s]*$/i.test(txt) ? tail.replace(/\//g, ', ') : txt.length > 70 ? txt.slice(0, 69) + '…' : txt }); }
  const own = blocks(v.html), long = own.reduce((s, b) => s + (b.text || '').length, 0); return { title: v.title, parts: parts.length ? [...(long > 9000 ? [{ page: v.title, name: 'Opening' }] : []), ...parts] : [{ page: v.title, name: 'The whole of it' }] };
}
export async function chapter(page) { return blocks((await pageOfBook(page)).html); }
export const bookPage = p => 'https://en.wikisource.org/wiki/' + encodeURIComponent(p.replace(/ /g, '_'));

// ---------- the sky over other places ----------
export const CITIES = [['Cape Town', -33.92, 18.42, 'Africa/Johannesburg'], ['Reykjavík', 64.15, -21.94, 'Atlantic/Reykjavik'], ['Tokyo', 35.68, 139.69, 'Asia/Tokyo'], ['Lagos', 6.52, 3.38, 'Africa/Lagos'], ['New York', 40.71, -74.01, 'America/New_York'], ['Mumbai', 19.08, 72.88, 'Asia/Kolkata'], ['Honolulu', 21.31, -157.86, 'Pacific/Honolulu'], ['Paris', 48.86, 2.35, 'Europe/Paris'], ['São Paulo', -23.55, -46.63, 'America/Sao_Paulo'], ['Sydney', -33.87, 151.21, 'Australia/Sydney'], ['Anchorage', 61.22, -149.9, 'America/Anchorage'], ['Dubai', 25.2, 55.27, 'Asia/Dubai'], ['Mexico City', 19.43, -99.13, 'America/Mexico_City'], ['Ushuaia', -54.8, -68.3, 'America/Argentina/Ushuaia'], ['Hong Kong', 22.32, 114.17, 'Asia/Hong_Kong'], ['Nairobi', -1.29, 36.82, 'Africa/Nairobi']];
const WEATHER = [[0, 'clear'], [1, 'mostly clear'], [2, 'some cloud'], [3, 'overcast'], [45, 'fog'], [48, 'freezing fog'], [51, 'drizzle'], [56, 'freezing drizzle'], [61, 'rain'], [65, 'heavy rain'], [66, 'freezing rain'], [71, 'snow'], [77, 'snow grains'], [80, 'showers'], [85, 'snow showers'], [95, 'thunder'], [96, 'thunder and hail']];
export const weatherWord = c => { let w = ''; for (const [k, s] of WEATHER) if (c >= k) w = s; return w; };
/** How high the sun is and which side of noon, at a place on Earth. */
export function sunAt(lat, lon, now = Date.now()) { const d = now / 864e5 - 10957.5, g = (357.529 + 0.98560028 * d) * Math.PI / 180, L = (280.459 + 0.98564736 * d) * Math.PI / 180, l = L + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * Math.PI / 180, e = 23.439 * Math.PI / 180, ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), st = (18.697374558 + 24.06570982441908 * d) * Math.PI / 12 + lon * Math.PI / 180, H = Math.atan2(Math.sin(st - ra), Math.cos(st - ra)), p = lat * Math.PI / 180, alt = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H)); return { alt, H, dec, ra, lon: ((ra - (18.697374558 + 24.06570982441908 * d) * Math.PI / 12) * 180 / Math.PI % 360 + 540) % 360 - 180 }; }
/** The same place's moment in matter.js's painted day, from the real height of its sun. */
export function hourOf(lat, lon, now) { const { alt, H } = sunAt(lat, lon, now), a = alt * 180 / Math.PI, am = H < 0; if (a > 0) { const k = Math.min(1, a / 45); return am ? 0.005 + k * 0.17 : 0.4 - k * 0.2; } const k = Math.min(1, -a / 18); return am ? (1 - k * 0.12) % 1 : 0.42 + k * 0.17; }
let sky = null;
export async function skies() { if (sky && Date.now() - sky.at < 9e5) return sky.list; try { const j = await json('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: CITIES.map(c => c[1]).join(), longitude: CITIES.map(c => c[2]).join(), current: 'temperature_2m,weather_code,cloud_cover,wind_speed_10m' }), 8000); sky = { at: Date.now(), list: j.map((c, i) => ({ name: CITIES[i][0], temp: Math.round(c.current.temperature_2m), code: c.current.weather_code, cloud: c.current.cloud_cover / 100, wind: c.current.wind_speed_10m })) }; } catch { sky = { at: Date.now() - 84e4, list: CITIES.map(c => ({ name: c[0], temp: null, code: null, cloud: 0.35, wind: 0 })) }; } return sky.list; }
export const clockIn = (zone, now = Date.now()) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit' }).format(now);
