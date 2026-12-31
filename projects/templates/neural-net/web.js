// The real internet, as the city sees it. Everything here comes from Wikipedia's public addresses, asked for by the page itself, with no key and nothing about the visitor in the question:
//   today()    the pages most people read yesterday, today's featured page and what happened on this day: who gets a building, and how tall
//   edits()    what people are changing right now: every sheet of paper in the sky
//   article()  one page cut into rooms: its sections, its pictures with their makers' names, and the links in it as doors
//   find()     the pages that answer to some words
// Text is CC BY-SA 4.0 and pictures carry their own licence, so what is shown always says where it is from. When there is no line, a dated copy of one day (assets/neural/web-day.json) stands in, and says so.
const API = 'https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&', REST = 'https://en.wikipedia.org/api/rest_v1/';
const COARSE = /\b(porn\w*|sex(ual\w*|es)?|nud(e|ity|ist)|naked|rape[ds]?|rapist|genital\w*|penis|vagina\w*|vulva|erotic\w*|fetish\w*|hentai|masturbat\w*|incest|orgasm\w*|prostitut\w*|breasts?|buttocks|ejaculat\w*|paedophil\w*|pedophil\w*)\b/i;
const GRIM = /\b(suicides?|massacres?|genocides?|murder(s|ed|er|ers)? of|killing of|death of|beheading|shootings?|stabbing|lynching|torture|serial killer|holocaust|child abuse|bombings?|terroris\w*)\b/i;
/** Nothing on this list is put up in the street by itself. Somebody who asks for a hard subject by name can still read it; the first list is not shown at all. */
export const fit = t => !COARSE.test(t) && !GRIM.test(t), decent = t => !COARSE.test(t);
const get = async (url, ms = 9000) => { const r = await fetch(url, { signal: AbortSignal.timeout(ms), credentials: 'omit', referrerPolicy: 'origin' }); if (!r.ok) throw Error('Wikipedia answered ' + r.status); return r.json(); };
const q = o => API + new URLSearchParams(o);
export const pageOf = title => 'https://en.wikipedia.org/wiki/' + encodeURIComponent(String(title).replace(/ /g, '_'));

// ---------- what a page is about decides what its building is ----------
export const KINDS = ['person', 'place', 'art', 'science', 'history', 'idea'];
const TELL = [
  ['science', /\b(order|class|phylum|family|suborder|clade) of\b|\bmollus/i], ['history', /\b(political|social|sociopolitical) (change|movement|upheaval)|\b(revolution|uprising)\b/i],
  ['art', /\b(film|movie|album|songs?|single|series|sitcom|novel|book|play|musical|band|painting|sculpture|video game|game|manga|anime|comic\w*|franchise|opera|poem|magazine|television|soundtrack|episode|character|record label|trilogy)\b/i],
  ['history', /\b(war|battle|siege|empire|dynasty|kingdom|treaty|revolution|massacre|disaster|earthquake|hurricane|election|referendum|crisis|coup|rebellion|assassination|event|century|ancient|medieval|accident|crash|festival|holiday|season|championship|tournament|cup|olympic\w*)\b/i],
  ['person', /\b(actor|actress|politician|singer|rapper|musician|player|footballer|cricketer|athlete|boxer|wrestler|writer|author|poet|director|producer|president|minister|king|queen|prince|princess|emperor|pope|bishop|saint|scientist|physicist|engineer|businessman|businesswoman|entrepreneur|model|comedian|presenter|journalist|lawyer|judge|general|officer|artist|painter|composer|philosopher|mathematician|activist|personality|monarch|leader|born|coach|manager|criminal|youtuber|deity|god|goddess)\b/i],
  ['place', /\b(country|city|town|village|river|island|islands|lake|mountain|state|province|region|district|municipality|county|capital|continent|ocean|sea|park|airport|station|building|castle|bridge|church|cathedral|museum|street|suburb|borough|commune|territory|stadium|university|school|palace|temple|republic)\b/i],
  ['science', /\b(species|genus|family of|theory|chemical|element|disease|syndrome|disorder|drug|medication|planet|moon|star|galaxy|asteroid|comet|theorem|equation|algorithm|physics|biology|chemistry|mathematic\w*|protein|gene|animal|plant|bird|fish|insect|dinosaur|mineral|technology|software|programming|spacecraft|rocket|aircraft|engine|operating system|medical|anatom\w*|bacteri\w*|virus)\b/i],
];
export function kindOf(a) { const s = a.about || ''; if (/\(\s*(born|c\.)/i.test(s) || (/\(\s*\d{3,4}|\b\d{4}[–-]\d{4}\)/.test(s)) && !/\b(series|sitcom|show|film|album|novel|magazine|programme|program|war|band|conflict|revolt|campaign)\b/i.test(s)) return 'person'; if (a.where) return 'place'; let best = null, at = 1e9; for (const [k, re] of TELL) { const m = re.exec(s); if (m && m.index < at) { at = m.index; best = k; } } if (!best) for (const [k, re] of TELL) if (re.test(a.title || '')) return k; return best || (/\(film|\(album|\(song|\(TV/i.test(a.title || '') ? 'art' : 'idea'); }
const card = p => { const a = { id: p.pageid, title: p.titles?.normalized || p.title, about: p.description || '', views: p.views || 0, where: !!p.coordinates, lead: (p.extract || '').slice(0, 420) }; a.kind = kindOf(a); return a; };

let dayOf = null;
/** {day, live, pages:[{id,title,about,views,kind,lead}], total}: most-read first. */
export async function today(base) {
  if (dayOf && Date.now() - dayOf.at < 36e5) return dayOf; const pages = [], seen = new Set(), add = p => { const a = p?.pageid && card(p); if (a && !seen.has(a.id) && a.title !== 'Main Page' && fit(a.title + ' ' + a.about)) { seen.add(a.id); pages.push(a); } };
  for (const back of [0, 1]) { try { const d = new Date(Date.now() - back * 864e5).toISOString().slice(0, 10), j = await get(REST + 'feed/featured/' + d.replace(/-/g, '/'), 5000); if (!j.mostread?.articles?.length) continue;
    j.mostread.articles.forEach(add); add(j.tfa); for (const n of j.news || []) (n.links || []).forEach(add); for (const o of j.onthisday || []) (o.pages || []).forEach(add); return (dayOf = { at: Date.now(), day: j.mostread.date?.slice(0, 10) || d, live: true, pages, total: pages.reduce((s, a) => s + a.views, 0) }); } catch { /* the day before, then the copy */ } }
  try { const j = await get(new URL('neural/web-day.json', base || import.meta.url), 5000); return (dayOf = { at: Date.now() - 34e5, live: false, ...j }); } catch { return { at: 0, day: '', live: false, pages: [], total: 0 }; }
}
/** The newest changes people made, oldest first. Bots are left out, and so is who did it and what they said about it. */
export async function edits(limit = 60) {
  const j = await get(q({ action: 'query', list: 'recentchanges', rcnamespace: 0, rctype: 'edit', rcshow: '!bot', rclimit: limit, rcprop: 'title|ids|timestamp|sizes' })); return j.query.recentchanges.filter(e => e.pageid && fit(e.title)).map(e => ({ n: e.rcid, id: e.pageid, title: e.title, at: Date.parse(e.timestamp), size: (e.newlen || 0) - (e.oldlen || 0) })).reverse();
}
export async function find(words, n = 6) {
  const w = String(words || '').trim().slice(0, 80); if (!w) return []; const j = await get(q({ action: 'query', generator: 'search', gsrsearch: w, gsrlimit: n + 3, gsrnamespace: 0, prop: 'description', redirects: 1 })); return (j.query?.pages || []).sort((a, b) => a.index - b.index).map(p => { const a = { id: p.pageid, title: p.title, about: p.description || '' }; a.kind = kindOf(a); return a; }).filter(a => decent(a.title + ' ' + a.about)).slice(0, n);
}

// ---------- one page, cut into rooms ----------
const SKIP = /^(see also|references|notes|external links|further reading|bibliography|sources|citations|footnotes|works cited|explanatory notes|notes and references|general references|gallery|discography|filmography|track listing|charts|cast|personnel|awards.*|certifications|squad.*|results|statistics)$/i;
// links that are in nearly every page lead nowhere in particular
const DULL = /^(\d+|\d{1,2} \w+|\w+ \d{4}|list of .*|lists of .*|english language|united states( dollar)?|u\.s\. state|isbn.*|doi.*|the new york times|bbc( news)?|the guardian|gross domestic product|inflation|billboard .*|rotten tomatoes|metacritic|imdb|time zone.*|north american|indian rupee|pound sterling|wikipedia|.*\(disambiguation\))$/i;
const split = text => { const out = [{ name: '', body: '' }]; for (const l of String(text).split('\n')) { const m = /^==\s*([^=].*?)\s*==\s*$/.exec(l); if (m) out.push({ name: m[1], body: '' }); else out.at(-1).body += l + '\n'; } return out; };
export function bare(wiki) { let s = String(wiki).replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>/gi, '').replace(/<ref[\s\S]*?<\/ref>/gi, ''); for (let i = 0; i < 12; i++) { const n = s.replace(/\{\{[^{}]*\}\}/g, ''); if (n === s) break; s = n; } return s.replace(/\{\|[\s\S]*?\n\|\}/g, ''); }
export const linksIn = wiki => { const out = []; for (const m of bare(wiki).matchAll(/\[\[([^\[\]|#:<>{}]+)(?:#[^\]|]*)?(?:\|[^\[\]]*)?\]\]/g)) { const t = m[1].replace(/_/g, ' ').trim(), T = t[0]?.toUpperCase() + t.slice(1); if (t.length > 1 && !DULL.test(t) && fit(t) && !out.includes(T)) out.push(T); } return out; };
/** The words for one wall: whole sentences, no headings, no empty brackets left behind by templates. */
export function words(body, max) { const s = String(body).replace(/^=+.*=+\s*$/gm, '').replace(/\{\\displaystyle[\s\S]*?\}\s*/g, '').replace(/\(\s*[;,]?\s*\)/g, '').replace(/\s*\n+\s*/g, '\n').replace(/[ \t]+/g, ' ').trim(); if (s.length <= max) return s; const cut = s.slice(0, max), i = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.\n')); return i > max * 0.45 ? cut.slice(0, i + 1) : cut.slice(0, cut.lastIndexOf(' ')) + '…'; }
const plain = h => String(h || '').replace(/<[^>]*>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;|&#0?39;/g, "'").replace(/&nbsp;|&#160;/g, ' ').replace(/&lt;|&gt;/g, '').replace(/\s+/g, ' ').trim();
const kept = new Map(), ROOMS = 6;
export function article(id) { id = Math.floor(+id); if (!(id > 0)) return Promise.reject(Error('No such page')); if (!kept.has(id)) { kept.set(id, load(id).catch(e => { kept.delete(id); throw e; })); if (kept.size > 48) kept.delete(kept.keys().next().value); } return kept.get(id); }
/** What is known without asking: a title for a sign, a line for a label. */
export const known = new Map(); export const know = a => { if (a?.id && a.title) { const w = known.get(a.id); known.set(a.id, { ...w, ...a, about: a.about || w?.about || '' }); if (known.size > 4000) known.delete(known.keys().next().value); } return a; };
async function load(id) {
  const j = await get(q({ action: 'query', pageids: id, prop: 'extracts|revisions|description|coordinates|info', explaintext: 1, exsectionformat: 'wiki', rvprop: 'content|timestamp', rvslots: 'main' })), p = j.query?.pages?.[0]; if (!p || p.missing || !p.extract) throw Error('That page is empty or gone.'); if (!decent(p.title + ' ' + (p.description || ''))) throw Error('That page is not shown here.');
  const a = { id, title: p.title, about: p.description || '', where: !!p.coordinates, changed: Date.parse(p.revisions?.[0]?.timestamp) || 0, url: pageOf(p.title) }; a.kind = kindOf(a); know(a); const wiki = new Map(split(p.revisions?.[0]?.slots?.main?.content || '').map(s => [plain(s.name).toLowerCase(), s.body])), parts = split(p.extract).map((s, n) => ({ name: s.name, n, text: words(s.body, 1500), wiki: wiki.get(s.name.toLowerCase()) || '' }));
  const secs = parts.filter((s, i) => !i || (s.text.length > 260 && !SKIP.test(s.name))).slice(0, ROOMS); const want = [], room = secs.map((s, i) => { const l = linksIn(s.wiki).filter(t => t !== p.title && !want.includes(t)).slice(0, i ? 7 : 12); want.push(...l); return l; });
  const [pages, media] = await Promise.all([resolve(want.slice(0, 50)), pictures(p.title).catch(() => [])]);
  a.sections = secs.map((s, i) => ({ name: s.name, text: s.text, links: room[i].map(t => pages.get(t)).filter(l => l && l.id !== id && fit(l.title + ' ' + l.about)).slice(0, i ? 2 : 3) }));
  // a page whose own text is short still has somewhere to go
  if (a.sections.reduce((n, s) => n + s.links.length, 0) < 3) { try { const m = await get(q({ action: 'query', generator: 'search', gsrsearch: 'morelike:' + p.title, gsrlimit: 6, gsrnamespace: 0, prop: 'description' })); a.more = (m.query?.pages || []).map(x => know({ id: x.pageid, title: x.title, about: x.description || '' })).filter(x => fit(x.title + ' ' + x.about)).slice(0, 4); } catch { a.more = []; } }
  // pictures hang in the room of the section they belong to, or the nearest one with space
  const index = secs.map(s => s.n), put = a.sections.map(() => []); for (const m of media) { let r = 0; for (let i = 0; i < index.length; i++) if (index[i] <= (m.part ?? 0)) r = i; for (let k = 0; k < put.length; k++) { const s = put[(r + k) % put.length]; if (s.length < 3) { s.push(m); break; } } } a.sections.forEach((s, i) => { s.pictures = put[i]; }); return a;
}
async function resolve(titles) { const out = new Map(); if (!titles.length) return out; const j = await get(q({ action: 'query', titles: titles.join('|'), prop: 'description|pageprops', ppprop: 'disambiguation', redirects: 1 })), by = new Map((j.query?.pages || []).filter(p => p.pageid && !p.pageprops).map(p => [p.title, know({ id: p.pageid, title: p.title, about: p.description || '' })])), hop = new Map([...(j.query?.normalized || []), ...(j.query?.redirects || [])].map(r => [r.from, r.to])); for (const t of titles) { let x = t; for (let i = 0; i < 3 && hop.has(x); i++) x = hop.get(x); const l = by.get(x); if (l && ![...out.values()].some(v => v.id === l.id)) out.set(t, l); } return out; }
async function pictures(title) {
  const j = await get(REST + 'page/media-list/' + encodeURIComponent(title.replace(/ /g, '_'))), all = (j.items || []).filter(m => m.type === 'image' && m.showInGallery !== false && /\/wikipedia\/commons\//.test(m.srcset?.[0]?.src || '') && (!/\.svg$/i.test(m.title) || m.leadImage) && fit(m.title + ' ' + (m.caption?.text || ''))).slice(0, 18); if (!all.length) return [];
  const i = await get(q({ action: 'query', titles: all.map(m => m.title.replace(/_/g, ' ')).join('|'), prop: 'imageinfo', iiprop: 'url|size|extmetadata', iiurlwidth: 960, iiextmetadatafilter: 'Artist|LicenseShortName' })), info = new Map((i.query?.pages || []).map(p => [p.title, p.imageinfo?.[0]]));
  return all.map(m => { const f = info.get(m.title.replace(/_/g, ' ')), x = f?.extmetadata || {}; if (!f?.thumburl || !(f.width > 220) || !x.LicenseShortName) return null; return { url: f.thumburl, w: f.width, h: f.height, page: f.descriptionurl, by: plain(x.Artist?.value).slice(0, 60) || 'Unknown', licence: plain(x.LicenseShortName.value).slice(0, 24), caption: plain(m.caption?.text).slice(0, 170), part: +m.section_id || 0 }; }).filter(Boolean);
}
/** How long ago, as somebody would say it. */
export const ago = (t, now = Date.now()) => { const s = Math.max(0, (now - t) / 1000); return s < 50 ? 'just now' : s < 90 ? 'a minute ago' : s < 3600 ? Math.round(s / 60) + ' minutes ago' : s < 5400 ? 'an hour ago' : s < 86400 ? Math.round(s / 3600) + ' hours ago' : s < 172800 ? 'yesterday' : Math.round(s / 86400) + ' days ago'; };

/** One picture for each page that has a free one on Commons: calls back with the page, the picture and who made it. Return false to stop. At most fifty pages. */
export async function covers(ids, each, width = 640) {
  const ask = async q => (await fetch('https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&action=query&' + q, { signal: AbortSignal.timeout(9000), credentials: 'omit' })).json(), file = new Map(); for (const p of (await ask('prop=pageimages&piprop=name&pilicense=free&pilimit=50&pageids=' + ids.slice(0, 50).join('|'))).query?.pages || []) if (p.pageimage && fit(p.pageimage) && !/\.svg$/i.test(p.pageimage)) file.set('File:' + p.pageimage.replace(/_/g, ' '), p.pageid); if (!file.size) return 0; let n = 0;
  for (const p of (await ask('prop=imageinfo&iiprop=url%7Csize%7Cextmetadata&iiurlwidth=' + width + '&iiextmetadatafilter=Artist%7CLicenseShortName&titles=' + encodeURIComponent([...file.keys()].join('|')))).query?.pages || []) { const f = p.imageinfo?.[0]; if (!f?.thumburl || !/\/commons\//.test(f.thumburl) || !f.extmetadata?.LicenseShortName) continue; const img = new Image(); img.crossOrigin = 'anonymous'; img.src = f.thumburl; try { await img.decode(); } catch { continue; } if (each(file.get(p.title), img, String(f.extmetadata.Artist?.value || 'Unknown').replace(/<[^>]*>/g, '').trim().slice(0, 44) + ', ' + f.extmetadata.LicenseShortName.value + ', Wikimedia Commons') === false) return n; n++; await new Promise(r => setTimeout(r, 0)); }
  return n;
}
