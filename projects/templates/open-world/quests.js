// Missions as data. A quest is a list of steps; `tick` is the one rule that says when a step is finished, and it is pure (tested in tools/quests-test.mjs).
// Places marked [lat, lon] are real coordinates. `{ near: [min, max] }` is a street corner that far from where the quest began. People, crews and stories are fiction.
//
// step.do   go      be within r of `at` (`by`: 'foot' or 'car' if it matters; `stop`: standing still)
//           hold    be on foot within r of `at` and hold E for `secs`
//           fight   the crew at `at` is down
//           ride    be driving the class `vc` (life.js parks one at `at` when `park` is set)
//           bring   be within r of `at`, stopped, still in the class `vc`
//           lose    no wanted stars left
//           in      something inside a building near `at`: `what` is the event (enter, take, safe, knock, talk, floor, flat, out), `kind` the sort of building. `quiet`: nobody may see you
//           on      something happened: a photo, paint on a wall, a respray, a sale, a won bout, a game (`event`), `n` times
//           mode    be in a boat, in the water, on a bike or in the air
// step.limit seconds for this step. quest.pay in rand.
/* a double cab is a bakkie, whatever it says on the papers */
const KIN = { citi: 'hatch', dcab: 'bakkie', courier: 'van' }, same = (a, b) => a === b || KIN[a] === b;
export const HUBS = {
  capetown: { name: 'Cape Town', line: 'The mountain, the harbour, the wind', lat: -33.9226, lon: 18.4203, boss: 'Shireen', role: 'Runs a taxi rank off the Grand Parade' },
  johannesburg: { name: 'Johannesburg', line: 'Gold under the streets, storms over them', lat: -26.2018, lon: 28.0316, boss: 'Bra Vusi', role: 'Knows every panel beater south of the ridge' },
  durban: { name: 'Durban', line: 'Warm sea, long nights, sugar cane', lat: -29.8585, lon: 31.0265, boss: 'Priya', role: 'Clears containers nobody asks about' }
};
const go = (at, text, o = {}) => ({ do: 'go', at, text, r: 14, ...o }), hold = (at, text, secs = 2, o = {}) => ({ do: 'hold', at, text, secs, r: 4.5, ...o }), fight = (at, n, crew, text) => ({ do: 'fight', at, n, crew, text, r: 60 });
const ride = (vc, text, at = null) => ({ do: 'ride', vc, text, at, park: !!at }), bring = (vc, at, text, o = {}) => ({ do: 'bring', vc, at, text, r: 16, ...o }), lose = (text = 'Lose the police') => ({ do: 'lose', text });

const inside = (what, kind, at, text, o = {}) => ({ do: 'in', what, kind, at, text, r: 18, ...o }), on = (event, text, o = {}) => ({ do: 'on', event, text, r: 60, ...o }), mode = (m, text) => ({ do: 'mode', mode: m, text }), drive = (at, text, o = {}) => go(at, text, { by: 'car', stop: 1, r: 16, ...o });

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
/* small jobs from people you meet. `where`: city, trail or road. `sea`: only near a coast. `night`: only while the city sleeps, from half past ten to four. */
export const SIDE = [
  { id: 'dog', where: 'city', name: 'Find Vetkoek', pay: 180, who: ['Sipho', 'Tannie Bets', 'Lwazi'], intro: 'My dog ran after a guinea fowl again. Brown, one ear, answers to nothing.', steps: [hold(N(140, 320), 'Look for the dog', 1.6), go('giver', 'Bring Vetkoek home')] },
  { id: 'trolley', where: 'city', name: 'My trolley, my office', pay: 220, who: ['Razor', 'Lucky', 'Oom Dawie'], intro: 'They took my trolley. Everything I own has wheels, chief. Had wheels.', steps: [go(N(160, 340), 'Find the trolley', { r: 30 }), fight(N(160, 340), 2, 'Corner boys', 'Get it back'), hold(N(160, 340), 'Take the trolley', 1.2), go('giver', 'Return the trolley')] },
  { id: 'lift', where: 'city', name: 'Lift, my bru', pay: 260, who: ['Jaco', 'Ayanda', 'Zaid'], intro: 'I am very late and very broke. You have a car. Let us become friends.', steps: [{ do: 'ride', vc: null, text: 'Get in a car' }, go(N(600, 1200), 'Drive to the address', { by: 'car', stop: 1, r: 16, limit: 190 })] },
  { id: 'debt', where: 'city', name: 'Interest', pay: 380, who: ['Mr Pillay', 'Ma Dlamini', 'Kurt'], intro: 'Someone owes me. I am old and polite. You are neither.', steps: [go(N(260, 520), 'Find the debtor', { r: 34 }), fight(N(260, 520), 2, 'Debtors', 'Collect'), go('giver', 'Bring the money back')] },
  { id: 'conspiracy', where: 'city', name: 'The antennas', pay: 300, who: ['Professor', 'Static', 'Mister Wire'], intro: 'Four boxes. They hum at night. Switch them off and I will finally sleep. You hear it too, right?', steps: [hold(N(120, 260), 'Switch off box one', 1.4), hold(N(260, 420), 'Switch off box two', 1.4), hold(N(300, 520), 'Switch off box three', 1.4), go('giver', 'Tell them it is quiet now')] },
  { id: 'race', where: 'city', name: 'Robot to robot', pay: 450, who: ['Tebogo', 'Shaun', 'Nandi'], intro: 'Next four robots. I say you cannot do it in time. I say it loudly.', steps: [{ do: 'ride', vc: null, text: 'Get in a car' }, go(N(260, 420), 'First robot', { by: 'car', limit: 45 }), go(N(520, 760), 'Second robot', { by: 'car', limit: 50 }), go(N(760, 1050), 'Last robot', { by: 'car', limit: 55 })] },
  { id: 'kota', where: 'city', name: 'Hungry work', pay: 120, who: ['Bongani', 'Fatima', 'Pieter'], intro: 'Two days on this corner and nobody brought me anything. I will pay you back double.', steps: [{ do: 'buy', text: 'Buy any food at a spaza' }, go('giver', 'Bring it back')] },
  { id: 'tip', where: 'city', name: 'Friday money', pay: 900, who: ['Whisper', 'Mags', 'Two-Tone'], intro: 'White van, yellow stripe. Same road every day. I did not say anything and you did not hear it from me.', steps: [{ do: 'loot', text: 'Rob a cash van' }, lose(), go('giver', 'Pay for the tip')] },
  // ---- indoors
  { id: 'locked', where: 'city', name: 'My own front door', pay: 340, who: ['Mr Abrahams', 'Nomsa', 'Gavin'], intro: 'I am locked out. The key is inside, the stove is on, and my mother-in-law lands at four. You look like somebody who understands doors.', steps: [inside('enter', 'house', N(90, 320), 'Get into the house', { empty: 1 }), inside('take', 'house', N(90, 320), 'Look in the drawers for the key', { n: 2 }), go('giver', 'Bring the key back', { limit: 200 })] },
  { id: 'numbers', where: 'city', name: 'Oupa’s numbers', pay: 700, who: ['Riana', 'Kabelo', 'Mrs Moodley'], intro: 'He never told anybody the combination. He just winked. The house is standing empty until the lawyers finish shouting.', steps: [inside('enter', 'house', N(120, 460), 'Get into the empty house', { empty: 1, safe: 1 }), inside('safe', 'house', N(120, 460), 'Find the safe and open it', { safe: 1 }), go('giver', 'Bring what was in it')] },
  { id: 'tiptoe', where: 'city', night: 1, name: 'Socks only', pay: 620, who: ['Whisper', 'Dudu', 'Leon'], intro: 'My cousin borrowed a thing in 2019. He sleeps lightly and he holds a grudge. Three drawers. Do not wake him.', steps: [inside('enter', 'house', N(120, 420), 'Get in without a fuss', { home: 1 }), inside('take', 'house', N(120, 420), 'Go through three places, quietly', { n: 3, quiet: 1 }), inside('out', 'house', N(120, 420), 'Leave the way you came', { quiet: 1 }), go('giver', 'Hand it over')] },
  { id: 'parcels', where: 'city', name: 'Signature required', pay: 420, who: ['Themba', 'Chantel', 'Ishaan'], intro: 'Four parcels, one bakkie with no bakkie in it, and a manager who counts in minutes. Knock. That is the whole job. Knock.', steps: [inside('knock', 'house', N(90, 220), 'First door', { limit: 110 }), inside('knock', 'house', N(230, 360), 'Second door', { limit: 120 }), inside('knock', 'house', N(300, 480), 'Third door', { limit: 130 }), inside('knock', 'house', N(420, 640), 'Last door', { limit: 160 })] },
  { id: 'upstairs', where: 'city', name: 'The lift is moody', pay: 360, who: ['Aunty Fatiema', 'Cebo', 'Hilda'], intro: 'Soup for my sister. She is up in the flats and she does not come down for anybody, not even the king.', steps: [inside('enter', 'flats', N(140, 700), 'Find the block of flats'), inside('floor', 'flats', N(140, 700), 'Take the lift up'), inside('flatknock', 'flats', N(140, 700), 'Knock at a flat'), go('giver', 'Tell them she ate')] },
  { id: 'memo', where: 'city', name: 'Severance', pay: 800, who: ['Desmond', 'Palesa', 'Craig'], intro: 'Eleven years. They gave me a mug. My file is still in that office, and tonight the file wants to go home with me.', steps: [inside('enter', 'office', N(120, 900), 'Get into the offices'), inside('take', 'office', N(120, 900), 'Search the desks and cabinets', { n: 3 }), inside('out', 'office', N(120, 900), 'Walk out like you work there'), lose('Make sure nobody followed'), go('giver', 'Hand over the file')] },
  { id: 'unit', where: 'city', name: 'What is in the unit', pay: 950, who: ['Mr Fourie', 'Zinhle', 'Bash'], intro: 'I rent a unit. Somebody else also rents my unit, apparently, and they changed the lock. Go in, see, take my stock, come out.', steps: [inside('enter', 'shed', N(120, 900), 'Get into the warehouse'), inside('take', 'shed', N(120, 900), 'Find the stock', { n: 2 }), go('giver', 'Bring it back')] },
  { id: 'souprun', where: 'city', name: 'Soup run', pay: 260, who: ['Pastor Mpho', 'Sister Agnes', 'Imraan'], intro: 'Nobody on this street has seen the old people since Monday. Take something to eat, knock, and be a bit nosy.', steps: [{ do: 'buy', text: 'Buy any food at a spaza' }, inside('knock', 'house', N(80, 260), 'Knock at the first house'), inside('knock', 'house', N(200, 420), 'Knock at the second'), go('giver', 'Say how they are')] },
  // ---- paint, paper and pictures
  { id: 'wall', where: 'city', name: 'That wall is too clean', pay: 420, who: ['Sprocket', 'Nolu', 'Dizzy'], intro: 'Grey. Grey as a tax form. I have a permission slip I wrote myself. Put some colour on it and then be somewhere else.', steps: [on('paint', 'Take out your spray can and paint a wall', { at: N(80, 260), r: 70 }), on('photo', 'Photograph it with your phone'), lose('Be somewhere else')] },
  { id: 'postcard', where: 'city', name: 'Wish you were here', pay: 280, who: ['Annelise', 'Ruan', 'Thuli'], intro: 'My gran in Kimberley wants to see where I live, and my camera fell in the sea. Three photos. No fingers in them.', steps: [on('photo', 'Photograph the first street', { at: N(120, 300) }), on('photo', 'And one here', { at: N(320, 560) }), on('photo', 'The last one', { at: N(500, 800) }), go('giver', 'Show them')] },
  { id: 'video', where: 'city', name: 'It has to match the jacket', pay: 900, who: ['Mandla', 'DJ Sparrow', 'Roxy'], intro: 'We shoot in one hour. The jacket is loud and the car is boring. Fix the car. I will never ask what it cost.', steps: [{ do: 'ride', vc: null, text: 'Get in a car' }, on('spray', 'Give it a new look at a mechanic', { find: 'garage', r: 9999 }), drive(N(400, 900), 'Bring it to the shoot', { limit: 260 })] },
  // ---- wheels, water, fists
  { id: 'choirbus', where: 'city', name: 'Twelve altos', pay: 640, who: ['Mam’ Joyce', 'Brother Elias', 'Lerato'], intro: 'Our driver has a stomach. We sing at five and we are twelve and we do not fit in an Uber. Can you drive a minibus? Say yes.', steps: [ride('taxi', 'Get into a minibus'), bring('taxi', N(300, 600), 'Pick up the altos'), bring('taxi', N(600, 1000), 'Pick up the basses', { limit: 170 }), bring('taxi', N(900, 1400), 'Get them to the hall', { limit: 220 })] },
  { id: 'wait', where: 'city', name: 'Keep it running', pay: 1100, who: ['Two-Tone', 'Mags', 'Silas'], intro: 'You drive. I do not drive. That is the plan, there is no other part of the plan that concerns you.', steps: [{ do: 'ride', vc: null, text: 'Get in a car' }, drive(N(400, 800), 'Wait at the corner'), { do: 'heat', stars: 2, text: 'He comes out running. Go!' }, lose('Lose them'), drive(N(1100, 1800), 'Drop him where nobody knows him')] },
  { id: 'paperboy', where: 'city', name: 'Yesterday’s news', pay: 330, who: ['Mr Solly', 'Eunice', 'Bertus'], intro: 'I print it, they read it. In between there is a bicycle, and the bicycle has been stolen. Your legs look fine.', steps: [go(N(120, 220), 'First bundle', { by: 'foot', limit: 70 }), go(N(240, 380), 'Second bundle', { by: 'foot', limit: 85 }), go(N(400, 560), 'Third bundle', { by: 'foot', limit: 100 }), go('giver', 'Come and get paid', { limit: 170 })] },
  { id: 'ringman', where: 'city', name: 'Somebody has to', pay: 750, who: ['Coach Mzi', 'Iron Mike Adams', 'Bernice'], intro: 'My fighter has a toothache. The hall is full. You have two hands. Do you see where I am going?', steps: [on('bout', 'Win a bout at a fight gym', { find: 'gym', r: 9999 }), go('giver', 'Collect your half')] },
  { id: 'hustle', where: 'city', name: 'He never misses', pay: 380, who: ['Skinny', 'Ntombi', 'Riaz'], intro: 'My brother says nobody around here can play. I have put money on you. I have put his money on you.', steps: [on('game', 'Win at a street court, a pitch or a dance circle'), go('giver', 'Go and laugh at him')] },
  { id: 'fence', where: 'city', name: 'Spring cleaning', pay: 520, who: ['Ouma Dolly', 'Jacques', 'Pinky'], intro: 'I buy anything. I mean that as a warning. Fill your bag somewhere, sell it, and I pay a bonus because I like enterprise.', steps: [on('in:take', 'Pick up something worth selling, indoors', { n: 3 }), on('sold', 'Sell something: phone, Stoep Market, or a scrapyard'), go('giver', 'Collect the bonus')] },
  { id: 'anchor', where: 'city', sea: 1, name: 'It was a good anchor', pay: 780, who: ['Skipper Ross', 'Cap’n Noor', 'Delia'], intro: 'I tied the anchor to the rope. I did not tie the rope to the boat. You may borrow the sea to look for it.', steps: [mode('boat', 'Take any boat out'), mode('swim', 'Go over the side'), mode('boat', 'Climb back in'), go('giver', 'Tell them it is deep')] },
  { id: 'snoek', where: 'city', sea: 1, name: 'Snoek for Friday', pay: 560, who: ['Boeta Achmat', 'Suzie', 'Oom Piet'], intro: 'The snoek are running and my knees are not. Take a boat. If something bites, it is supper. If nothing bites, it is a holiday.', steps: [mode('boat', 'Get into a boat'), { do: 'stay', mode: 'boat', secs: 70, text: 'Stay out for a while' }, go('giver', 'Back to shore with the story')] },
  { id: 'watcher', where: 'city', name: 'Who parks there', pay: 460, who: ['Mrs Pretorius', 'Neighbour Sam', 'Zodwa'], intro: 'A white car, every night, different number plate. I have a notebook. I need a younger notebook.', steps: [go(N(160, 360), 'Go and look', { r: 26, by: 'foot' }), on('photo', 'Get a photo without being obvious', { at: N(160, 360), r: 40 }), fight(N(160, 360), 2, 'Watchers', 'They did not like that'), go('giver', 'Bring the photo')] },
  { id: 'panel', where: 'city', name: 'Swop you', pay: 850, who: ['Rowan', 'Jabu', 'Tasneem'], intro: 'Hatchback. Any hatchback. Do not tell me where it is from and I will not tell you where it is going.', steps: [ride('hatch', 'Find a hatchback and take it'), lose('Make sure it is clean'), on('spray', 'Change how it looks at a mechanic', { find: 'garage', r: 9999 }), go('giver', 'Deliver it', { by: 'car', stop: 1, r: 22 })] },
  { id: 'soundman', where: 'city', name: 'Bass problem', pay: 400, who: ['Lefty', 'Gugu', 'Marlon'], intro: 'The party has started and the speaker is at my ex’s place. Long story. Short street. Please hurry, they are listening to a phone in a cup.', steps: [hold(N(160, 340), 'Get the speaker off the stoep', 2.2), fight(N(160, 340), 1, 'The ex', 'Have the conversation'), go('giver', 'Bring the bass', { limit: 150 })] },
  { id: 'water', where: 'trail', name: 'One more litre', pay: 150, who: ['Lindiwe', 'Hannes', 'Yusuf'], intro: 'I packed snacks for a week and water for an hour. My bottle is somewhere up the path.', steps: [hold(N(90, 220), 'Find the bottle', 1.2), go('giver', 'Take it back')] },
  { id: 'friend', where: 'trail', name: 'He said ten minutes', pay: 240, who: ['Marike', 'Thabo', 'Aunty Rose'], intro: 'My friend went ahead to look at a dassie. That was an hour ago.', steps: [go(N(160, 340), 'Look further along', { by: 'foot', r: 10 }), go('giver', 'Tell them he is fine')] },
  { id: 'litter', where: 'trail', name: 'Pack it out', pay: 200, who: ['Ranger Naidoo', 'Ranger Botha'], intro: 'Three bags of rubbish on my mountain. I counted. Baboons cannot read the signs, but people can.', steps: [hold(N(60, 140), 'Pick up bag one', 1), hold(N(120, 220), 'Pick up bag two', 1), hold(N(180, 300), 'Pick up bag three', 1), go('giver', 'Report back')] },
  { id: 'sunrise', where: 'trail', name: 'Proof of summit', pay: 260, who: ['Kgosi', 'Elna', 'Tariq'], intro: 'I told everyone at work I hike. Take one photo from up there. I will crop you out with love.', steps: [on('photo', 'Take a photo from further up', { at: N(220, 420), r: 60 }), go('giver', 'Send it to them')] },
  { id: 'beacon', where: 'trail', name: 'Three cairns', pay: 280, who: ['Ranger Naidoo', 'Old Wessel'], intro: 'The wind knocks them over, I build them up. Forty years. Today my back says it is your turn.', steps: [hold(N(80, 180), 'Build the first cairn', 3), hold(N(180, 300), 'Build the second', 3), hold(N(280, 420), 'Build the third', 3), go('giver', 'Come and have coffee')] },
  { id: 'fuel', where: 'road', name: 'Out of petrol', pay: 320, who: ['Oom Koos', 'Precious', 'Dirk'], intro: 'Next town is far, the needle is lying, and that windmill has been looking at me.', steps: [go(N(500, 900), 'Fetch a can from the farm gate', { r: 20 }), go('giver', 'Bring the can back')] },
  { id: 'windpump', where: 'road', name: 'It squeaks in B flat', pay: 300, who: ['Oom Hennie', 'Lena', 'Sello'], intro: 'The windpump has been screaming since Tuesday. My wife has started singing along. Climb up there with some grease before I lose them both.', steps: [hold(N(140, 300), 'Grease the windpump', 4), go('giver', 'Listen to the quiet')] },
  { id: 'farmhouse', where: 'road', name: 'Nobody has been in there', pay: 520, who: ['Katrien', 'Moses', 'Oom Faan'], intro: 'That house has been empty since the drought. My grandmother left a brooch in it, and a ghost, but the ghost is friendly.', steps: [inside('enter', 'house', N(60, 900), 'Get into the old house'), inside('take', 'house', N(60, 900), 'Look for the brooch', { n: 3 }), go('giver', 'Bring what you found')] },
  { id: 'rustlers', where: 'road', name: 'Headlights on the ridge', pay: 640, who: ['Tannie Bettie', 'Sizwe', 'Hansie'], intro: 'Two men, one bakkie, my sheep. The police are ninety kilometres away and so is the shop.', steps: [go(N(260, 500), 'Go and see', { r: 40 }), fight(N(260, 500), 3, 'Rustlers', 'Send them home'), go('giver', 'Tell the farmer')] },
  { id: 'racing', where: 'road', name: 'Dust and pride', pay: 480, who: ['Frikkie', 'Boitumelo', 'Kyle'], intro: 'Gravel is a language and you do not speak it. Prove me wrong before the milk turns.', steps: [{ do: 'ride', vc: null, text: 'Get in a car' }, go(N(500, 800), 'To the first gate', { by: 'car', limit: 60 }), go(N(1000, 1500), 'To the far koppie', { by: 'car', limit: 80 }), go('giver', 'And back', { by: 'car', limit: 95 })] },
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

/* the seconds a step really gets: what it says, or longer where the streets make it further. `m` is the way there in metres; a brisk drive through town or a run on foot, and a little to spare. */
export const fair = (step, m) => !step.limit ? 0 : Math.max(step.limit, Math.ceil((m || 0) / (step.by === 'car' || step.do === 'bring' ? 13 : 5) + 12));
/* the jobs for one sort of place, starting at this person's own, so that one that cannot be done here can hand over to the next */
export function sidesFrom(q) { const l = SIDE.filter(o => o.where === q.where && !o.sea), i = Math.max(0, l.indexOf(q)); return [q, ...l.slice(i + 1), ...l.slice(0, i)].filter((o, k, a) => a.indexOf(o) === k); }

/* one frame of one step. c: { x, z, driving, vc, speed, stars, holding, foes, event }. s: running state { t, h }. Returns 'done', 'fail' or a word for the hud. */
export function tick(step, s, c, dt) {
  s.t = (s.t || 0) + dt; if (step.limit && s.t > (s.limit || step.limit)) return 'fail';
  const p = s.at, d = p ? Math.hypot(p.x - c.x, p.z - c.z) : Infinity, r = step.r || 14;
  switch (step.do) {
    case 'go': if (d > r) return 'far'; if (step.by === 'car' && !c.driving) return 'car'; if (step.by === 'foot' && c.driving) return 'foot'; return step.stop && Math.abs(c.speed) > 1.2 ? 'stop' : 'done';
    case 'hold': if (d > r) { s.h = 0; return 'far'; } if (c.driving) return 'foot'; if (!c.holding) { s.h = 0; return 'ready'; } s.h = (s.h || 0) + dt; return s.h >= step.secs ? 'done' : 'holding';
    case 'fight': return s.spawned && c.foes === 0 ? 'done' : d > r ? 'far' : 'fight';
    case 'ride': return c.driving && (!step.vc || same(c.vc, step.vc)) ? 'done' : 'car';
    case 'bring': if (step.vc && !(c.driving && same(c.vc, step.vc))) return 'car'; if (d > r) return 'far'; return Math.abs(c.speed) > 1.2 ? 'stop' : 'done';
    case 'lose': return c.stars === 0 ? 'done' : 'hot';
    case 'heat': return 'done';
    case 'rob': return c.event === 'rob:' + step.kind ? 'done' : 'far';
    case 'buy': return c.event === 'buy' ? 'done' : 'far';
    case 'in': {
      if (step.quiet && c.event === 'in:seen') { s.why = 'They saw you'; return 'fail'; } if (!p?.id) return 'far'; const here = c.here === p.id;
      if (here && step.what === 'enter' && c.inside) return 'done'; if (step.what === 'out' && !c.inside && s.was) return 'done'; if (here && c.inside) s.was = true;
      if (here && c.event === 'in:' + step.what || here && step.what === 'take' && c.event === 'in:safe') return (s.n = (s.n || 0) + 1) >= (step.n || 1) ? 'done' : 'inside'; return here && c.inside ? 'inside' : d > r ? 'far' : 'door';
    }
    case 'on': return p && d > r ? 'far' : c.event === step.event && (s.n = (s.n || 0) + 1) >= (step.n || 1) ? 'done' : 'todo';
    case 'mode': return c.mode === step.mode ? 'done' : 'todo';
    case 'stay': if (c.mode === step.mode) s.h = (s.h || 0) + dt; return (s.h || 0) >= step.secs ? 'done' : 'todo';
    case 'meet': return s.met ? 'done' : d > r ? 'far' : 'todo';
    case 'chase': return s.met ? 'done' : s.lost ? 'fail' : 'far';
    case 'loot': return c.event === 'loot' ? 'done' : 'far';
  }
  return 'fail';
}
export const WORD = { car: 'Get in the vehicle', foot: 'On foot', stop: 'Stop here', ready: 'Hold E', holding: 'Hold E', hot: 'Get out of sight', door: 'At the door', cargo: 'It is in the other car' };
/* the next story mission of a city, or null when all are done */
export const nextStory = (region, done) => (STORY[region] || []).find(q => !done[q.id]) || null;
export const progress = (region, done) => { const l = STORY[region] || []; return { done: l.filter(q => done[q.id]).length, of: l.length }; };
/* the job a seeded person offers: same person, same job, until it is done */
export function sideFor(where, seed, coast = true) { const l = SIDE.filter(q => q.where === where && (coast || !q.sea)); return l[Math.abs(Math.floor(seed * 7919)) % l.length]; }

/* ---- shops ---- */
export const GOODS = {
  capetown: [['Gatsby, full', 65, 60], ['Koesister', 8, 10]], johannesburg: [['Kota', 38, 45], ['Magwinya', 6, 10]], durban: [['Bunny chow', 55, 55], ['Samoosa', 9, 12]],
  all: [['Loaf of bread', 18, 20], ['Cold drink', 14, 10], ['Biltong', 45, 30], ['First aid kit', 120, 200]]
};
export const goods = region => [...(GOODS[region] || []), ...GOODS.all];
export const SPAZAS = ['Mama Zodwa\u2019s', 'Thandi\u2019s Tuck Shop', 'Masakhane Spaza', 'Kwa Bra Joe', 'Siyabonga Cash Store', 'Ubuntu Corner', 'Two Brothers Spaza', 'Gogo\u2019s Kitchen', 'Khanya Tuck Shop', 'Ayoba Corner', 'Lekker Local', 'Oom Piet se Winkel', 'Blessings Trading', 'Naidoo\u2019s Corner', 'Sizwe Superette', 'Goeie Hoop Winkel', 'Malume\u2019s Place', 'Sis Nomsa Tuck Shop', 'Phakamani Store', 'Corner House Spaza', 'Kwa Thabo', 'Vukuzenzele Cash Store', 'Antie Rhoda\u2019s', 'Three Sisters Spaza', 'Bhuti\u2019s Corner', 'Sunrise Tuck Shop', 'Nkosi Trading', 'Die Hoekie', 'Lungile Superette', 'Mzansi Mini Market', 'Boeta Faizel\u2019s', 'Siyakhula Spaza', 'Ma Betty\u2019s', 'Good Neighbour Store', 'Pele Pele Tuck Shop', 'Kwa Mkhulu', 'Star Cash Store', 'Tannie Bets se Winkel', 'Ikhaya Spaza', 'Open Late Tuck Shop'];
/* what is in the till, and whether the keeper fights: from the shop's own seed and the hour */
export const till = (seed, hour) => Math.round((140 + seed * 420) * (hour > 16 && hour < 22 ? 1.5 : 1) / 10) * 10;
export const RESTOCK = 600;   // seconds until a robbed shop opens again
export const VAN_CASH = 2800;
