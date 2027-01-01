import {MZ_DESKTOP_APPS} from './mzanzi-apps.js';
// The curated app set. Every entry is either a first-party n0ise page that runs in a sandboxed <iframe> ("page") or a small built-in app drawn by the desktop itself ("native").
// Sandbox rule: default `allow-scripts allow-pointer-lock`; each extra token comes from a declared need that the app's source proves (see docs/DESKTOP.md). Never top-navigation.
export const SANDBOX_BASE = ['allow-scripts', 'allow-pointer-lock'];
export const NEED_TOKENS = {
  storage: ['allow-same-origin'],            // first-party pages that keep projects in localStorage or IndexedDB, and load module scripts from their own origin
  downloads: ['allow-downloads'],            // export and "save" buttons
  modals: ['allow-modals'],                  // confirm() before deleting, alert() on errors
  popups: ['allow-popups', 'allow-popups-to-escape-sandbox'], // "open in a new tab" links
  forms: ['allow-forms'],
};
export const FORBIDDEN_TOKENS = ['allow-top-navigation', 'allow-top-navigation-by-user-activation', 'allow-top-navigation-to-custom-protocols', 'allow-orientation-lock', 'allow-presentation', 'allow-storage-access-by-user-activation'];
export const PERMISSIONS = { camera: 'camera', mic: 'microphone', fullscreen: 'fullscreen', clipboard: 'clipboard-write; clipboard-read', autoplay: 'autoplay', gamepad: 'gamepad', xr: 'xr-spatial-tracking' };

/** The sandbox attribute value for an app: base + one token set per declared need. */
export function sandboxFor(app) {
  const set = new Set(SANDBOX_BASE);
  for (const n of app.needs || []) for (const t of NEED_TOKENS[n] || []) set.add(t);
  return [...set].join(' ');
}
export const allowFor = app => (app.perms || []).map(p => PERMISSIONS[p]).filter(Boolean).join('; ');

// `cat`: make (creative tools), play (worlds and games), system (desktop's own). `heavy`: GPU/WASM pages, restored suspended instead of auto-starting.
const ALL_APPS = [
  { id: 'files', kind: 'native', name: 'Files', cat: 'system', icon: 'finder', size: [620, 420], blurb: 'Your projects, creations, saves and notes.', dock: true, single: true },
  { id: 'studio', kind: 'page', name: 'Studio', cat: 'make', icon: 'studio', url: 'studio-app.html', size: [980, 640], needs: ['storage', 'downloads', 'modals', 'popups'], perms: ['clipboard', 'fullscreen'], blurb: 'Layers, type, shapes and posters.', dock: true },
  { id: 'library', kind: 'page', name: 'Library', cat: 'make', icon: 'board', url: 'library.html', size: [960, 640], needs: ['storage', 'modals'], perms: [], blurb: 'Everything you saved, in every tool.' },
  { id: 'effects', kind: 'page', name: 'Effects', cat: 'make', icon: 'effects', url: 'effects.html', size: [940, 620], needs: ['storage', 'downloads', 'modals'], perms: ['camera', 'mic', 'clipboard'], blurb: 'Live effect stack for photo, video and camera.', dock: true },
  { id: 'camera', kind: 'page', name: 'Camera', cat: 'make', icon: 'camera', url: 'effects.html?cam=1', size: [760, 560], needs: ['storage', 'downloads', 'modals'], perms: ['camera', 'mic', 'clipboard'], blurb: 'Shoot photo or video through live effects.', dock: true },
  { id: 'lab', kind: 'page', name: 'Lab', cat: 'make', icon: 'lab', url: 'lab.html', size: [940, 620], needs: ['storage', 'downloads', 'modals', 'popups'], perms: ['clipboard'], blurb: 'Code sketches and generative vector art.', dock: true },
  { id: '3d', kind: 'page', name: '3D', cat: 'make', icon: 'cube', url: '3d.html', size: [980, 640], needs: ['storage', 'downloads', 'modals'], perms: ['camera', 'clipboard', 'fullscreen'], blurb: 'Models, materials, scenes and renders.', dock: true },
  { id: 'character', kind: 'page', name: 'Character', cat: 'make', icon: 'person', url: 'character.html', size: [940, 620], needs: ['storage', 'downloads', 'modals'], perms: ['clipboard'], blurb: 'Build, dress and pose a figure.', dock: true, heavy: true },
  { id: 'board', kind: 'page', name: 'Board', cat: 'make', icon: 'board', url: 'board.html', size: [980, 640], needs: ['storage', 'downloads'], perms: ['clipboard'], blurb: 'An infinite canvas for notes, images, shapes and sketches.', dock: true },
  { id: 'living', kind: 'page', name: 'Living', cat: 'make', icon: 'living', url: 'living.html', size: [960, 640], needs: ['storage', 'downloads'], perms: ['mic'], blurb: 'Words and pictures that are alive.', dock: true },
  { id: 'signals', kind: 'page', name: 'Signals', cat: 'make', icon: 'signals', url: 'signals.html', size: [980, 660], needs: ['storage', 'downloads', 'modals'], perms: ['mic', 'camera'], blurb: 'One sound moves every tool at once.' },
  { id: 'sculpt', kind: 'page', name: 'Sculpt', cat: 'make', icon: 'sculpt', url: 'sculpt.html', size: [980, 660], needs: ['storage', 'downloads'], perms: ['microphone'], blurb: 'Sounds, shadows and mountains as solids.' },
  { id: 'time', kind: 'page', name: 'Time', cat: 'make', icon: 'time', url: 'time.html', size: [980, 660], needs: ['storage', 'downloads'], perms: [], blurb: 'Cut a video with a line you draw.' },
  { id: 'breed', kind: 'page', name: 'Breed', cat: 'make', icon: 'breed', url: 'breed.html', size: [980, 660], needs: ['storage', 'downloads'], perms: ['microphone'], blurb: 'Cross two unlike things, get nine children.' },
  { id: 'nodes', dock: true, kind: 'page', name: 'Nodes', cat: 'make', icon: 'nodes', url: 'nodes.html', size: [900, 600], needs: ['storage'], blurb: 'Where your work flows between tools.' },
  { id: 'core', kind: 'page', name: 'Core', desktopOnly: true, cat: 'play', icon: 'core', url: 'core.html', size: [1040, 660], needs: ['storage', 'downloads', 'modals', 'popups'], perms: ['gamepad', 'fullscreen', 'autoplay', 'clipboard'], blurb: 'The n0ise game engine: build and play.', dock: true, heavy: true },
  { id: 'neuralnet', kind: 'page', name: 'Neural-Net', desktopOnly: true, cat: 'play', icon: 'moon', url: 'neural-net.html', size: [1120, 720], needs: ['storage'], perms: ['fullscreen', 'autoplay'], blurb: 'A strange town inside the internet. Drink, dream, box.' },
  { id: 'afterhours', kind: 'page', name: 'After Hours', desktopOnly: true, cat: 'play', icon: 'moon', url: 'after-hours.html', size: [1040, 660], needs: ['storage', 'downloads', 'modals'], perms: ['gamepad', 'fullscreen', 'autoplay'], blurb: 'Drive a rainy coastal district at night.', dock: true, heavy: true },
  { id: 'notes', kind: 'native', name: 'Notes', cat: 'system', icon: 'note', size: [480, 380], blurb: 'Plain text notes, saved in this browser.', dock: true },
  { id: 'settings', kind: 'native', name: 'Settings', cat: 'system', icon: 'settings', size: [520, 420], blurb: 'Wallpaper, sound and appearance.', dock: true, single: true },
  { id: 'about', kind: 'native', name: 'About', cat: 'system', icon: 'brand', size: [360, 320], single: true, hidden: true },
];
/** Phones and narrow screens get the launcher only: apps marked desktopOnly (Core, After Hours) are not listed or opened. The check is ui/device.js (window.n0Device). */
export const isMobile = () => typeof window !== 'undefined' && !!(window.n0Device && window.n0Device.mobile);
// The apartment hosts the actual Orchard shell with a scoped app set.
// Host apps send only a fixed app id, never account credentials or arbitrary commands.
export const neuralDesktop = () => typeof window!=='undefined' && !!window.parent && window.parent!==window && new URLSearchParams(window.location?.search||'').get('neural')==='1';
const NEURAL_HOST_APPS = [
 {id:'nn-people',kind:'neural',name:'People',cat:'system',icon:'person',dock:true,blurb:'Friends, requests and travel invitations.'},
 {id:'nn-messages',kind:'neural',name:'Messages',cat:'system',icon:'note',dock:true,blurb:'Private messages with confirmed friends.'},
 {id:'nn-party',kind:'neural',name:'Party',cat:'system',icon:'nodes',dock:true,blurb:'Travel together and private party text.'},
 {id:'nn-web',kind:'neural',name:'Web',cat:'system',icon:'signals',dock:true,blurb:'Prepare a real web link or video player.'},
 {id:'nn-workshop',kind:'neural',name:'World notebook',cat:'make',icon:'board',dock:true,blurb:'Create and preview a private world.'},
 {id:'nn-publish',kind:'neural',name:'Creator review',cat:'make',icon:'moon',dock:true,blurb:'Review and submit compatible worlds.'},
 {id:'nn-arrange',kind:'neural',name:'Apartment',cat:'system',icon:'folder',dock:false,blurb:'Arrange the rooms you own.'}
];
export const mzanziDesktop=()=>typeof window!=='undefined'&&!!window.parent&&window.parent!==window&&new URLSearchParams(window.location?.search||'').get('mzanzi')==='1';
const MZ_HOST_APPS=MZ_DESKTOP_APPS.map(([id,name,blurb,icon])=>({id:'mz-'+id,kind:'mzanzi',name,cat:'system',icon,dock:true,blurb}));
const neuralSet=new Set(['files','core','3d','studio','character','notes','settings','about']);
const chosen=mzanziDesktop()?[...MZ_HOST_APPS,...ALL_APPS.filter(a=>['settings','about'].includes(a.id))]:neuralDesktop()?[...NEURAL_HOST_APPS,...ALL_APPS.filter(a=>neuralSet.has(a.id))]:ALL_APPS;
export const APPS = isMobile() ? chosen.filter(a => !a.desktopOnly) : chosen;
export const byId = id => APPS.find(a => a.id === id) || null;
export const pages = () => APPS.filter(a => a.kind === 'page');
