// Original flat illustrations, drawn for Smaak (64×64). No third-party imagery:
// we don't have rights to venue photos, so every special gets art instead.
// Each piece sits on a tinted tile; `bg` is a two-stop gradient.

const P = {
  bun: '#F2A541', bunHi: '#F8C56B', seed: '#FFF3D6', patty: '#6B3A26', lettuce: '#5FB84A', cheese: '#FFCB2E', tomato: '#E5482B',
  crust: '#E9A350', sauce: '#D93A22', mozz: '#FFE9B0', basil: '#3E9B4A',
  meat: '#A8382A', meatHi: '#C9533F', fat: '#F6D5C3', grill: '#5A2318',
  rice: '#FFFDF6', nori: '#22332B', salmon: '#FF8A5B', salmonHi: '#FFB08E',
  shell: '#FF7A59', shellHi: '#FFA184', plate: '#FFFFFF', plateRim: '#E6DDCB',
  noodle: '#F7D27A', noodleHi: '#FBE3A4',
  taco: '#F4B544', tacoHi: '#F9CF74',
  egg: '#FFFFFF', yolk: '#FFB627', toast: '#D9954A',
  cup: '#FFFFFF', coffee: '#6F4426', foam: '#E7C9A6',
  glass: 'rgba(255,255,255,.55)', orange: '#FF9F1C', lime: '#9BD14A', cherry: '#E0303F',
  beer: '#F6B21B', beerHi: '#FFD25A', head: '#FFF8E6',
  wine: '#8E1F3A', wineHi: '#B4314F',
  cone: '#E3A35A', scoop1: '#FF8FAB', scoop2: '#FFF1C1', scoop3: '#7B4B2A',
  ticket: '#FFD34E', ticketHi: '#FFE38A',
};

const tile = (bg, body) => (id) => `<svg viewBox="0 0 64 64" aria-hidden="true" class="art"><defs><linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g${id})"/><circle cx="50" cy="12" r="16" fill="#fff" opacity=".12"/>${body}</svg>`;

export const ART = {
  burger: tile(['#FFD3A1', '#FF9E6B'], `
    <path d="M14 30c0-9 8-15 18-15s18 6 18 15Z" fill="${P.bun}"/><path d="M18 26c2-5 7-8 14-8" stroke="${P.bunHi}" stroke-width="3" stroke-linecap="round" fill="none"/>
    <g fill="${P.seed}"><ellipse cx="25" cy="22" rx="1.6" ry="1"/><ellipse cx="33" cy="19.5" rx="1.6" ry="1"/><ellipse cx="40" cy="23" rx="1.6" ry="1"/><ellipse cx="30" cy="25" rx="1.6" ry="1"/></g>
    <path d="M12 32c4 2 6-1 10 1s6-1 10 1 6-1 10 1 6-1 10 0v1H12Z" fill="${P.lettuce}"/>
    <rect x="13" y="34" width="38" height="3" rx="1.5" fill="${P.tomato}"/>
    <path d="M14 37h36l-4 4-4-3-4 3-4-3-4 3-4-3-4 3-4-3Z" fill="${P.cheese}"/>
    <rect x="13" y="38" width="38" height="6" rx="3" fill="${P.patty}"/>
    <path d="M14 45h36c0 3.5-3 6-7 6H21c-4 0-7-2.5-7-6Z" fill="${P.bun}"/>`),
  pizza: tile(['#FFE29A', '#FFB463'], `
    <path d="M32 54 12 18c12-7 28-7 40 0Z" fill="${P.mozz}"/><path d="M12 18c12-7 28-7 40 0l-2.4 4.4c-10.6-6-24.6-6-35.2 0Z" fill="${P.crust}"/>
    <g fill="${P.sauce}"><circle cx="26" cy="28" r="4"/><circle cx="37" cy="31" r="4"/><circle cx="31" cy="41" r="3.4"/></g>
    <g fill="${P.basil}"><ellipse cx="33" cy="25" rx="2.6" ry="1.4" transform="rotate(-30 33 25)"/><ellipse cx="27" cy="36" rx="2.6" ry="1.4" transform="rotate(25 27 36)"/></g>`),
  steak: tile(['#FFC2A8', '#E86A4E'], `
    <ellipse cx="32" cy="46" rx="22" ry="6" fill="#000" opacity=".12"/>
    <path d="M16 34c-2-10 6-18 17-18 9 0 17 5 16 14-1 8-9 9-12 14-3 4-9 6-14 3-4-3-6-7-7-13Z" fill="${P.meat}"/>
    <path d="M19 33c-1-7 5-13 14-13 7 0 13 4 12 11" stroke="${P.meatHi}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M17 36c2 5 5 9 10 10" stroke="${P.fat}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    <g stroke="${P.grill}" stroke-width="2.4" stroke-linecap="round"><path d="M24 26l14 14M29 22l14 14M21 32l10 10"/></g>`),
  sushi: tile(['#C9F0E4', '#6CCBB5'], `
    <ellipse cx="32" cy="48" rx="22" ry="5" fill="#000" opacity=".1"/>
    <rect x="12" y="30" width="22" height="14" rx="6" fill="${P.rice}"/><path d="M11 30c2-6 8-8 13-8s10 2 12 8c-4 2-21 2-25 0Z" fill="${P.salmon}"/>
    <path d="M15 27c3-2 6-2.5 9-2.5" stroke="${P.salmonHi}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <rect x="21" y="28" width="5" height="17" fill="${P.nori}"/>
    <circle cx="44" cy="36" r="10" fill="${P.nori}"/><circle cx="44" cy="36" r="7.5" fill="${P.rice}"/><circle cx="44" cy="36" r="3.5" fill="${P.salmon}"/><circle cx="42.5" cy="34.5" r="1" fill="${P.lime}"/>`),
  seafood: tile(['#BFE6FF', '#5FA8E8'], `
    <path d="M10 44c8 4 36 4 44 0" stroke="#fff" stroke-width="2.4" fill="none" opacity=".6" stroke-linecap="round"/>
    <path d="M18 38c0-10 7-18 16-18 8 0 12 6 12 12s-5 10-11 10c-4 0-6-2-6-5s2-4 4-4" stroke="${P.shell}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M18 38c0-10 7-18 16-18" stroke="${P.shellHi}" stroke-width="2.4" fill="none" stroke-linecap="round" transform="translate(1 -2)"/>
    <path d="M18 38l-6 4 2-7 4-1Z" fill="${P.shell}"/><circle cx="40" cy="25" r="1.6" fill="#22332B"/>
    <path d="M42 22c4-6 10-8 12-7M41 21c2-7 6-10 9-10" stroke="${P.shell}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`),
  pasta: tile(['#FFF0B8', '#FFC94D'], `
    <ellipse cx="32" cy="42" rx="22" ry="9" fill="${P.plate}"/><ellipse cx="32" cy="41" rx="17" ry="6.5" fill="${P.plateRim}"/>
    <path d="M18 40c0-8 6-14 14-14s14 6 14 14c-4 3-24 3-28 0Z" fill="${P.noodle}"/>
    <g stroke="${P.noodleHi}" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="M22 36c3-5 7-6 10-3s7 2 9-2"/><path d="M21 40c4-3 8-3 11 0s8 2 11-1"/></g>
    <g fill="${P.sauce}"><circle cx="28" cy="31" r="3.4"/><circle cx="37" cy="33" r="3"/></g>
    <path d="M44 14l-4 20M48 15l-5 19" stroke="#9AA1A9" stroke-width="2" stroke-linecap="round"/>`),
  mexican: tile(['#FFE0A6', '#F49A3E'], `
    <path d="M10 44c0-13 10-22 22-22s22 9 22 22Z" fill="${P.taco}"/>
    <path d="M14 42c1-9 8-16 18-16" stroke="${P.tacoHi}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M15 30c3-2 5 0 8-2s5 0 8-2 5 0 8-2 5 0 8 2l-2 6H17Z" fill="${P.lettuce}"/>
    <g fill="${P.tomato}"><rect x="22" y="27" width="4" height="4" rx="1"/><rect x="33" y="25" width="4" height="4" rx="1"/><rect x="41" y="28" width="4" height="4" rx="1"/></g>
    <path d="M18 31h28" stroke="${P.cheese}" stroke-width="2.4" stroke-dasharray="3 2"/>`),
  breakfast: tile(['#FFF4C7', '#FFD36B'], `
    <ellipse cx="32" cy="38" rx="22" ry="15" fill="${P.plate}"/><ellipse cx="32" cy="38" rx="17" ry="11" fill="${P.plateRim}"/>
    <path d="M18 36c-1-6 4-10 9-9 3-4 10-3 11 2 5 0 7 6 3 9-3 4-10 4-14 3-5 1-9-1-9-5Z" fill="${P.egg}"/>
    <circle cx="30" cy="35" r="5" fill="${P.yolk}"/><circle cx="28.5" cy="33.5" r="1.4" fill="#fff" opacity=".8"/>
    <rect x="40" y="16" width="14" height="14" rx="4" fill="${P.toast}" transform="rotate(14 47 23)"/><rect x="42" y="18" width="10" height="10" rx="3" fill="#F2C07A" transform="rotate(14 47 23)"/>`),
  coffee: tile(['#F1DDC6', '#C99A6E'], `
    <ellipse cx="30" cy="49" rx="20" ry="4" fill="${P.plate}" opacity=".9"/>
    <path d="M14 26h30v10c0 8-6 13-15 13S14 44 14 36Z" fill="${P.cup}"/>
    <path d="M44 29h3a5 5 0 0 1 0 10h-4" stroke="${P.cup}" stroke-width="3.4" fill="none"/>
    <ellipse cx="29" cy="26" rx="15" ry="3.6" fill="${P.coffee}"/><path d="M24 26c2-2 6-2 10 0-2 1.6-8 1.6-10 0Z" fill="${P.foam}"/>
    <g stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".85"><path d="M24 18c-2-2 2-4 0-7"/><path d="M31 18c-2-2 2-4 0-7"/></g>`),
  cocktail: tile(['#FFC6D9', '#FF6F91'], `
    <path d="M14 18h30L29 34Z" fill="${P.glass}"/><path d="M18 22h22L29 32Z" fill="${P.orange}"/>
    <path d="M29 34v13M22 48h14" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <circle cx="44" cy="18" r="7" fill="${P.lime}"/><circle cx="44" cy="18" r="4.6" fill="#C5E98A"/><path d="M44 13.4v9.2M39.4 18h9.2" stroke="${P.lime}" stroke-width="1"/>
    <path d="M36 10 31 26" stroke="#fff" stroke-width="1.6"/><circle cx="24" cy="25" r="2.4" fill="${P.cherry}"/>`),
  beer: tile(['#FFE9A8', '#FFB938'], `
    <rect x="17" y="20" width="24" height="30" rx="4" fill="${P.beer}"/><rect x="20" y="24" width="4" height="22" rx="2" fill="${P.beerHi}"/>
    <path d="M41 26h4a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5h-4" stroke="#fff" stroke-width="3.4" fill="none" opacity=".9"/>
    <path d="M15 22c0-4 3-7 7-6 1-3 5-4 7-2 2-2 7-2 8 2 4-1 7 2 6 6Z" fill="${P.head}"/>
    <g fill="#fff" opacity=".7"><circle cx="30" cy="32" r="1.3"/><circle cx="34" cy="38" r="1"/><circle cx="28" cy="42" r="1.1"/></g>`),
  wine: tile(['#F7C9D4', '#B4314F'], `
    <path d="M22 12h20l1 12a11 11 0 0 1-22 0Z" fill="${P.glass}"/><path d="M22.4 20h19.2l.4 4a10 10 0 0 1-20 0Z" fill="${P.wine}"/>
    <path d="M25 22c1 4 3 6 6 7" stroke="${P.wineHi}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M32 35v13M24 49h16" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <g fill="#5A1A2C"><circle cx="48" cy="40" r="3"/><circle cx="52" cy="44" r="3"/><circle cx="46" cy="46" r="3"/><circle cx="50" cy="50" r="3"/></g><path d="M49 37c1-3 3-4 5-4" stroke="#3E9B4A" stroke-width="1.6" fill="none"/>`),
  dessert: tile(['#FFE1EC', '#FF9DBB'], `
    <path d="M24 34h16l-8 20Z" fill="${P.cone}"/><path d="M26 38h12M28 43h8" stroke="#C78640" stroke-width="1.4"/>
    <circle cx="32" cy="30" r="9" fill="${P.scoop2}"/><circle cx="25" cy="24" r="7" fill="${P.scoop1}"/><circle cx="39" cy="24" r="7" fill="${P.scoop3}"/>
    <circle cx="32" cy="15" r="3" fill="${P.cherry}"/><path d="M32 12c1-3 3-4 5-5" stroke="#3E9B4A" stroke-width="1.4" fill="none"/>
    <g fill="#fff" opacity=".8"><rect x="22" y="21" width="3" height="1.2" rx=".6" transform="rotate(30 23 21)"/><rect x="29" y="27" width="3" height="1.2" rx=".6"/></g>`),
  family: tile(['#D9E8FF', '#7FA6F2'], `
    <circle cx="23" cy="22" r="6" fill="#FFD2B0"/><path d="M13 48c0-9 4-16 10-16s10 7 10 16Z" fill="#FF7A59"/>
    <circle cx="43" cy="28" r="5" fill="#C98D63"/><path d="M35 48c0-7 3-12 8-12s8 5 8 12Z" fill="#3CB4A0"/>
    <path d="M30 18c2-3 6-3 8 0-1 2-7 2-8 0Z" fill="#FFCB2E"/><circle cx="34" cy="14" r="2" fill="#FFCB2E"/>`),
  ticket: tile(['#E9DAFF', '#A77CE8'], `
    <path d="M10 24v-6h44v6a5 5 0 0 0 0 10v6H10v-6a5 5 0 0 0 0-10Z" fill="${P.ticket}" transform="rotate(-8 32 29)"/>
    <path d="M38 17v26" stroke="#C99A1A" stroke-width="1.6" stroke-dasharray="3 2.4" transform="rotate(-8 32 29)"/>
    <path d="M20 27l2 4 4 .5-3 3 .8 4-3.8-2-3.8 2 .8-4-3-3 4-.5Z" fill="#E5482B" transform="rotate(-8 32 29)"/>`),
  fine: tile(['#ECE8FF', '#A493F2'], `
    <ellipse cx="32" cy="47" rx="23" ry="5.5" fill="#fff"/><ellipse cx="32" cy="46" rx="18" ry="3.6" fill="#E9E6F5"/>
    <path d="M13 45c0-11 8.5-19 19-19s19 8 19 19Z" fill="#F4F3F9"/>
    <path d="M17 41c1-7 7-12 14-12.5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M44 44c0-6-3-10-7-13" stroke="#C9C6DA" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <rect x="29" y="21.5" width="6" height="5" rx="2.5" fill="#D9D6E8"/>
    <g fill="#fff"><path d="M50 15l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z"/><path d="M14 18l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" opacity=".8"/></g>`),
  roast: tile(['#FFE6BF', '#F2A65A'], `
    <ellipse cx="32" cy="45" rx="24" ry="7" fill="#fff"/><ellipse cx="32" cy="44" rx="19" ry="4.6" fill="#F3EBDD"/>
    <path d="M15 38c-1-9 7-16 17-16s18 6 17 14c-1 5-6 8-17 8-11 0-16-2-17-6Z" fill="#C8742E"/>
    <path d="M20 31c3-4 8-6 13-6" stroke="#E5A160" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M44 32l7-6" stroke="#A85A22" stroke-width="5" stroke-linecap="round"/><circle cx="52.5" cy="24.5" r="2.6" fill="#FFF6E6"/><circle cx="50.5" cy="23" r="2.2" fill="#FFF6E6"/>
    <path d="M18 35l-6-4" stroke="#A85A22" stroke-width="5" stroke-linecap="round"/><circle cx="10.5" cy="30" r="2.4" fill="#FFF6E6"/>
    <g fill="#5FB84A"><ellipse cx="22" cy="44" rx="3" ry="1.4"/><ellipse cx="42" cy="44.5" rx="3" ry="1.4"/></g><circle cx="32" cy="45" r="1.8" fill="#E5482B"/>`),
  wrap: tile(['#E4F6D2', '#86C866'], `
    <path d="M12 30c0-10 9-17 20-17s20 7 20 17Z" fill="#5FB84A"/>
    <g fill="#8A5A2B"><circle cx="22" cy="26" r="5"/><circle cx="32" cy="22" r="5"/><circle cx="42" cy="26" r="5"/></g>
    <g fill="#A8733D"><circle cx="20.5" cy="24.5" r="1.6"/><circle cx="30.5" cy="20.5" r="1.6"/><circle cx="40.5" cy="24.5" r="1.6"/></g>
    <g fill="#E5482B"><rect x="26" y="27" width="4" height="4" rx="1.2"/><rect x="36" y="28" width="4" height="4" rx="1.2"/></g>
    <path d="M10 30h44c0 12-9.8 21-22 21S10 42 10 30Z" fill="#EFC98F"/>
    <path d="M14 34c3 7 9 12 18 12" stroke="#F7DDB0" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M10 30h44" stroke="#D9A867" stroke-width="2"/>`),
  plate: tile(['#FFE0CC', '#FF9F7A'], `
    <ellipse cx="32" cy="36" rx="20" ry="14" fill="${P.plate}"/><ellipse cx="32" cy="36" rx="14" ry="9.5" fill="${P.plateRim}"/>
    <path d="M22 36c2-5 6-7 10-7s8 2 10 7c-4 3-16 3-20 0Z" fill="${P.meat}"/><circle cx="27" cy="33" r="2" fill="${P.lettuce}"/><circle cx="37" cy="34" r="2" fill="${P.tomato}"/>
    <path d="M10 18v12M8 18v6a2 2 0 0 0 4 0v-6" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M54 18v14c-2.5 0-3.5-2-3.5-5s1-7 3.5-9Z" fill="#fff"/>`),
};

/** Which illustration fits a special. */
export function artKey(sp) {
  const t = sp.tags || [];
  const has = (...k) => k.some((x) => t.includes(x));
  if (has('burger')) return 'burger';
  if (has('pizza')) return 'pizza';
  if (has('sushi')) return 'sushi';
  if (has('steak', 'grill', 'ribs')) return 'steak';
  if (has('seafood')) return 'seafood';
  if (has('mexican')) return 'mexican';
  if (has('pasta')) return 'pasta';
  if (has('coffee')) return 'coffee';
  if (has('breakfast', 'brunch')) return 'breakfast';
  if (has('dessert')) return 'dessert';
  if (has('kids', 'family')) return 'family';
  if (has('cocktails', 'spirits')) return 'cocktail';
  if (has('beer')) return 'beer';
  if (has('wine', 'tasting')) return 'wine';
  if (has('sunday-lunch', 'roast', 'carvery', 'chicken')) return 'roast';
  if (has('set-menu', 'date-night', 'dinner', 'tasting-menu', 'fine-dining')) return 'fine';
  if (has('lunch', 'takeaway', 'vegetarian', 'sandwich', 'student')) return 'wrap';
  if (sp.kind === 'experience') return 'ticket';
  if (sp.kind === 'drink') return 'cocktail';
  return 'plate';
}

let n = 0;
export const artFor = (sp) => ART[artKey(sp)](`a${n++}`);
export const artByKey = (k) => (ART[k] || ART.plate)(`k${n++}`);

/** Category rail on the home screen: which art goes with which craving. */
export const CRAVINGS = [
  ['burger', 'Burgers'], ['pizza', 'Pizza'], ['steak', 'Steak'], ['sushi', 'Sushi'], ['seafood', 'Seafood'],
  ['happy-hour', 'Happy hour', 'cocktail'], ['wine', 'Wine'], ['beer', 'Beer'], ['breakfast', 'Breakfast'],
  ['pasta', 'Pasta'], ['mexican', 'Tacos'], ['coffee', 'Coffee'], ['family', 'Kids'], ['dessert', 'Treats'],
];
