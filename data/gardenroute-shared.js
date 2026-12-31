// Shared by data/gardenroute.js (Knysna, Plett and everything between) and data/george.js.

// A venue's own Facebook post, read on FoodYas, which republishes venue pages. `checked` is the date of the post.
export const fb = (name, path, checked) => ({ label: `${name} on Facebook, via FoodYas`, url: `https://www.foodyas.com/ZA/${path}`, kind: 'listing', checked });
export const gn = (checked = '2026-12-26') => ({ label: 'GeorgeNow restaurant specials', url: 'https://www.georgenow.co.za/deals/', kind: 'listing', checked });
export const off = (label, url, checked = '2026-12-31') => ({ label, url, kind: 'official', checked });
export const herald = { label: 'Texas Grill posters in the George Herald', url: 'https://www.georgeherald.com/Galleries/Gallery/Local-News/texas-grill-weekly-specials-202603131038', kind: 'press', checked: '2026-03-13' };

export const D5 = ['mon', 'tue', 'wed', 'thu', 'fri'];
export const D6 = [...D5, 'sat'];

// ── The same chain deal at more than one branch ──────────────────
const MOZ = off('Mozambik – national specials', 'https://www.mozambik.co.za/specials/');
const OB = off('Ocean Basket – specials menu', 'https://za.oceanbasket.com/menu/specials/');

export const spurMonday = (id, venue, src, extra = {}) => ({ id, venue, title: 'Eazy Monday: burger or schnitzel with a soda, R99.90', desc: 'A Spur Burger or half chicken schnitzel with your choice of sauce, plus chips, onion rings and a 350ml soda.', kind: 'combo', tags: ['burger', 'grill', 'lunch', 'dinner', 'food-and-drink'], days: ['mon'], price: 99.9, serves: 1, includes: ['burger or schnitzel', 'chips', 'onion rings', '350ml soft drink'], conds: ['Sit-down or call and collect', 'While stocks last'], src, ...extra });
export const spurBreakfast = (id, venue, src) => ({ id, venue, title: 'Unreal Breakfast until 11:00: R64.90', desc: 'Spur’s Unreal Breakfast, every morning until 11:00. With a cappuccino it’s R89.90.', kind: 'food', tags: ['breakfast', 'coffee'], days: ['daily'], to: '11:00', price: 64.9, serves: 1, conds: ['R89.90 with a cappuccino', 'T&Cs apply'], src });

const ob = (id, venue, extra, s) => ({ id, venue, kind: 'food', days: ['daily'], serves: null, conds: ['Eat in, or delivery on the Ocean Basket app', 'T&Cs apply'], until: '2027-01-31', src: [OB, extra], ...s });
export const oceanBasket = (key, venue, extra) => [
  ob(`${key}-pan`, venue, extra, { title: 'Epic Crunch Pan: R129', desc: 'Crunchy calamari, hake and prawns in one pan with two sauces.', tags: ['seafood', 'lunch', 'dinner'], price: 129 }),
  ob(`${key}-reel`, venue, extra, { title: 'Reel Love Platter, Crunch Edition: R149', desc: 'Crunchy fish and prawns, grilled prawns and calamari, with chips and rice.', tags: ['seafood', 'lunch', 'dinner'], price: 149 }),
  ob(`${key}-sushi`, venue, extra, { title: 'Hot Honey Castle: 16 pieces of sushi, R125', desc: 'A 16-piece volcano roll with tempura crunch and hot honey.', tags: ['sushi', 'sharing', 'lunch', 'dinner'], price: 125 }),
  ob(`${key}-platter`, venue, extra, { title: 'Epic Crunch Platter: R299', desc: 'Crunchy calamari, hake and two kinds of prawns, with chips and three sauces. The Royal Feast, with king prawns, is R469.', tags: ['seafood', 'sharing', 'lunch', 'dinner'], price: 299 }),
];

export const pizzaPerfect = (key, venue, path) => [
  { id: `${key}-strips`, venue, title: 'Add 5 chicken strips and a 1.5L cooldrink for R39', desc: 'Buy any large pizza and add five chicken strips and a 1.5L cooldrink for R39.', kind: 'combo', tags: ['pizza', 'dinner', 'sharing', 'takeaway', 'student'], days: ['daily'], price: 39, serves: null, unit: 'on top of a large pizza', includes: ['5 chicken strips', '1.5L soft drink'], conds: ['Only when you buy a large pizza', 'T&Cs apply'], until: '2027-01-31', src: [fb('Pizza Perfect', path, '2026-12-28')] },
  { id: `${key}-fold`, venue, title: 'Pizza Fold-Over and a Red Bull: R54', desc: 'A folded pizza with the filling of your choice and a can of Red Bull. Every day until 16:00.', kind: 'combo', tags: ['pizza', 'lunch', 'takeaway', 'food-and-drink', 'student'], days: ['daily'], to: '16:00', price: 54, serves: 1, includes: ['pizza fold-over', 'Red Bull'], conds: ['T&Cs apply'], until: '2027-01-17', src: [fb('Pizza Perfect', path, '2026-12-21')] },
];

const MOZ_CONDS = ['Sit-down only', 'Not on public holidays', 'While stocks last'];
export const mozPrawns = (id, venue, src, tip) => ({ id, venue, title: 'Wednesday: 9 prawns and a side, R99', desc: 'Nine medium Mozambican prawns with a side.', kind: 'food', tags: ['seafood', 'lunch', 'dinner', 'student'], days: ['wed'], price: 99, serves: 1, includes: ['9 medium prawns', 'a side'], conds: ['No sharing', ...MOZ_CONDS], src: [MOZ, ...src], tip });
export const mozKids = (id, venue, tip) => ({ id, venue, title: 'Monday: any two kids’ meals, R120', desc: 'Pick two from kiddies’ pizza, chicken strips or winglets.', kind: 'food', tags: ['kids', 'family', 'lunch', 'dinner'], days: ['mon'], price: 120, serves: 2, unit: 'for 2 kids', conds: ['Under-12s only', ...MOZ_CONDS], src: [MOZ], tip });
export const mozPensioners = (id, venue, tip) => ({ id, venue, title: 'Tuesday: 20% off for over-60s', desc: 'Over-60s get 20% off their bill. Take your ID.', kind: 'food', tags: ['pensioners', 'seafood', 'lunch', 'dinner'], days: ['tue'], deal: { type: 'pct', pct: 20, on: 'the bill, over-60s' }, elig: 'pensioners', conds: ['ID needed', 'Sit-down only', 'Not on public holidays'], src: [MOZ], tip });
export const mozBeer = (id, venue) => ({ id, venue, title: 'Thursday: two 500ml Castle Lite draughts, R85', desc: 'Two half-litre Castle Lite draughts for R85, or a bucket of six Coronas or Brutal Fruits for R199.', kind: 'drink', tags: ['beer', 'student'], days: ['thu'], price: 85, serves: 2, unit: 'for two 500ml', conds: ['Sit-down only', 'While stocks last', 'Draught availability varies'], branchUnconfirmed: true, src: [MOZ], note: 'The poster is on Mozambik’s national specials page and doesn’t name branches, so check that this one is pouring it.' });
export const mozSaturday = (id, venue, src, tip) => ({ id, venue, title: 'Saturday lunch: seafood platter for one, R145', desc: 'Fish, four medium prawns, calamari and a side. Saturdays from 12:00 to 14:00.', kind: 'food', tags: ['seafood', 'lunch'], days: ['sat'], from: '12:00', to: '14:00', price: 145, serves: 1, includes: ['fish', '4 prawns', 'calamari', 'a side'], conds: ['Sit-down only', 'No sharing', 'Selected branches', 'While stocks last'], src: [MOZ, ...src], tip });

export const panarottis = (key, venue) => [
  { id: `${key}-tue`, venue, title: 'Tuesday: any large classic pizza or pasta, R99.90', desc: 'Any large classic pizza or pasta, all day. Gourmet pizzas are R39.90 more.', kind: 'food', tags: ['pizza', 'pasta', 'lunch', 'dinner', 'student'], days: ['tue'], price: 99.9, serves: 1, unit: 'each', conds: ['Sit-down only', 'Not with other promotions'], src: [off('Panarottis – Classic Tuesdays', 'https://www.panarottis.com/za/menu/?terms=classic-tuesdays'), gn()] },
  { id: `${key}-thu`, venue, title: 'Thursday: 42cm Monsterito pizza, R199.90', desc: 'A 42cm pizza with a mix of classic toppings, all day. The gourmet version is R269.90.', kind: 'food', tags: ['pizza', 'sharing', 'groups', 'lunch', 'dinner'], days: ['thu'], price: 199.9, serves: null, conds: ['Sit-down only', 'Not with other promotions'], src: [off('Panarottis – Monsterito Thursday', 'https://www.panarottis.com/za/menu/?terms=monsterito-thursday'), gn()] },
];
