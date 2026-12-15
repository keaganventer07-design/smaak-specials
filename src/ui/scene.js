// Hero backdrop: a soft colour field that follows the time of day in Cape Town,
// with a single fine line drawing of the skyline. Original artwork.

const SKIES = {
  morning: ['#FFD3AE', '#FFE6C2', '#CFE2FF'],
  afternoon: ['#B5DBFF', '#E3F0FF', '#FFE3C7'],
  evening: ['#FF9874', '#FFC596', '#C7B0FF'],
  night: ['#8287E6', '#B79AF2', '#7896EC'],
};

export function partOfDay(minutes) {
  if (minutes < 5 * 60 || minutes >= 20 * 60 + 30) return 'night';
  if (minutes < 11 * 60) return 'morning';
  if (minutes < 17 * 60) return 'afternoon';
  return 'evening';
}

// Single-stroke skylines (viewBox 1200x240).
const LINES = {
  'cape-town': 'M0 200 C60 196 90 186 120 170 L170 150 L210 156 L250 132 L300 92 L320 86 L360 84 L700 82 L740 86 L770 92 L800 112 L840 120 L880 150 L900 140 C915 110 935 70 965 62 C985 58 995 80 1003 96 C1015 86 1032 86 1042 100 C1070 140 1110 170 1200 186',
  stellenbosch: 'M0 190 C80 170 120 120 170 112 C210 106 230 140 270 132 C320 120 340 60 400 52 C450 46 480 110 530 112 C580 114 600 78 650 74 C710 70 730 128 800 126 C860 124 880 92 930 90 C990 88 1020 140 1080 150 C1130 158 1170 160 1200 166',
};

export function scene(region, minutes) {
  const part = partOfDay(minutes);
  const [a, b, c] = SKIES[part];
  const r = region === 'stellenbosch' ? 'stellenbosch' : 'cape-town';
  return `<div class="aura" aria-hidden="true" data-part="${part}" style="--a:${a};--b:${b};--c:${c}"></div>
  <svg class="scene" viewBox="0 0 1200 240" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <path class="skyline" d="${LINES[r]}"/>
  </svg>`;
}
