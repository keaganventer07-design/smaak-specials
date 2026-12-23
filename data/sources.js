// Reusable source records. `kind`:
//   official – the venue's own website, menu or booking page
//   listing  – a specials directory that shows when it last checked the deal
//   press    – an article or blog post about the deal
// `checked` is the date the information was last confirmed by that source
// (for listings, the date the listing says it was checked/updated).
export const sources = {
  'secretct-mon': { label: 'Secret Cape Town – Monday specials', url: 'https://secretcapetown.co.za/monday-food-specials-in-cape-town/', kind: 'listing', checked: '2026-12-22' },
  'secretct-tue': { label: 'Secret Cape Town – Tuesday specials', url: 'https://secretcapetown.co.za/tuesday-food-specials-in-cape-town/', kind: 'listing', checked: '2026-12-22' },
  'secretct-wed': { label: 'Secret Cape Town – Wednesday specials', url: 'https://secretcapetown.co.za/wednesday-night-meal-specials-in-cape-town/', kind: 'listing', checked: '2026-12-22' },
  'secretct-thu': { label: 'Secret Cape Town – Thursday specials', url: 'https://secretcapetown.co.za/thursday-food-specials-in-cape-town/', kind: 'listing', checked: '2026-12-22' },
  'secretct-sat': { label: 'Secret Cape Town – Saturday specials', url: 'https://secretcapetown.co.za/saturday-food-specials-in-cape-town/', kind: 'listing', checked: '2026-12-22' },
  'secretct-sun': { label: 'Secret Cape Town – Sunday specials', url: 'https://secretcapetown.co.za/sunday-food-specials-in-cape-town/', kind: 'listing', checked: '2026-12-22' },
  'secretct-daily': { label: 'Secret Cape Town – every-day specials', url: 'https://secretcapetown.co.za/everyday-specials-in-cape-town/', kind: 'listing', checked: '2026-12-13' },
  'secretct-hh': { label: 'Secret Cape Town – happy hours', url: 'https://secretcapetown.co.za/happy-hour-specials-in-cape-town/', kind: 'listing', checked: '2026-12-20' },
  'ls-stb': { label: 'LiveSpecials – Stellenbosch', url: 'https://livespecials.co.za/stellenbosch', kind: 'listing', checked: '2026-12-09' },
  'ls-winelands': { label: 'LiveSpecials – Winelands', url: 'https://livespecials.co.za/region/winelands', kind: 'listing', checked: '2026-12-09' },
  'ls-durbanville': { label: 'LiveSpecials – Durbanville', url: 'https://livespecials.co.za/durbanville', kind: 'listing', checked: '2026-12-09' },
  'happyhours': { label: 'The Happy Hours (daily specials directory)', url: 'https://thehappyhours.co.za/', kind: 'listing', checked: null },
  'wisemove': { label: 'WiseMove – budget restaurants in Stellenbosch (undated)', url: 'https://wisemove.co.za/post/affordable-restaurants-stellenbosch-for-student-budget', kind: 'press', checked: null },
  'foodblog-ct': { label: 'FoodBlogCT – Cape Town specials', url: 'https://www.food-blog.co.za/cape-town-specials/', kind: 'press', checked: '2026-12-10' },
  'rcz-stb': { label: 'Restaurants.co.za – Stellenbosch specials', url: 'https://www.restaurants.co.za/specials/western-cape/stellenbosch/order/date', kind: 'listing', checked: '2026-12-15' },
  'rcz-dbv': { label: 'Restaurants.co.za – Durbanville specials', url: 'https://www.restaurants.co.za/specials/western-cape/durbanville', kind: 'listing', checked: '2026-12-15' },
  'rcz-sw': { label: 'Restaurants.co.za – Somerset West specials', url: 'https://www.restaurants.co.za/specials/western-cape/somerset-west', kind: 'listing', checked: '2026-12-15' },
  'insideguide': { label: 'Inside Guide – Cape Town restaurant specials', url: 'https://insideguide.co.za/cape-town/restaurant-specials/', kind: 'listing', checked: '2026-08-19' },

  // Official pages checked during research on 15 Dec 2026
  'off-ricks': { label: "Rick's Café Américain – specials page", url: 'https://rickscafe.co.za/specials', kind: 'official', checked: '2026-12-15' },
  'off-blowfish': { label: 'Blowfish – specials page', url: 'https://blowfishrestaurant.co.za/specials/', kind: 'official', checked: '2026-12-15' },
  'off-ironsteak': { label: 'Iron Steak – website', url: 'https://ironsteak.co.za/', kind: 'official', checked: '2026-12-15' },
  'off-mythos': { label: 'Mythos – offers page', url: 'https://mythos.co.za/offers/', kind: 'official', checked: '2026-12-15' },
  'off-hussar-date': { label: 'The Hussar Grill – Date Night', url: 'https://hussargrill.co.za/menu/date-night', kind: 'official', checked: '2026-12-18' },
  'off-hussar-seasonal': { label: 'The Hussar Grill – Seasonal Lunch', url: 'https://hussargrill.co.za/menu/seasonal', kind: 'official', checked: '2026-12-16' },
  'off-tigersmilk': { label: "Tiger's Milk – specials & offerings", url: 'https://www.tigersmilk.co.za/specials-offerings/', kind: 'official', checked: '2026-12-15' },
  'off-bossa-hh': { label: 'Bossa – Stellenbosch happy hour menu', url: 'https://bossagoodtimes.com/south-africa/menus/happy-hour-menu-stellenbosch/', kind: 'official', checked: '2026-12-15' },

  // Official pages checked during research on 16 Dec 2026
  'off-extrablatt': { label: 'Café Extrablatt – website specials', url: 'https://cafe-extrablatt.co.za', kind: 'official', checked: '2026-12-16' },
  'off-redsofa': { label: 'Red Sofa Café – café specials page', url: 'https://redsofa.co.za/cafe-specials/', kind: 'official', checked: '2026-12-16' },
  'ls-stb-listing': { label: 'LiveSpecials – Stellenbosch (checked against venue listing)', url: 'https://livespecials.co.za/stellenbosch', kind: 'listing', checked: '2026-12-09' },
  // Checked during research on 19 Dec 2026
  'off-moyo-pensioners': { label: 'Moyo Kirstenbosch – Pensioners Menu 2026 (via Kirstenbosch/SANBI)', url: 'https://www.sanbi.org/wp-content/uploads/2026/03/MOYO-Pensioners-Menu-2026.pdf', kind: 'official', checked: '2026-12-19' },
  'off-moyo-xmas': { label: 'Moyo Kirstenbosch – Christmas Day Buffet 2026 menu (via Kirstenbosch/SANBI)', url: 'https://www.sanbi.org/wp-content/uploads/2026/03/MOYO-Christmas-Menu-2026.pdf', kind: 'official', checked: '2026-12-19' },
  'rcz-newlands': { label: 'Restaurants.co.za – Newlands specials', url: 'https://www.restaurants.co.za/specials/western-cape/newlands', kind: 'listing', checked: '2026-12-19' },
  'rcz-mamacitas-kloof': { label: "Restaurants.co.za – Mamacita's on Kloof specials", url: 'https://www.restaurants.co.za/mamacitas-on-kloof', kind: 'listing', checked: '2026-12-19' },
  'ls-stb-java-ig': { label: 'LiveSpecials – Stellenbosch (checked against venue Instagram)', url: 'https://livespecials.co.za/stellenbosch', kind: 'listing', checked: '2026-11-28' },
  // Checked during research on 23 Dec 2026
  'off-berthas': { label: 'Bertha’s – specials page', url: 'https://berthas.co.za/specials/', kind: 'official', checked: '2026-12-23' },
  'off-berthas-pensioners': { label: 'Bertha’s – pensioners menu', url: 'https://berthas.co.za/pensioners-menu/', kind: 'official', checked: '2026-12-23' },
  'off-saveur': { label: 'Saveur – specials page', url: 'https://saveur.co.za/specials/', kind: 'official', checked: '2026-12-23' },
  'off-hudsons': { label: 'Hudsons The Burger Joint – specials', url: 'https://www.theburgerjoint.co.za/#specials', kind: 'official', checked: '2026-12-23' },
  'dp-hudsons-muiz': { label: 'Hudsons Muizenberg – specials on its Dineplan booking page', url: 'https://www.dineplan.com/restaurant/hudsons-muizenberg', kind: 'official', checked: '2026-12-23' },
  'dp-hudsons-gp': { label: 'Hudsons Green Point – specials on its Dineplan booking page', url: 'https://www.dineplan.com/restaurant/hudsons-green-point', kind: 'official', checked: '2026-12-23' },
  'dp-hudsons-kloof': { label: 'Hudsons Kloof Street – specials on its Dineplan booking page', url: 'https://www.dineplan.com/restaurant/hudsons-kloof-street', kind: 'official', checked: '2026-12-23' },
  'dp-klein-alto': { label: 'Klein Alto – specials on its Dineplan booking page', url: 'https://www.dineplan.com/restaurant/klein-alto-restaurant', kind: 'official', checked: '2026-12-23' },
  'dp-geuwels': { label: 'Geuwels – specials on its Dineplan booking page', url: 'https://www.dineplan.com/restaurant/geuwels', kind: 'official', checked: '2026-12-23' },
  'off-vriesenhof': { label: 'Die Stoep at Vriesenhof – website', url: 'https://www.vriesenhof.co.za/pages/die-stoep', kind: 'official', checked: '2026-12-23' },
  'off-kleinezalze-braai': { label: 'Kleine Zalze – Friday Night Braai menu', url: 'https://kleinezalze.co.za/wp-content/uploads/2026/12/Friday_Night_Braai_2026.pdf', kind: 'official', checked: '2026-12-23' },
  'off-ctfm': { label: 'Cape Town Fish Market – weekly specials & promos', url: 'https://ctfm.co.za/#promos', kind: 'official', checked: '2026-12-23' },
};
