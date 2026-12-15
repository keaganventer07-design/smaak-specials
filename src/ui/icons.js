// Small line icons (24×24, stroke = currentColor). Drawn for this project.
const svg = (d, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;

export const glyphs = {
  burger: svg('<path d="M4.5 10.5c0-3.3 3.4-5.5 7.5-5.5s7.5 2.2 7.5 5.5Z"/><path d="M4 13.5h16"/><path d="M5 16.5h14a0 0 0 0 1 0 0 2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 16.5Z"/>'),
  pizza: svg('<path d="M12 21 3.5 6.5a14 14 0 0 1 17 0Z"/><path d="M5.2 9.3a11 11 0 0 1 13.6 0"/><circle cx="11" cy="11.5" r="1"/><circle cx="13.5" cy="15" r="1"/>'),
  steak: svg('<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-3.7 3.3-5.2 3.5-9 2 1.3 3 3 3 4.6.8-.8 1.3-2 1.3-3.3C16.6 9 18.5 11.6 18.5 15c0 3.4-2.5 6-6.5 6Z"/>'),
  sushi: svg('<ellipse cx="12" cy="9" rx="7.5" ry="3"/><path d="M4.5 9v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V9"/><ellipse cx="12" cy="9" rx="3" ry="1.2"/>'),
  seafood: svg('<path d="M3 12c3-4.5 9-6 14-1.5L21 7v10l-4-3.5C12 18 6 16.5 3 12Z"/><circle cx="8" cy="11" r=".9"/>'),
  pasta: svg('<path d="M4 12h16a8 8 0 0 1-16 0Z"/><path d="M8 12c0-4 2-6 4-6s2 3 0 3-2-5 2-7"/>'),
  breakfast: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.2"/>'),
  coffee: svg('<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5Z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M9 3.5c-.8 1 .8 2-.1 3M12.5 3.5c-.8 1 .8 2-.1 3"/>'),
  cocktail: svg('<path d="M4 5h16l-8 8Z"/><path d="M12 13v7M8 20h8"/><path d="M15.5 5 18 2"/>'),
  beer: svg('<path d="M6 7h9v11.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 6 18.5Z"/><path d="M15 9.5h1.5a2 2 0 0 1 2 2v2.5a2 2 0 0 1-2 2H15"/><path d="M6 7a2.5 2.5 0 0 1 4.3-1.8A2.5 2.5 0 0 1 15 7"/>'),
  wine: svg('<path d="M8 3h8l.5 5a4.5 4.5 0 0 1-9 0Z"/><path d="M12 12.5V20M8.5 20h7"/><path d="M7.7 7h8.6"/>'),
  dessert: svg('<path d="M5 12h14l-1.2 8h-11.6Z"/><path d="M6.5 12a5.5 5.5 0 0 1 11 0"/><path d="M12 3v3"/>'),
  family: svg('<circle cx="8" cy="7" r="2.5"/><circle cx="16.5" cy="9" r="2"/><path d="M4 20v-3.5a4 4 0 0 1 8 0V20M13 20v-2.5a3.5 3.5 0 0 1 7 0V20"/>'),
  cutlery: svg('<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 21V3c-2.2 1.4-3 4-3 7v4h3"/>'),
  ticket: svg('<path d="M3.5 8.5V6h17v2.5a2.5 2.5 0 0 0 0 5V18h-17v-4.5a2.5 2.5 0 0 0 0-5Z"/><path d="M13 6v12" stroke-dasharray="2 2"/>'),
};

export function glyphFor(sp) {
  const t = sp.tags;
  if (t.includes('burger')) return glyphs.burger;
  if (t.includes('pizza')) return glyphs.pizza;
  if (t.includes('sushi')) return glyphs.sushi;
  if (t.includes('steak') || t.includes('grill')) return glyphs.steak;
  if (t.includes('seafood')) return glyphs.seafood;
  if (t.includes('pasta')) return glyphs.pasta;
  if (t.includes('coffee')) return glyphs.coffee;
  if (t.includes('breakfast')) return glyphs.breakfast;
  if (t.includes('dessert')) return glyphs.dessert;
  if (t.includes('kids')) return glyphs.family;
  if (t.includes('cocktails') || t.includes('spirits')) return glyphs.cocktail;
  if (t.includes('beer')) return glyphs.beer;
  if (t.includes('wine')) return glyphs.wine;
  if (sp.kind === 'experience') return glyphs.ticket;
  return glyphs.cutlery;
}

export const ui = {
  heart: svg('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>'),
  share: svg('<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7h14v-7"/>'),
  cal: svg('<rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M8 3.5v4M16 3.5v4"/>'),
  pin: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  filter: svg('<path d="M4 6h16M7 12h10M10 18h4"/>'),
  ext: svg('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
  locate: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  back: svg('<path d="M15 5 8 12l7 7"/>'),
  info: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'),
};
