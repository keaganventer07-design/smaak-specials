// Original skyline illustrations for the home hero. Sky colour follows the
// time of day in Cape Town, so the app looks different at breakfast and at 9pm.

const SKIES = {
  morning: ['#FFE7C2', '#FFC6A8', '#F8E9D8'],
  afternoon: ['#BFE3FF', '#E3F1FF', '#F8EFE0'],
  evening: ['#FF9A6B', '#FFC48A', '#F5D9B8'],
  night: ['#1C2340', '#3A3563', '#5B4A6E'],
};

export function partOfDay(minutes) {
  if (minutes < 5 * 60 || minutes >= 20 * 60 + 30) return 'night';
  if (minutes < 11 * 60) return 'morning';
  if (minutes < 17 * 60) return 'afternoon';
  return 'evening';
}

function sky(part) {
  const [a, b, c] = SKIES[part];
  const sun = part === 'night'
    ? `<circle cx="300" cy="46" r="15" fill="#FFF4D6"/><circle cx="307" cy="41" r="13" fill="${a}"/>
       <g fill="#FFF4D6" opacity=".8"><circle cx="60" cy="30" r="1.4"/><circle cx="120" cy="58" r="1"/><circle cx="210" cy="22" r="1.2"/><circle cx="350" cy="80" r="1"/><circle cx="250" cy="70" r="1"/></g>`
    : `<circle cx="${part === 'morning' ? 70 : part === 'evening' ? 320 : 290}" cy="${part === 'afternoon' ? 40 : 78}" r="${part === 'evening' ? 26 : 20}" fill="${part === 'evening' ? '#FFE08A' : '#FFF6D8'}" opacity=".95"/>`;
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>
    <rect width="400" height="200" fill="url(#sky)"/>${sun}`;
}

const dark = (p) => p === 'night';

function capeTown(part) {
  const far = dark(part) ? '#3A3F6E' : '#8FA7C7';
  const mtn = dark(part) ? '#4A4E82' : '#4F6E8F';
  const mtnHi = dark(part) ? '#5C619A' : '#6585A6';
  const sea = dark(part) ? '#26305A' : '#5FA8D8';
  const city = dark(part) ? '#1B1E3D' : '#2E3D52';
  const win = dark(part) ? '#FFD36B' : '#BFD8EE';
  return `
    <path d="M0 120 40 96 70 108 100 92 130 110V200H0Z" fill="${far}" opacity=".7"/>
    <path d="M90 128 112 74h8l8-6h140l10 8 22 6 20 30 10 16Z" fill="${mtn}"/>
    <path d="M120 74h8l8-6h140l10 8-170 4Z" fill="${mtnHi}"/>
    <path d="M300 128c6-28 18-48 32-52 8-2 12 6 16 16 6-6 14-6 18 2 8 10 18 22 34 34Z" fill="${mtn}" opacity=".92"/>
    <path d="M0 150h400v50H0Z" fill="${sea}"/>
    <g fill="#fff" opacity=".35"><rect x="30" y="160" width="40" height="1.6" rx=".8"/><rect x="250" y="172" width="60" height="1.6" rx=".8"/><rect x="140" y="184" width="30" height="1.6" rx=".8"/></g>
    <g fill="${city}">
      <rect x="110" y="128" width="16" height="24"/><rect x="128" y="118" width="12" height="34"/><rect x="142" y="124" width="20" height="28"/>
      <rect x="164" y="112" width="10" height="40"/><rect x="176" y="122" width="18" height="30"/><rect x="196" y="130" width="14" height="22"/>
      <rect x="212" y="120" width="12" height="32"/><rect x="226" y="126" width="22" height="26"/><rect x="250" y="134" width="14" height="18"/>
      <path d="M330 152v-12l10-6 10 6v12Z"/><rect x="338" y="122" width="4" height="14"/><path d="M336 122h8l-4-6Z" fill="#E5482B"/>
    </g>
    <g fill="${win}" opacity="${dark(part) ? 1 : .6}">
      <rect x="131" y="124" width="2" height="2"/><rect x="135" y="132" width="2" height="2"/><rect x="167" y="118" width="2" height="2"/><rect x="168" y="128" width="2" height="2"/>
      <rect x="180" y="128" width="2" height="2"/><rect x="186" y="136" width="2" height="2"/><rect x="215" y="126" width="2" height="2"/><rect x="230" y="132" width="2" height="2"/><rect x="146" y="130" width="2" height="2"/>
    </g>`;
}

function stellenbosch(part) {
  const far = dark(part) ? '#3A3F6E' : '#93A6C4';
  const mtn = dark(part) ? '#484C80' : '#5B6F8E';
  const hill = dark(part) ? '#2C4A3E' : '#7DAA5E';
  const hill2 = dark(part) ? '#22392F' : '#5E8F45';
  const row = dark(part) ? '#2A4234' : '#4C7A36';
  const house = dark(part) ? '#C9C2B0' : '#FFFFFF';
  return `
    <path d="M0 118 50 70 80 88 120 46 150 70 180 58 230 96 270 64 300 80 340 52 400 100V200H0Z" fill="${far}" opacity=".75"/>
    <path d="M0 130 60 92 100 108 150 80 210 116 260 96 320 112 400 90V200H0Z" fill="${mtn}"/>
    <path d="M0 150c60-20 140-24 200-14s140 6 200-8v72H0Z" fill="${hill}"/>
    <g stroke="${row}" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 7" fill="none">
      <path d="M10 166c60-14 130-16 190-8s130 4 190-8"/><path d="M0 178c60-14 140-16 200-8s130 4 200-8"/><path d="M0 190c60-12 140-14 200-6s130 4 200-6"/>
    </g>
    <path d="M0 196c80-10 160-10 240-4s120 0 160-6v14H0Z" fill="${hill2}"/>
    <g transform="translate(250 126)">
      <rect x="0" y="8" width="46" height="16" fill="${house}"/>
      <path d="M-2 9 6 0h34l8 9Z" fill="${dark(part) ? '#5A4B3B' : '#3E3A33'}"/>
      <path d="M17 8c0-6 2-10 6-10s6 4 6 10Z" fill="${house}"/>
      <rect x="20" y="15" width="6" height="9" fill="${dark(part) ? '#FFD36B' : '#6B5B47'}"/>
      <rect x="6" y="13" width="5" height="5" fill="${dark(part) ? '#FFD36B' : '#9DB4C8'}"/><rect x="35" y="13" width="5" height="5" fill="${dark(part) ? '#FFD36B' : '#9DB4C8'}"/>
    </g>
    <g fill="${dark(part) ? '#16231C' : '#3E6B2E'}"><ellipse cx="236" cy="146" rx="8" ry="11"/><ellipse cx="310" cy="146" rx="7" ry="10"/><rect x="235" y="150" width="2" height="8"/><rect x="309" y="150" width="2" height="8"/></g>`;
}

export function scene(region, minutes) {
  const part = partOfDay(minutes);
  const body = region === 'stellenbosch' ? stellenbosch(part) : capeTown(part);
  return `<svg class="scene" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true" data-part="${part}">${sky(part)}${body}</svg>`;
}
