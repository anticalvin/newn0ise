// n0/engine Module API. The engine knows nothing about any game: a game, a template or a tool is a Module and is registered with `engine.use(module)`.
//
//   defineModule({
//     name:       'horde',                          unique id
//     routes:     ['horde', 'horde-tps'],           start routes this module answers (`engine.start(route, opts)`, `?start=<route>`, the start sheet)
//     prefix:     'horde.',                         every command with this prefix is routed to the module (also: claims(c) for a custom test)
//     commands:   { 'horde.start': 'what it does' } listed by {"cmd":"describe"}
//     components: { name: { label, schema } }       data components, validated and shown in the details panel like the built-in ones
//     captures:   true,                             while active, the module owns input AND every command (editor ignores them)
//     capturesInput: true,                          while active, only input is owned: the editor's pointer, wheel and keys stand down, but commands (undo, entity.*) still work
//     keepsMode:  false,                            a shipped player keeps the editor mode for this route (arcade games)
//     expose:     'horde',                          app[expose] = host, for older callers
//     setup(engine, app) -> host                    build the host once. host.active (getter) says if it is running
//     start(host, route, opts)                      begin a route
//     frame:      { phase: 'pre' | 'input', run(host, dt, ctx) -> bool }   take over the frame while active; true means "handled, skip the editor frame"
//     presentation: { context, phase, update(host,dt,ctx), render(host,ctx) }   registered scene presentation
//     tick(host, dt)                                runs every editor frame (not owned frames): for always-on layers
//     exec(host, cmd, core)                         handle a command
//   })
// A module that needs the world to be reset when it starts calls engine.session.enter('<name>') itself (session.js), like any other context.
export function defineModule(def) {
  if (!def || typeof def.name !== 'string' || !def.name) throw new Error('module needs a name');
  if (typeof def.setup !== 'function') throw new Error('module ' + def.name + ' needs setup(engine, app) -> host');
  return Object.freeze({ routes: [], commands: {}, components: {}, captures: false, capturesInput: false, keepsMode: false, ...def });
}
