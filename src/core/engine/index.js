// n0/engine: the runtime library. Session (state + input stack + fixed-step systems), Module API, ECS, events, assets, save/load.
// It contains no game code: first-light, horde, open-world and the rest live in projects/templates/* and register through `engine.use(module)`.
import { Session, InputStack, Systems, STATES } from './session.js';
import { defineModule } from './module.js';
import { ComponentRegistry, World, Store } from './ecs.js';

export { Session, InputStack, Systems, STATES, defineModule, ComponentRegistry, World, Store };
export { createStandalone } from './standalone.js';

export class Engine {
  constructor(app) {
    this.app = app; this.mods = new Map(); this.hosts = new Map(); this.routes = new Map();
    this.components = new ComponentRegistry(); this.world = new World(app);
  }
  get session() { return this.app.session; }
  get events() { return this.app.events; }
  get assets() { return this.app.assets; }
  save() { return this.app.core.serialize(); }
  load(doc) { return this.app.core.load(doc); }
  use(mod) {
    if (this.mods.has(mod.name)) throw new Error('module "' + mod.name + '" is already in use');
    const host = mod.setup(this, this.app); this.mods.set(mod.name, mod); this.hosts.set(mod.name, host);
    for (const r of mod.routes) { if (this.routes.has(r)) throw new Error('route "' + r + '" is taken by ' + this.routes.get(r).name); this.routes.set(r, mod); }
    for (const [n, d] of Object.entries(mod.components)) this.components.register(n, d, mod.name);
    if (mod.expose) this.app[mod.expose] = host;
    return host;
  }
  host(name) { return this.hosts.get(name); }
  isActive(name) { const h = this.hosts.get(name); return !!(h && h.active); }
  // a module that owns input is running: the editor's pointer, wheel and key handlers stand down
  capturing() { for (const [n, m] of this.mods) if ((m.captures || m.capturesInput) && this.hosts.get(n).active) return true; return false; }
  hasRoute(r) { return this.routes.has(r); }
  keepsMode(r) { const m = this.routes.get(r); return !!(m && m.keepsMode); }
  start(route, opts) { const m = this.routes.get(route); if (!m) return undefined; return m.start(this.hosts.get(m.name), route, opts || {}); }
  // commands: first a captured module (active, captures) gets everything, then a module whose prefix/claims matches. undefined = nobody claimed it
  exec(c, core) {
    for (const [n, m] of this.mods) { const h = this.hosts.get(n); if (m.captures && h.active && m.exec) return m.exec(h, c, core); }
    for (const [n, m] of this.mods) { if (!m.exec) continue; const h = this.hosts.get(n); if (m.claims ? m.claims(c, h) : (m.prefix && c.cmd.startsWith(m.prefix))) return m.exec(h, c, core); }
    return undefined;
  }
  commands() { const o = {}; for (const m of this.mods.values()) Object.assign(o, m.commands); return o; }
  // owned frame: true when an active module took it. `phase` is 'pre' (before the editor polls input) or 'input' (after)
  frame(phase, dt, ctx) { for (const [n, m] of this.mods) { const h = this.hosts.get(n); if (m.frame && m.frame.phase === phase && h.active && m.frame.run(h, dt, ctx)) return true; } return false; }
  // Core chooses the active scene from the input stack, updates it once, and then presents it.
  // The module contributes its scene-specific update and render functions to the runtime.
  present(phase, dt, context) {
    for (const owner of [...this.session.input.items].reverse()) {
      for (const [name, mod] of this.mods) {
        const layer = mod.presentation;
        if (!layer || layer.context !== owner || layer.phase !== phase) continue;
        const host = this.hosts.get(name);
        if (!host.active) continue;
        if (!context?.still) layer.update(host, dt, context);   // still: drawn, not stepped (something is being read on top of it)
        if (host.active) layer.render(host, context);
        return true;
      }
    }
    return false;
  }
  tick(dt) { for (const [n, m] of this.mods) if (m.tick) m.tick(this.hosts.get(n), dt); }
}
