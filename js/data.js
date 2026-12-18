export const BRANDS = {
  aashirvaad: { bg: '#b91c1c', fg: '#fef08a', cap: '#991b1b', name: 'AASHIRVAAD', sub: 'Chakki Atta 5kg', price: 285, unit: '₹57/kg', margin: 11, role: 'Traffic Anchor', pl: false, note: 'High-velocity national staple anchoring S1 Staples Wall.' },
  mohalla:    { bg: '#1F5C3A', fg: '#ffffff', cap: '#d4a853', name: 'MOHALLA SELECT', sub: 'House Atta / Dal Pack', price: 165, unit: '₹33/kg eq.', margin: 26, role: 'Private Label Star', pl: true, note: 'Placed beside national leader: saves shopper 14% while lifting store gross margin +15%.' },
  indiagate:  { bg: '#1e3a8a', fg: '#fde047', cap: '#1e3a8a', name: 'INDIA GATE', sub: 'Classic Basmati 5kg', price: 540, unit: '₹108/kg', margin: 13, role: 'Basket Builder', pl: false, note: 'High-ticket monthly pantry SKU lifting average basket value.' },
  daawat:     { bg: '#7c2d12', fg: '#fef3c7', cap: '#7c2d12', name: 'DAAWAT', sub: 'Rozana Gold 5kg', price: 420, unit: '₹84/kg', margin: 14, role: 'Value Tier', pl: false, note: 'Mid-tier rice balancing the assortment ladder next to Mohalla Select.' },
  fortune:    { bg: '#facc15', fg: '#1e3a8a', cap: '#1e40af', name: 'FORTUNE', sub: 'Sunlite Oil 1L', price: 145, unit: '₹145/L', margin: 9, role: 'Known Value Item', pl: false, note: 'Competitive KVI pricing reinforces everyday neighbourhood trust.' },
  saffola:    { bg: '#15803d', fg: '#fef08a', cap: '#166534', name: 'SAFFOLA', sub: 'Gold Heart Oil 1L', price: 175, unit: '₹175/L', margin: 14, role: 'Health Trade-Up', pl: false, note: 'Eye-level placement captures health-focused Kandivali households.' },
  amulghee:   { bg: '#eab308', fg: '#991b1b', cap: '#b91c1c', name: 'AMUL GHEE', sub: 'Pure Cow Ghee 500ml', price: 310, unit: '₹62/100ml', margin: 12, role: 'High-Value SKU', pl: false, note: 'Cross-merchandised next to cooking oils for natural basket add-on.' },
  sampann:    { bg: '#d97706', fg: '#ffffff', cap: '#b45309', name: 'TATA SAMPANN', sub: 'Unpolished Toor Dal 1kg', price: 195, unit: '₹195/kg', margin: 15, role: 'Quality Cue', pl: false, note: 'National benchmark positioned beside Mohalla Select Unpolished Dal.' },
  tatasalt:   { bg: '#2563eb', fg: '#ffffff', cap: '#1d4ed8', name: 'TATA SALT', sub: 'Iodised Salt 1kg', price: 28, unit: '₹28/kg', margin: 10, role: 'Essential KVI', pl: false, note: '98% household penetration; must-stock replenishment staple.' },
  everest:    { bg: '#dc2626', fg: '#fef08a', cap: '#991b1b', name: 'EVEREST', sub: 'Garam Masala 100g', price: 86, unit: '₹86/100g', margin: 22, role: 'Margin Booster', pl: false, note: 'Compact shelf footprint with high ₹/sq-ft profitability.' },
  tatatea:    { bg: '#064e3b', fg: '#facc15', cap: '#065f46', name: 'TATA TEA GOLD', sub: 'Assam Blend 500g', price: 290, unit: '₹58/100g', margin: 16, role: 'Morning Habit', pl: false, note: 'Positioned across from biscuits & bakery for morning chai runs.' },
  redlabel:   { bg: '#b91c1c', fg: '#ffffff', cap: '#991b1b', name: 'RED LABEL', sub: 'Natural Care 500g', price: 265, unit: '₹53/100g', margin: 15, role: 'Volume Leader', pl: false, note: 'Core mass-market tea driving consistent repeat trips.' },
  nescafe:    { bg: '#7f1d1d', fg: '#fef08a', cap: '#dc2626', name: 'NESCAFÉ', sub: 'Classic Glass Jar 100g', price: 320, unit: '₹320/100g', margin: 18, role: 'Premium Lift', pl: false, note: 'Glass jar silhouette catches ceiling spots at eye level.' },
  lays:       { bg: '#2563eb', fg: '#ffffff', cap: '#1d4ed8', name: "LAY'S", sub: 'Magic Masala Pack', price: 20, unit: '₹40/100g', margin: 19, role: 'Impulse Grab', pl: false, note: 'Color-blocked in central Aisle 2 for evening snack velocity.' },
  laysyellow: { bg: '#eab308', fg: '#991b1b', cap: '#ca8a04', name: "LAY'S", sub: 'Classic Salted', price: 20, unit: '₹40/100g', margin: 19, role: 'Impulse Grab', pl: false, note: 'Vertical brand blocking reduces shopper scan friction.' },
  kurkure:    { bg: '#ea580c', fg: '#fef08a', cap: '#c2410c', name: 'KURKURE', sub: 'Masala Munch', price: 20, unit: '₹26/100g', margin: 19, role: 'Evening Snack', pl: false, note: 'Strong 4–7 PM post-school & chai-time add-on velocity.' },
  haldiram:   { bg: '#dc2626', fg: '#fef08a', cap: '#b91c1c', name: "HALDIRAM'S", sub: 'Aloo Bhujia 200g', price: 55, unit: '₹27.5/100g', margin: 21, role: 'End-Cap Hero', pl: false, note: 'Featured on Terracotta End-Cap E1 — end-caps lift velocity +28%.' },
  parleg:     { bg: '#facc15', fg: '#b91c1c', cap: '#ca8a04', name: 'PARLE-G', sub: 'Glucose Pack', price: 10, unit: '₹12/100g', margin: 14, role: 'Checkout Add-On', pl: false, note: 'Fast impulse pick near A2 billing queue.' },
  oreo:       { bg: '#1d4ed8', fg: '#ffffff', cap: '#1e3a8a', name: 'OREO', sub: 'Chocolate Creme 120g', price: 35, unit: '₹29/100g', margin: 20, role: 'Kid-Height SKU', pl: false, note: 'Placed at kid eye level to capture family shopping trips.' },
  maggi:      { bg: '#facc15', fg: '#dc2626', cap: '#dc2626', name: 'MAGGI', sub: '2-Min Masala 4-Pack', price: 56, unit: '₹20/100g', margin: 15, role: 'Destination SKU', pl: false, note: 'High-frequency convenience anchor pulling traffic through Aisle 2.' },
  kissan:     { bg: '#dc2626', fg: '#ffffff', cap: '#991b1b', name: 'KISSAN', sub: 'Fresh Tomato Ketchup', price: 125, unit: '₹14/100g', margin: 18, role: 'Adjacent Pairing', pl: false, note: 'Adjacency beside noodles boosts paired basket conversion.' },
  nutella:    { bg: '#f8fafc', fg: '#7c2d12', cap: '#ffffff', name: 'NUTELLA', sub: 'Hazelnut Spread 350g', price: 395, unit: '₹113/100g', margin: 24, role: 'Premium Margin', pl: false, note: 'High absolute profit/unit; elevates modern neighbourhood perception.' },
  dove:       { bg: '#f1f5f9', fg: '#1e3a8a', cap: '#1d4ed8', name: 'DOVE', sub: 'Daily Shine Shampoo', price: 240, unit: '₹70/100ml', margin: 22, role: 'Personal Care', pl: false, note: 'Personal care delivers 22%+ blended margin vs 11% staples.' },
  colgate:    { bg: '#dc2626', fg: '#ffffff', cap: '#ffffff', name: 'COLGATE', sub: 'Strong Teeth 200g', price: 95, unit: '₹47.5/100g', margin: 19, role: 'Routine Replenish', pl: false, note: 'Clean eye-level replenishment SKU in Aisle 3.' },
  surf:       { bg: '#1d4ed8', fg: '#facc15', cap: '#1e40af', name: 'SURF EXCEL', sub: 'Easy Wash 1kg', price: 138, unit: '₹138/kg', margin: 17, role: 'Home Care', pl: false, note: 'Heavy detergent packs anchored on lower steel decks.' },
  kelloggs:   { bg: '#dc2626', fg: '#ffffff', cap: '#b91c1c', name: "KELLOGG'S", sub: 'Corn Flakes 475g', price: 190, unit: '₹40/100g', margin: 21, role: 'Breakfast Zone', pl: false, note: 'Leads straight toward C2 Milk Cooler for seamless pairing.' },
  quaker:     { bg: '#1e3a8a', fg: '#facc15', cap: '#1e3a8a', name: 'QUAKER', sub: 'Rolled Oats 1kg', price: 185, unit: '₹185/kg', margin: 22, role: 'Wellness Growth', pl: false, note: 'High-growth health SKU for young urban households.' },
  realjuice:  { bg: '#f97316', fg: '#ffffff', cap: '#ea580c', name: 'RÉAL JUICE', sub: 'Mixed Fruit 1L', price: 120, unit: '₹120/L', margin: 20, role: 'Breakfast Pairing', pl: false, note: 'Featured on E2 end-cap & Aisle 4 breakfast bay.' },
  dairymilk:  { bg: '#4c1d95', fg: '#fde047', cap: '#4c1d95', name: 'DAIRY MILK', sub: 'Silk Chocolate 60g', price: 80, unit: '₹133/100g', margin: 24, role: 'Queue Impulse', pl: false, note: 'Placed at A2 billing rack to capture 18% of waiting shoppers.' },
  amultaaza:  { bg: '#0284c7', fg: '#ffffff', cap: '#0369a1', name: 'AMUL TAAZA', sub: 'Toned Milk 1L', price: 72, unit: '₹72/L', margin: 8, role: 'Back-Wall Magnet', pl: false, note: 'Back Cold Wall pulls daily milk runs past 130 ft of shelves.' },
  amulgold:   { bg: '#dc2626', fg: '#fef08a', cap: '#b91c1c', name: 'AMUL GOLD', sub: 'Full Cream Milk 1L', price: 80, unit: '₹80/L', margin: 8, role: 'Daily Anchor', pl: false, note: '4°C digital-monitored chiller builds cold-chain trust.' },
  amuldahi:   { bg: '#f8fafc', fg: '#0284c7', cap: '#0284c7', name: 'AMUL MASTI', sub: 'Fresh Dahi 400g', price: 35, unit: '₹8.7/100g', margin: 13, role: 'Dairy Add-On', pl: false, note: 'High daily attach rate beside milk & paneer.' },
  amulbutter: { bg: '#facc15', fg: '#dc2626', cap: '#eab308', name: 'AMUL BUTTER', sub: 'Pasteurised 500g', price: 285, unit: '₹57/100g', margin: 12, role: 'Bakery Adjacency', pl: false, note: 'Steps from B1 Warm Bakery for effortless bread-butter cross-selling.' },
  coke:       { bg: '#b91c1c', fg: '#ffffff', cap: '#dc2626', name: 'COCA-COLA', sub: 'Chilled 750ml PET', price: 40, unit: '₹53/L', margin: 18, role: 'Chilled Refresh', pl: false, note: '3°C backlit LED glass-door cooler maximizes impulse thirst appeal.' },
  thumsup:    { bg: '#1e293b', fg: '#ef4444', cap: '#dc2626', name: 'THUMS UP', sub: 'Strong Fizz 750ml', price: 40, unit: '₹53/L', margin: 18, role: 'Mumbai Favourite', pl: false, note: 'Top carbonated SKU in Mumbai neighbourhood stores.' },
  sprite:     { bg: '#15803d', fg: '#fef08a', cap: '#16a34a', name: 'SPRITE', sub: 'Clear Lemon 750ml', price: 40, unit: '₹53/L', margin: 18, role: 'Summer Driver', pl: false, note: 'Crisp green PET silhouette pops under cool LED cooler strips.' },
  maaza:      { bg: '#ea580c', fg: '#fef08a', cap: '#f97316', name: 'MAAZA', sub: 'Mango Drink 600ml', price: 38, unit: '₹63/L', margin: 19, role: 'Family Refresh', pl: false, note: 'Eye-level family beverage inside Cooler C4.' },
  bisleri:    { bg: '#0d9488', fg: '#ffffff', cap: '#0f766e', name: 'BISLERI', sub: 'Mineral Water 1L', price: 20, unit: '₹20/L', margin: 28, role: 'High Margin', pl: false, note: 'Strong 28% margin on chilled grab-and-go hydration.' },
  kwality:    { bg: '#be185d', fg: '#ffffff', cap: '#9d174d', name: "KWALITY WALL'S", sub: 'Choco Tub 700ml', price: 210, unit: '₹30/100ml', margin: 24, role: 'Weekend Treat', pl: false, note: '-18°C C1 Freezer drives high-margin family dessert baskets.' },
  idbatter:   { bg: '#f8fafc', fg: '#15803d', cap: '#15803d', name: 'iD FRESH', sub: 'Idli Dosa Batter 1kg', price: 95, unit: '₹95/kg', margin: 20, role: 'Open Chiller Hero', pl: false, note: 'Open 5°C C5 grab-and-go chiller removes door friction.' },
  alphonso:   { bg: '#f59e0b', fg: '#451a03', cap: '#15803d', name: 'RATNAGIRI ALPHONSO', sub: '6:30 AM Mandi Batch (6 pcs)', price: 480, unit: '₹80/pc', margin: 27, role: 'Hero Fresh Draw', pl: true, note: '62% of shoppers visit specifically to inspect fresh produce in person.' },
  palak:      { bg: '#15803d', fg: '#ecfdf5', cap: '#166534', name: 'FRESH MANDI GREENS', sub: 'Palak & Coriander Bunch', price: 35, unit: '₹35/bunch', margin: 32, role: 'Daily Trust Hook', pl: true, note: 'CRI 90+ track spots keep greens crisp; 8:30 PM Fresh-Zero markdown cuts shrink.' },
  ladipav:    { bg: '#c27830', fg: '#fffbeb', cap: '#92400e', name: 'MOHALLA BAKERY', sub: 'Warm Ladi Pav (6 pcs)', price: 32, unit: '₹5.3/pc', margin: 30, role: 'Sensory Anchor', pl: true, note: 'Warm 2700K lighting + oak decks drive morning bread & dairy combos.' }
};

export const TOUR_STOPS = {
  entry:    { pos: [17, 5.2, 7.5],    look: [17, 3.5, -10],  toast: 'Stop 1: 6 ft Entry & 200 sq ft Decompression Zone' },
  fresh:    { pos: [18.5, 5.4, -9.5], look: [25.5, 3, -15],  toast: 'Stop 2: F1–F2 Fresh Produce — 62% Visit Trigger' },
  staples:  { pos: [4.1, 4.8, -14.0], look: [1.0, 3.2, -21], toast: 'Stop 3: S1 Staples — Mohalla Select vs National Brands' },
  cold:     { pos: [13.0, 5.0, -28.6],look: [13, 3.5, -32.8],toast: 'Stop 4: C1–C5 Cold Wall — Back-Wall Daily Milk Magnet' },
  billing:  { pos: [11.8, 5.2, -10.2],look: [5.5, 3.0, -6],  toast: 'Stop 5: A1 Dual POS + A4 Rider Dispatch' },
  overview: { pos: [38, 34, 15],      look: [15, 1.5, -19],  toast: "Bird's-Eye Architectural Overview (1,200 sq ft)" }
};

export const SPEC_ZONES = [
  { x: 20,   y: 2.2, z: -5,    title: 'Decompression Zone',      info: '200 sq ft (16.7%) · First 10 ft clear' },
  { x: 5.5,  y: 4.2, z: -6,    title: 'A1 Billing & A4 Dispatch',info: '100 sq ft (8.3%) · 2 POS + Rider Door' },
  { x: 24.5, y: 4.5, z: -14,   title: 'F1–F3 Fresh Pick Zone',   info: '140 sq ft (11.7%) · 62% visit for fresh' },
  { x: 10.5, y: 5.5, z: -20,   title: 'S1 & G1–G3 Aisles',       info: '370 sq ft (30.8%) · 4.5 ft wide' },
  { x: 13,   y: 6.8, z: -31.5, title: 'C1–C5 Cold Wall & B1',    info: '210 sq ft (17.5%) · Daily milk draw' },
  { x: 15,   y: 5.5, z: -37,   title: 'K1–K3 Backroom',          info: '180 sq ft (15.0%) · Cold store & pack' }
];

export const CATALOG = [
  { id: 'mango',  name: 'Alphonso Mangoes',        zone: 'F1', x: 22,   y: 3.3, z: -12.5, color: 0xf59e0b, bk: 'alphonso' },
  { id: 'greens', name: 'Fresh Palak & Coriander', zone: 'F2', x: 27.6, y: 3.0, z: -13.5, color: 0x22c55e, bk: 'palak' },
  { id: 'milk',   name: 'Amul Gold Milk',          zone: 'C2', x: 9,    y: 3.2, z: -31,   color: 0x0284c7, bk: 'amulgold' },
  { id: 'paneer', name: 'Amul Butter & Paneer',    zone: 'C3', x: 13,   y: 3.2, z: -31,   color: 0xeab308, bk: 'amulbutter' },
  { id: 'drink',  name: 'Chilled Coca-Cola',       zone: 'C4', x: 17,   y: 3.2, z: -31,   color: 0xdc2626, bk: 'coke' },
  { id: 'bread',  name: 'Warm Ladi Pav',           zone: 'B1', x: 28,   y: 3.2, z: -29.2, color: 0xd97706, bk: 'ladipav' },
  { id: 'atta',   name: 'Mohalla Chakki Atta',     zone: 'S1', x: 2,    y: 3.0, z: -19,   color: 0x1F5C3A, bk: 'mohalla' },
  { id: 'tea',    name: 'Tata Tea Gold',           zone: 'G1', x: 5.5,  y: 3.0, z: -18,   color: 0xd4a853, bk: 'tatatea' },
  { id: 'maggi',  name: 'Maggi Masala Pack',       zone: 'G2', x: 12.5, y: 3.0, z: -20,   color: 0xeab308, bk: 'maggi' },
  { id: 'oats',   name: 'Quaker Oats',             zone: 'G3', x: 23,   y: 3.0, z: -22.5, color: 0x1e3a8a, bk: 'quaker' }
];

export const MISSIONS = [
  { title: 'Morning Chai & Fresh',   items: ['milk', 'tea', 'bread'] },
  { title: 'Sunday Family Feast',    items: ['mango', 'paneer', 'atta', 'greens'] },
  { title: '8:30 PM Fresh-Zero Drop',items: ['greens', 'drink', 'maggi'] },
  { title: 'Gourmet Breakfast Run',  items: ['oats', 'milk', 'bread', 'mango'] }
];
