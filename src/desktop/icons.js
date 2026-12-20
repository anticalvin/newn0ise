// Icon art: original SVG drawn on a 64 grid, each filled by its own two-stop gradient (ported from the Rotten Orchard demo, extended with the n0ise tools).
const ART = {
  brand: '<image href="assets/brand/ghost.svg" width="64" height="64"/>',
  finder: '<rect x="7" y="7" width="50" height="50" rx="12" fill="url(#g)"/><path d="M31 8v49" stroke="#285e9e" stroke-width="1.4"/><path d="M31 8h14q12 0 12 12v25q0 12-12 12H31Z" fill="#dcefff88"/><path d="M18 25v5m25-5v5M31 20l-4 14h7m-15 4q13 12 25 0" stroke="#174478" stroke-width="2.3" stroke-linecap="round" fill="none"/>',
  folder: '<path d="M5 19v-7q0-3 4-3h17l6 7h22q5 0 5 5v31H5Z" fill="#3275ad"/><path d="M6 22h53l-4 31H8Z" fill="url(#g)" stroke="#397bab"/><path d="M9 25h46" stroke="#d8f2ff" stroke-width="2"/>',
  disk: '<path d="M11 7h42l7 35v12q0 4-4 4H8q-4 0-4-4V42Z" fill="url(#g)" stroke="#78889c"/><path d="M4 42h56M13 49h22" stroke="#697c93"/><circle cx="50" cy="50" r="3" fill="#72bf68"/>',
  note: '<path d="M13 5h28l12 12v42H13Z" fill="url(#g)" stroke="#a3acb9"/><path d="M41 5v13h12M20 27h25m-25 7h25m-25 7h19m-19 7h16" stroke="#8d9db3" stroke-width="1.5"/><path d="M40 48l12-18 5 3-12 18-7 3Z" fill="#dfa647" stroke="#967346"/>',
  settings: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#788898"/><path d="M32 11l4 5 7-1 2 7 6 3-2 7 2 7-6 3-2 7-7-1-4 5-5-5-7 1-2-7-6-3 2-7-2-7 6-3 2-7 7 1Z" fill="#e5ecf3" stroke="#788b9c"/><circle cx="32" cy="32" r="10" fill="#8299af" stroke="#596e83"/>',
  trash: '<path d="M13 17h38l-5 41H18Z" fill="url(#g)" stroke="#8693a4"/><path d="M9 16h46M23 9h18M24 24l2 27m12-27-2 27M32 24v27" fill="none" stroke="#788a9f" stroke-width="2.3"/>',
  photo: '<rect x="5" y="8" width="54" height="49" rx="4" fill="#f8f9fb" stroke="#a3b0c2"/><rect x="9" y="12" width="46" height="36" rx="2" fill="url(#g)"/><circle cx="44" cy="22" r="5" fill="#ffe5a7"/><path d="M9 46l15-20 11 13 8-9 12 16" fill="#486c75"/>',
  studio: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#8a7aa8"/><rect x="14" y="14" width="26" height="26" rx="3" fill="#fff" opacity=".9"/><rect x="24" y="24" width="26" height="26" rx="3" fill="#2b2f45" opacity=".92"/><path d="M30 44l5-12 5 8 3-4 4 8Z" fill="#a9b4ff"/><circle cx="19" cy="20" r="2.6" fill="#ee7a8a"/>',
  effects: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#6f8895"/><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M12 22q10-9 20 0t20 0"/><path d="M12 32q10-9 20 0t20 0" opacity=".8"/><path d="M12 42q10-9 20 0t20 0" opacity=".6"/></g>',
  camera: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#7a6f6f"/><path d="M14 22h8l3-5h14l3 5h8q3 0 3 3v20q0 3-3 3H14q-3 0-3-3V25q0-3 3-3Z" fill="#ffffff55" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><circle cx="32" cy="34" r="9" fill="#2b2b33" stroke="#fff" stroke-width="2.2"/><circle cx="29" cy="31" r="2.4" fill="#fff" opacity=".8"/>',
  lab: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#667c70"/><path d="M26 12h12M29 12v14L16 48q-2 5 3 5h26q5 0 3-5L35 26V12" fill="#ffffff55" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><circle cx="29" cy="43" r="3" fill="#fff"/><circle cx="37" cy="38" r="2" fill="#fff"/>',
  cube: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#6c7f9e"/><path d="M32 12l17 9v19l-17 9-17-9V21Z" fill="#ffffff44" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"/><path d="M15 21l17 9 17-9M32 30v19" stroke="#fff" stroke-width="2.2" fill="none"/>',
  person: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#8f7a6a"/><circle cx="32" cy="22" r="8" fill="#fff"/><path d="M15 52q0-17 17-17t17 17Z" fill="#fff"/>',
  board: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#8d8a78"/><rect x="13" y="15" width="22" height="16" rx="3" fill="#fff" opacity=".92"/><circle cx="46" cy="22" r="6" fill="#2b2f45" opacity=".9"/><path d="M14 49q9-14 18-4t18-9" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><path d="M16 38h14" stroke="#7c7660" stroke-width="2.4" stroke-linecap="round"/>',
  nodes: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#7a7aa0"/><path d="M19 22h12q8 0 8 10t8 10" fill="none" stroke="#fff" stroke-width="2.6"/><circle cx="17" cy="22" r="5" fill="#fff"/><circle cx="47" cy="42" r="5" fill="#fff"/><circle cx="35" cy="22" r="3.2" fill="#fff" opacity=".7"/>',
  core: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#5a6a7e"/><path d="M32 11l19 11v21L32 54 13 43V22Z" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><path d="M27 25l13 7-13 7Z" fill="#fff"/>',
  moon: '<rect x="5" y="5" width="54" height="54" rx="12" fill="url(#g)" stroke="#4d587a"/><path d="M40 14a19 19 0 1 0 10 31A17 17 0 0 1 40 14Z" fill="#f3f1ff"/><path d="M8 52q12-7 24-3t24-4" stroke="#9fb3ff" stroke-width="2" fill="none" opacity=".8"/>',
  arcade: '<path d="M16 15q-8 0-11 13L3 44q0 12 10 10l14-12h10l14 12q10 2 10-10l-2-16q-3-13-11-13Z" fill="url(#g)" stroke="#657194"/><path d="M17 23v16m-8-8h16" stroke="#f4f7fc" stroke-width="5" stroke-linecap="round"/><circle cx="45" cy="26" r="4" fill="#f5b94e"/><circle cx="52" cy="34" r="4" fill="#d45b71"/>',
  clock: '<circle cx="32" cy="32" r="26" fill="url(#g)" stroke="#788898"/><path d="M32 16v17l11 7" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round"/>',
  help: '<circle cx="32" cy="32" r="26" fill="url(#g)"/><text x="32" y="44" text-anchor="middle" font-size="38" fill="white" font-weight="bold">?</text>',
};
const PAL = {
  finder: ['#b8e6ff', '#3681c3'], folder: ['#d0efff', '#65a5d7'], disk: ['#e7edf5', '#9daec2'], note: ['#fff', '#dce3ec'], settings: ['#dce5f1', '#9baec6'],
  trash: ['#e3eef6', '#a3b3c6'], photo: ['#b8ddec', '#5d98b2'], studio: ['#c9b8f2', '#6a50b8'], effects: ['#9fe0e6', '#2a7f9b'], camera: ['#e3cfcf', '#7a5a62'], lab: ['#b6e8c4', '#3d8a63'],
  cube: ['#a9c8f6', '#3f64b4'], person: ['#f5cfb4', '#c27850'], nodes: ['#c1c3f6', '#5a5ec0'], board: ['#f1e6c8', '#a8935a'], core: ['#9fb1c8', '#37465c'], moon: ['#8a98d8', '#232b5e'], arcade: ['#b5c6ea', '#6179a8'], clock: ['#e6eef6', '#9aaec4'], help: ['#a3d2ff', '#4382c5'],
};
let n = 0;
export const hasIcon = id => !!ART[id];
/** A fresh <svg class="art"> for an icon id; every instance gets its own gradient id so duplicates never clash. */
export function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 64 64'); svg.setAttribute('class', 'art'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
  const c = PAL[id] || PAL.note, g = 'ig' + (++n);
  svg.innerHTML = `<defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs>` + (ART[id] || ART.note).replaceAll('url(#g)', `url(#${g})`);
  return svg;
}

// Wallpapers: the demo's six abstract gradients, generated as SVG data URLs (no files, no network).
export const WALLS = [['Signal Hill', '#b8daf6', '#2b5caa', '#7b9ad3', '#e3f1ff'], ['Bruised plum', '#e0d0f4', '#60468f', '#aa85cc', '#f0c7e8'], ['Foreshore', '#d2ece1', '#276d7b', '#77b6ae', '#c6f1df'], ['Apricot', '#f8d7be', '#ad6d84', '#e7a29a', '#ffe8bd'], ['Mineral', '#e3edf3', '#637891', '#9caec0', '#f8f9fa'], ['Deep blue', '#94b3f0', '#142e73', '#456db5', '#9ec9f9']];
export function wallpaper(i) {
  const [, a, b, c, d] = WALLS[i] || WALLS[0];
  // Offset contour lines along the ridges of the Cape.
  if(i===0){
    const ridges=Array.from({length:78},(_,k)=>{
      const y=310+k*7;
      return `<path fill="none" stroke="#cafbff" opacity=".32" d="M-20 ${y+65} Q150 ${y-125+k*2} 310 ${y+10} S520 ${y-155+k*2} 630 ${y-120+k} S890 ${y-140} 960 ${y-44} S1140 ${y+35} 1230 ${y-75}"/>`;
    }).join('');
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#352957"/><stop offset=".34" stop-color="#ff9271"/><stop offset=".52" stop-color="#197996"/><stop offset="1" stop-color="#06132e"/></linearGradient></defs><rect width="1200" height="800" fill="url(#sky)"/><circle cx="435" cy="212" r="73" fill="#ffe6ab"/><path fill="#103350" d="M0 395Q150 185 310 320T630 190L875 180 1050 325 1200 240V800H0Z"/>${ridges}</svg>`);
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="a" x2=".8" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="b" x1="0" y1="1" x2="1" y2="0"><stop stop-color="${b}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient><linearGradient id="c" x2=".4" y2="1"><stop stop-color="${d}" stop-opacity=".85"/><stop offset="1" stop-color="${c}" stop-opacity=".1"/></linearGradient></defs><rect width="1200" height="800" fill="url(#a)"/><path d="M-100 550C180 280 290 650 560 335S960 -70 1300 125V800H-100Z" fill="url(#b)"/><path d="M-100 580C180 280 285 690 575 345S970 -60 1300 145" fill="none" stroke="${d}" stroke-opacity=".38" stroke-width="5"/><path d="M-100 790C250 470 440 820 730 470S1060 150 1300 340V800Z" fill="url(#c)"/><path d="M-100 775C250 470 440 820 730 470S1060 150 1300 340" fill="none" stroke="${d}" stroke-opacity=".28" stroke-width="3"/></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
