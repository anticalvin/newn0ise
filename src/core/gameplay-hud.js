// First Light's gameplay layout. Session-specific dialogs and touch actions are opt-in.
const markup = {
  status: `<div class="fl-status"><div class="fl-bar" data-bar="health" data-tone="teal" hidden><span aria-hidden="true">♥</span><i><u></u></i></div><div class="fl-bar" data-bar="stamina" data-tone="teal"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M13 2 5 13h6l-1 9 8-11h-6z"/></svg><i><u></u></i></div><div class="fl-bar" data-bar="wet" data-tone="violet"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 2.5c3.3 4.2 6 7.4 6 11a6 6 0 0 1-12 0c0-3.6 2.7-6.8 6-11z"/></svg><i><u></u></i></div><div class="fl-bar" data-bar="car" data-tone="pink" hidden><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M5 11l1.6-4.4A2 2 0 0 1 8.5 5h7a2 2 0 0 1 1.9 1.6L19 11h1v6h-2v1.5h-2V17H8v1.5H6V17H4v-6zm2.4 0h9.2l-1-3h-7.2z"/></svg><i><u></u></i></div></div>`,
  clock: `<div class="fl-clock"><span data-role="clock">16:42</span><span data-role="weather">CLEAR</span><button data-act="pause" aria-label="Pause menu">Ⅱ</button></div>`,
  map: `<div class="fl-mini"><div class="fl-mapwrap"><canvas class="fl-map" width="440" height="360" aria-label="Minimap"></canvas></div><div class="fl-objective"><span class="fl-kicker">Objective</span><b data-role="objective"></b><span data-role="dist"></span></div></div>`,
  context: `<div class="fl-context"><button data-act="interact" class="fl-interact" hidden></button><div class="fl-message" role="status"></div></div>`,
  vehicle: `<div class="fl-vehicle" hidden><span class="fl-kicker" data-role="carname"></span><div class="fl-speed"><b data-role="speed">0</b><span>km/h</span></div><div class="fl-vehline"><span data-role="gear">G1</span><span data-role="radio">Radio off</span></div><div class="fl-rpm"><i data-role="rpm"></i></div></div>`,
  touch: `<div class="fl-touch"><div class="fl-stick"><i></i></div><div class="fl-touch-right"><button data-act="interact">Use</button><button data-act="jump">Jump</button><button data-act="camera">View</button><button data-act="equipment">Gear</button><button data-act="phone">Phone</button></div></div>`,
  overlays: `<div class="fl-dialogue" role="dialog" aria-label="Conversation" hidden></div><div class="fl-activity" role="group" aria-label="Activity" hidden></div><div class="fl-modal" role="dialog" aria-modal="true"></div><div class="fl-debug" hidden></div>`,
};
const selectors = {
  health: '[data-bar="health"]', stamina: '[data-bar="stamina"]', wetness: '[data-bar="wet"]',
  clock: '.fl-clock', minimap: '.fl-mapwrap', objective: '.fl-objective', prompt: '.fl-context',
  vehicle: '.fl-vehicle', touch: '.fl-touch',
};
const corners = new Set(['top-left', 'top-right', 'bottom-left', 'bottom-right']);
const number = (value, low, high, fallback) => Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : fallback;
export function normalizeHud(config = {}) {
  const normalize = view => {
    const widgets = {};
    for (const [key, value] of Object.entries(view?.widgets || {})) {
      if (!Object.hasOwn(selectors, key) && key !== 'reticle' && key !== 'ammo') continue;
      if (!value || typeof value !== 'object') continue;
      widgets[key] = {
        visible: value.visible !== false,
        ...(corners.has(value.corner) ? { corner: value.corner } : {}),
        scale: number(value.scale, .6, 1.6, 1),
        opacity: number(value.opacity, .1, 1, 1),
      };
    }
    return { scale: number(view?.scale, .6, 1.6, 1), opacity: number(view?.opacity, .1, 1, 1), widgets };
  };
  return { ...normalize(config), ...(config?.touch ? { touch: normalize(config.touch) } : {}) };
}

export class GameplayHud {
  constructor(root, { firstLight = false, config, mount = true } = {}) {
    this.element = document.createElement('div');
    this.element.className = 'fl-hud';
    this.element.innerHTML = firstLight ? Object.values(markup).join('') : markup.status + markup.map + markup.vehicle;
    this.widgets = new Map();
    this.defaults = new Map();
    for (const [name, selector] of Object.entries(selectors)) this.bind(name, this.element.querySelector(selector));
    this.root = root;
    if (mount) this.show();
    this.touch = matchMedia('(pointer: coarse)');
    this.changed = () => this.apply();
    this.touch.addEventListener('change', this.changed);
    this.configure(config);
  }

  bind(name, element) {
    if (!element) return;
    this.widgets.set(name, element);
    this.defaults.set(name, Object.fromEntries(['zoom', 'position', 'top', 'right', 'bottom', 'left'].map(key => [key, element.style[key]])));
  }

  configure(config) { this.config = normalizeHud(config); this.apply(); return this.config; }
  apply() {
    const cfg = this.config;
    const touch = this.touch.matches ? cfg.touch : null;
    for (const [name, el] of this.widgets) {
      const base = cfg.widgets[name], setting = touch?.widgets[name] || base;
      const scale = (touch?.scale ?? cfg.scale) * (setting?.scale ?? 1);
      const opacity = (touch?.opacity ?? cfg.opacity) * (setting?.opacity ?? 1);
      const css = el.style;
      Object.assign(css, this.defaults.get(name));
      el.classList.toggle('fl-widget-off', setting?.visible === false);
      if (opacity === 1) css.removeProperty('--fl-widget-opacity');
      else css.setProperty('--fl-widget-opacity', opacity);
      if (name === 'reticle') css.setProperty('--fl-widget-scale', scale);
      if (name !== 'reticle' && scale !== 1) css.zoom = scale;
      if (setting?.corner && name !== 'reticle') {
        css.position = 'fixed';
        css.inset = 'auto';
        const [y, x] = setting.corner.split('-');
        css[y] = 'calc(18px + env(safe-area-inset-' + y + '))';
        css[x] = 'calc(18px + env(safe-area-inset-' + x + '))';
      }
    }
  }

  show() { if (!this.element.isConnected) this.root.append(this.element); }
  hide() { this.element.remove(); }
  dispose() { this.touch.removeEventListener('change', this.changed); this.element.remove(); }
}
