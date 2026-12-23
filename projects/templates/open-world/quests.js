// Missions as data. A quest is a list of steps; `tick` is the one rule that says when a step is finished, and it is pure (tested in tools/quests-test.mjs).
// Places marked [lat, lon] are real coordinates. `{ near: [min, max] }` is a street corner that far from where the quest began. People, crews and stories are fiction.
//
// step.do   go      be within r of `at` (`by`: 'foot' or 'car' if it matters; `stop`: standing still)
//           hold    be on foot within r of `at` and hold E for `secs`
//           fight   the crew at `at` is down
//           ride    be driving the class `vc` (life.js parks one at `at` when `park` is set)
//           bring   be within r of `at`, stopped, still in the class `vc`
//           lose    no wanted stars left
// step.limit seconds for this step. quest.pay in rand.
export const HUBS = {
  capetown: { name: 'Cape Town', line: 'The mountain, the harbour, the wind', lat: -33.9226, lon: 18.4203, boss: 'Shireen', role: 'Runs a taxi rank off the Grand Parade' },
  johannesburg: { name: 'Johannesburg', line: 'Gold under the streets, storms over them', lat: -26.2018, lon: 28.0316, boss: 'Bra Vusi', role: 'Knows every panel beater south of the ridge' },
  durban: { name: 'Durban', line: 'Warm sea, long nights, sugar cane', lat: -29.8585, lon: 31.0265, boss: 'Priya', role: 'Clears containers nobody asks about' }
};
const go = (at, text, o = {}) => ({ do: 'go', at, text, r: 14, ...o }), hold = (at, text, secs = 2, o = {}) => ({ do: 'hold', at, text, secs, r: 4.5, ...o }), fight = (at, n, crew, text) => ({ do: 'fight', at, n, crew, text, r: 60 });
const ride = (vc, text, at = null) => ({ do: 'ride', vc, text, at, park: !!at }), bring = (vc, at, text, o = {}) => ({ do: 'bring', vc, at, text, r: 16, ...o }), lose = (text = 'Lose the police') => ({ do: 'lose', text });

export const STORY = {
  capetown: [
    { id: 'ct1', name: 'Rank rules', pay: 900, intro: 'My driver is sick and the rank is full. Take the minibus, fill it, and do not be late.', steps: [
      ride('taxi', 'Take the minibus at the Grand Parade', [-33.9252, 18.4262]), go([-33.9179, 18.4203], 'Pick up at Riebeek Street', { stop: 1, by: 'car' }), go([-33.9103, 18.4095], 'Pick up in Green Point', { stop: 1, by: 'car', limit: 240 }), bring('taxi', [-33.9065, 18.4222], 'Drop everyone at the Clock Tower', { limit: 260 })] },
    { id: 'ct2', name: 'Lights on Signal Hill', pay: 1500, intro: 'The Nightjars left a case up on Signal Hill. Go up, take it, and come down the other side.', steps: [
      go([-33.9172, 18.4037], 'Drive up Signal Hill', { r: 40 }), fight([-33.9172, 18.4037], 3, 'Nightjars', 'Deal with the Nightjars'), hold([-33.9172, 18.4037], 'Take the case', 2.5), go([-33.9515, 18.3778], 'Take it to Camps Bay', { r: 24, limit: 420 })] },
    { id: 'ct3', name: 'Paper cargo', pay: 2200, intro: 'There is a manifest in the harbour with my name on it. I want it to stop existing.', steps: [
      go([-33.9141, 18.4313], 'Get into the docks', { r: 40 }), hold([-33.9141, 18.4313], 'Burn the manifest', 4, { crime: 3 }), lose('Shake the harbour police'), go([-33.9290, 18.4610], 'Meet Shireen in Salt River', { r: 18 })] },
    { id: 'ct4', name: 'The Strand Street job', pay: 6000, intro: 'One van, two guards, a Friday. After this you can buy the rank.', steps: [
      { do: 'ride', vc: 'cashvan', text: 'Stop a cash van and take it', van: true }, lose(), bring('cashvan', [-33.9335, 18.4700], 'Hide the van in Salt River')] }
  ],
  johannesburg: [
    { id: 'jb1', name: 'Gusheshe', pay: 1000, intro: 'This car is older than you and it still pulls. Bring it back warm, not broken.', steps: [
      ride('sedan', 'Take the red saloon in Newtown', [-26.2030, 28.0330]), go([-26.1888, 28.0427], 'Constitution Hill', { by: 'car', r: 24, limit: 170 }), go([-26.1755, 28.0060], 'Seventh Street, Melville', { by: 'car', r: 24, limit: 260 }), bring('sedan', [-26.2018, 28.0316], 'Back to Newtown', { limit: 280 })] },
    { id: 'jb2', name: 'Fifty-four floors', pay: 1700, intro: 'Somebody at Ponte is collecting money that belongs to me. Collect it back.', steps: [
      go([-26.1906, 28.0572], 'Go to Ponte Tower', { r: 60 }), fight([-26.1912, 28.0560], 4, 'Kestrels', 'Talk to the Kestrels the hard way'), hold([-26.1912, 28.0560], 'Take the money back', 2), go([-26.2054, 28.0470], 'Bring it to the Carlton Centre', { r: 24 })] },
    { id: 'jb3', name: 'Reef gold', pay: 2600, intro: 'Gold came out of this ground. Some of it is in a glass case. You see where this goes.', steps: [
      { do: 'rob', kind: 'jeweller', text: 'Empty a jewellery shop' }, lose(), go([-26.2360, 28.0130], 'Drop it near the old mine at Gold Reef', { r: 40 })] },
    { id: 'jb4', name: 'M1 South', pay: 6500, intro: 'The cash vans take the M1. So will you.', steps: [
      { do: 'ride', vc: 'cashvan', text: 'Stop a cash van and take it', van: true }, lose(), bring('cashvan', [-26.2445, 28.0385], 'Get the van to Turffontein')] }
  ],
  durban: [
    { id: 'db1', name: 'Quarter mutton', pay: 850, intro: 'Four bunnies, four doors, and the curry must still be hot.', steps: [
      hold([-29.8570, 31.0120], 'Collect the order at Warwick', 1.5), go([-29.8585, 31.0265], 'City Hall', { limit: 170 }), go([-29.8270, 31.0170], 'Florida Road', { limit: 260 }), go([-29.8500, 31.0370], 'The Golden Mile', { limit: 280 })] },
    { id: 'db2', name: 'Point of no return', pay: 1700, intro: 'The Glass Tide are sitting on my container at the Point. Stand them up.', steps: [
      go([-29.8710, 31.0480], 'Go to the Point', { r: 50 }), fight([-29.8710, 31.0480], 4, 'Glass Tide', 'Clear the quay'), hold([-29.8710, 31.0480], 'Open the container', 3), go([-29.8675, 31.0461], 'Leave the key at uShaka', { r: 24 })] },
    { id: 'db3', name: 'Harbour bakkie', pay: 2300, intro: 'There is a bakkie at Maydon Wharf. Do not look under the sail.', steps: [
      ride('bakkie', 'Take the bakkie at Maydon Wharf', [-29.8765, 31.0045]), { do: 'heat', stars: 2, text: 'They reported it stolen' }, lose(), bring('bakkie', [-29.8071, 31.0381], 'Park it at the Umgeni mouth')] },
    { id: 'db4', name: 'Sugar run', pay: 6200, intro: 'One last van. Then we both sleep until Monday.', steps: [
      { do: 'ride', vc: 'cashvan', text: 'Stop a cash van and take it', van: true }, lose(), bring('cashvan', [-29.7440, 31.0760], 'Get the van to Umhlanga')] }
  ]
};
const N = (a, b) => ({ near: [a, b] });
/* small jobs from people you meet. `where`: city, trail or road. {name} is the person. */
export const SIDE = [
  { id: 'dog', where: 'city', name: 'Find Vetkoek', pay: 180, who: ['Sipho', 'Tannie Bets', 'Lwazi'], intro: 'My dog ran after a guinea fowl again. Brown, one ear, answers to nothing.', steps: [hold(N(140, 320), 'Look for the dog', 1.6), go('giver', 'Bring Vetkoek home')] },
  { id: 'trolley', where: 'city', name: 'My trolley, my office', pay: 220, who: ['Razor', 'Lucky', 'Oom Dawie'], intro: 'They took my trolley. Everything I own has wheels, chief. Had wheels.', steps: [go(N(160, 340), 'Find the trolley', { r: 30 }), fight(N(160, 340), 2, 'Corner boys', 'Get it back'), hold(N(160, 340), 'Take the trolley', 1.2), go('giver', 'Return the trolley')] },
  { id: 'lift', where: 'city', name: 'Lift, my bru', pay: 260, who: ['Jaco', 'Ayanda', 'Zaid'], intro: 'I am very late and very broke. You have a car. Let us become friends.', steps: [{ do: 'ride', vc: null, text: 'Get in a car' }, go(N(600, 1200), 'Drive to the address', { by: 'car', stop: 1, r: 16, limit: 190 })] },
  { id: 'debt', where: 'city', name: 'Interest', pay: 380, who: ['Mr Pillay', 'Ma Dlamini', 'Kurt'], intro: 'Someone owes me. I am old and polite. You are neither.', steps: [go(N(260, 520), 'Find the debtor', { r: 34 }), fight(N(260, 520), 2, 'Debtors', 'Collect'), go('giver', 'Bring the money back')] },
  { id: 'conspiracy', where: 'city', name: 'The antennas', pay: 300, who: ['Professor', 'Static', 'Mister Wire'], intro: 'Four boxes. They hum at night. Switch them off and I will finally sleep. You hear it too, right?', steps: [hold(N(120, 260), 'Switch off box one', 1.4), hold(N(260, 420), 'Switch off box two', 1.4), hold(N(300, 520), 'Switch off box three', 1.4), go('giver', 'Tell them it is quiet now')] },
  { id: 'race', where: 'city', name: 'Robot to robot', pay: 450, who: ['Tebogo', 'Shaun', 'Nandi'], intro: 'Next four robots. I say you cannot do it in time. I say it loudly.', steps: [{ do: 'ride', vc: null, text: 'Get in a car' }, go(N(260, 420), 'First robot', { by: 'car', limit: 45 }), go(N(520, 760), 'Second robot', { by: 'car', limit: 50 }), go(N(760, 1050), 'Last robot', { by: 'car', limit: 55 })] },
  { id: 'kota', where: 'city', name: 'Hungry work', pay: 120, who: ['Bongani', 'Fatima', 'Pieter'], intro: 'Two days on this corner and nobody brought me anything. I will pay you back double.', steps: [{ do: 'buy', text: 'Buy any food at a spaza' }, go('giver', 'Bring it back')] },
  { id: 'tip', where: 'city', name: 'Friday money', pay: 900, who: ['Whisper', 'Mags', 'Two-Tone'], intro: 'White van, yellow stripe. Same road every day. I did not say anything and you did not hear it from me.', steps: [{ do: 'loot', text: 'Rob a cash van' }, lose(), go('giver', 'Pay for the tip')] },
  { id: 'water', where: 'trail', name: 'One more litre', pay: 150, who: ['Lindiwe', 'Hannes', 'Yusuf'], intro: 'I packed snacks for a week and water for an hour. My bottle is somewhere up the path.', steps: [hold(N(90, 220), 'Find the bottle', 1.2), go('giver', 'Take it back')] },
  { id: 'friend', where: 'trail', name: 'He said ten minutes', pay: 240, who: ['Marike', 'Thabo', 'Aunty Rose'], intro: 'My friend went ahead to look at a dassie. That was an hour ago.', steps: [go(N(160, 340), 'Look further along', { by: 'foot', r: 10 }), go('giver', 'Tell them he is fine')] },
  { id: 'litter', where: 'trail', name: 'Pack it out', pay: 200, who: ['Ranger Naidoo', 'Ranger Botha'], intro: 'Three bags of rubbish on my mountain. I counted. Baboons cannot read the signs, but people can.', steps: [hold(N(60, 140), 'Pick up bag one', 1), hold(N(120, 220), 'Pick up bag two', 1), hold(N(180, 300), 'Pick up bag three', 1), go('giver', 'Report back')] },
  { id: 'fuel', where: 'road', name: 'Out of petrol', pay: 320, who: ['Oom Koos', 'Precious', 'Dirk'], intro: 'Next town is far, the needle is lying, and that windmill has been looking at me.', steps: [go(N(500, 900), 'Fetch a can from the farm gate', { r: 20 }), go('giver', 'Bring the can back')] },
  { id: 'sheep', where: 'road', name: 'Four sheep short', pay: 350, who: ['Tannie Sarie', 'Mosa', 'Jan Bloed'], intro: 'I count them every night. Tonight I counted wrong or the jackal counted first.', steps: [hold(N(120, 260), 'Look behind the koppie', 1.5), hold(N(240, 420), 'Check the fence', 1.5), go('giver', 'Go back to the farmer')] }
];
/* real small towns worth stopping in, with one true thing about each. Shown when you arrive; coordinates come from the locality data. */
export const TOWNS = {
  'Matjiesfontein': 'A Victorian railway village in the Karoo, built around one hotel.', 'Sutherland': 'One of the coldest towns in the country, under some of its darkest skies.', 'Prince Albert': 'Water still runs down the street furrows below the Swartberg.',
  'Pofadder': 'Every South African uses this name for the middle of nowhere.', 'Hotazel': 'Said out loud, the name is the weather report.', 'Clarens': 'Sandstone cliffs at the edge of the Maluti mountains.', 'Dullstroom': 'Trout, mist and the highest railway station in the country nearby.',
  'Hogsback': 'Forest, waterfalls and three ridges that look like hogs.', 'Barrydale': 'Halfway along Route 62, where the Karoo meets the Klein Karoo.', 'Van Reenen': 'The top of the pass, where the N3 drops off the escarpment.', 'Colesberg': 'Halfway from Johannesburg to Cape Town, under a round koppie.',
  'Philippolis': 'The oldest town in the Free State.', 'Darling': 'Wildflowers in spring, and a theatre in the old station.', 'Fraserburg': 'Fossil footprints older than the dinosaurs.', 'Williston': 'Corbelled stone houses with no timber, because there were no trees.', 'Graskop': 'The edge of the escarpment, with the Lowveld a kilometre below.',
  'Loxton': 'A church, pepper trees and a great deal of sky.', 'Merweville': 'A Karoo village at the end of its own road.', 'Warden': 'Grain silos on the N3, seen half an hour before you reach them.', 'Villiers': 'Where the N3 crosses the Vaal.', 'Carnarvon': 'Radio telescopes listen from the plains nearby.', 'Kakamas': 'Green vineyards along the Orange River, desert on both sides.'
};

/* one frame of one step. c: { x, z, driving, vc, speed, stars, holding, foes, event }. s: running state { t, h }. Returns 'done', 'fail' or a word for the hud. */
export function tick(step, s, c, dt) {
  s.t = (s.t || 0) + dt; if (step.limit && s.t > step.limit) return 'fail';
  const p = s.at, d = p ? Math.hypot(p.x - c.x, p.z - c.z) : Infinity, r = step.r || 14;
  switch (step.do) {
    case 'go': if (d > r) return 'far'; if (step.by === 'car' && !c.driving) return 'car'; if (step.by === 'foot' && c.driving) return 'foot'; return step.stop && Math.abs(c.speed) > 1.2 ? 'stop' : 'done';
    case 'hold': if (d > r) { s.h = 0; return 'far'; } if (c.driving) return 'foot'; if (!c.holding) { s.h = 0; return 'ready'; } s.h = (s.h || 0) + dt; return s.h >= step.secs ? 'done' : 'holding';
    case 'fight': return s.spawned && c.foes === 0 ? 'done' : d > r ? 'far' : 'fight';
    case 'ride': return c.driving && (!step.vc || c.vc === step.vc) ? 'done' : 'car';
    case 'bring': if (step.vc && !(c.driving && c.vc === step.vc)) return 'car'; if (d > r) return 'far'; return Math.abs(c.speed) > 1.2 ? 'stop' : 'done';
    case 'lose': return c.stars === 0 ? 'done' : 'hot';
    case 'heat': return 'done';
    case 'rob': return c.event === 'rob:' + step.kind ? 'done' : 'far';
    case 'buy': return c.event === 'buy' ? 'done' : 'far';
    case 'loot': return c.event === 'loot' ? 'done' : 'far';
  }
  return 'fail';
}
export const WORD = { car: 'Get in the vehicle', foot: 'On foot', stop: 'Stop here', ready: 'Hold E', holding: 'Hold E', hot: 'Get out of sight' };
/* the next story mission of a city, or null when all are done */
export const nextStory = (region, done) => (STORY[region] || []).find(q => !done[q.id]) || null;
export const progress = (region, done) => { const l = STORY[region] || []; return { done: l.filter(q => done[q.id]).length, of: l.length }; };
/* the job a seeded person offers: same person, same job, until it is done */
export function sideFor(where, seed) { const l = SIDE.filter(q => q.where === where); return l[Math.abs(Math.floor(seed * 7919)) % l.length]; }

/* ---- shops ---- */
export const GOODS = {
  capetown: [['Gatsby, full', 65, 60], ['Koesister', 8, 10]], johannesburg: [['Kota', 38, 45], ['Magwinya', 6, 10]], durban: [['Bunny chow', 55, 55], ['Samoosa', 9, 12]],
  all: [['Loaf of bread', 18, 20], ['Cold drink', 14, 10], ['Biltong', 45, 30], ['First aid kit', 120, 200]]
};
export const goods = region => [...(GOODS[region] || []), ...GOODS.all];
export const SPAZAS = ['Mama Zodwa\u2019s', 'Thandi\u2019s Tuck Shop', 'Masakhane Spaza', 'Kwa Bra Joe', 'Siyabonga Cash Store', 'Ubuntu Corner', 'Two Brothers Spaza', 'Gogo\u2019s Kitchen', 'Khanya Tuck Shop', 'Ayoba Corner', 'Lekker Local', 'Oom Piet se Winkel', 'Blessings Trading', 'Naidoo\u2019s Corner', 'Sizwe Superette', 'Goeie Hoop Winkel'];
/* what is in the till, and whether the keeper fights: from the shop's own seed and the hour */
export const till = (seed, hour) => Math.round((140 + seed * 420) * (hour > 16 && hour < 22 ? 1.5 : 1) / 10) * 10;
export const RESTOCK = 600;   // seconds until a robbed shop opens again
export const VAN_CASH = 2800;
