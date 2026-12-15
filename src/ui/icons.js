// Small line icons (24×24, stroke = currentColor). Drawn for this project.
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

export const ui = {
  save: svg('<path d="M7 3.5h10v17l-5-3.8-5 3.8Z"/>'),
  chat: svg('<path d="M4.6 19.4 5.8 15.6A7.6 7.6 0 1 1 8.6 18.3Z"/><path d="M9 10.5h6M9 13.5h3.5"/>'),
  share: svg('<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7h14v-7"/>'),
  cal: svg('<rect x="4" y="5.5" width="16" height="14"/><path d="M4 10h16M8 3.5v4M16 3.5v4"/>'),
  pin: svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>'),
  close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  filter: svg('<path d="M4 6h16M7 12h10M10 18h4"/>'),
  ext: svg('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v6H4V6h6"/>'),
  locate: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="7"/>'),
  search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>'),
  info: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'),
  arrow: svg('<path d="M4 12h16M14 6l6 6-6 6"/>'),
  left: svg('<path d="M20 12H4M10 6l-6 6 6 6"/>'),
};
