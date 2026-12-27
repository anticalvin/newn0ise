# Mzanzi • Street encounters and daylight

27 December 2026

## What to try

In a four-star pursuit, watch officers move from shelter into a firing position. Move behind an obstruction during a burst. When they regain sight, they must raise and settle the weapon again. A nearby round can make an officer drop back during a burst. The same timing applies to armed crews.

Look for civilians already beside low cover when a loud player shot goes off. They can crouch there even if they would otherwise run. A distant wall does not count. This extra response excludes road crossings and indoor encounters.

## Implementation and limits

- Cover selection checks the step from shelter to the firing position and separates reserved firing positions. The periodic check releases a post when the step or firing position becomes obstructed. These are sampled paths through existing collision data.
- The firing frame refreshes the sight sample. A standing combat actor in the shot corridor can interrupt fire. This check uses a body-width approximation and does not include every background pedestrian.
- Suppression, reloading, movement to shelter and broken sight release the shared firing turn. Damage, heat thresholds and magazine sizes stay unchanged.
- Shared outdoor standard materials get warmer ground bounce, cooler sky fill and a grazing highlight in daylight. Direct sunlight and lamp emission retain their existing calculations.
- Return fire uses the existing muzzle light. Tracers fade along their length. Each spark keeps its own colour and fades independently. Both pools skip drawing and simulation when idle. The frame still uses eight lines and 96 points, with no additional render pass.

## Repeatable checks

Run from the repository root with the world data present.

```sh
node tools/build.mjs
node --test tools/{mzanzi-contact,armed,chase,cover,wits,street-contact,streetlife,night-street,town-ground,leviathan-police}-test.mjs
node tools/core-smoke.mjs --gpu 'world: guns are real' 'police: at four stars' 'police: their cars'
```

61 Node tests passed. The 20, 60 and 120 Hz cases exercise simulated time steps. They do not measure device frame rates.

## Playtest results

All three scenarios passed in headless Chrome with GPU rendering across two runs. The first crew run timed out while Chrome treated the page as hidden. Focus emulation let the frame loop advance. The rerun verified weapon models, reload pose, crew return fire, stopping on defeat and dropped ammunition. Both the patrol collision check and the four-star cover, reload and suppression encounter passed.

The viewport was reduced to 480 × 300 during testing. Frame pacing varied substantially during streaming, including single-digit FPS samples. No performance gain or physical phone result is claimed. The browser encounters took place in Cape Town.

Another 72 tests passed across traffic, wanted levels, vehicles, patrols, combat hits and city life. Project index and import cycle checks also passed.

```sh
node --test tools/{car-ride,car-tilt,car-walls,dens,gunkit,leviathan-traffic,patrolcar,street-placement,traffic-flow,traffic,wanted,cape-life,leviathan-hits}-test.mjs
npm run check:cycles
npm run check:projects
```
