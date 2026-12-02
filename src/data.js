// Jai Home Needs — 151, Sathy Rd, Valliampalayam Pirivu, Coimbatore 641035
// Catalog is a demo: categories reflect what reviewers mention (grocery, kitchen
// items, fancy items, home needs). Prices are indicative, not the shop's live rates.

export const STORE = {
  name: 'Jai Home Needs',
  ta: 'ஜெய் ஹோம் நீட்ஸ்',
  address: '151, Sathy Road, Valliampalayam Pirivu',
  city: 'Kurumbapalayam, Coimbatore 641035',
  phone: '099433 04929',
  tel: '+919943304929',
  rating: 4.2,
  reviews: 295,
  opens: 8, // assumed opening hour
  closes: 21,
}

export const AREAS = [
  { id: 'kurumbapalayam', name: 'Kurumbapalayam', km: 0.6, eta: 18 },
  { id: 'valliampalayam', name: 'Valliampalayam', km: 1.1, eta: 22 },
  { id: 'sskulam', name: 'SS Kulam', km: 1.8, eta: 25 },
  { id: 'kovilpalayam', name: 'Kovilpalayam', km: 3.2, eta: 32 },
  { id: 'keeranatham', name: 'Keeranatham', km: 4.0, eta: 35 },
  { id: 'saravanampatti', name: 'Saravanampatti', km: 5.5, eta: 40 },
]

export const AISLES = [
  { id: 'fresh', no: '01', name: 'Daily fresh', ta: 'பால் & தயிர்' },
  { id: 'staples', no: '02', name: 'Rice, atta & dal', ta: 'அரிசி & பருப்பு' },
  { id: 'masala', no: '03', name: 'Masala & spices', ta: 'மசாலா' },
  { id: 'oil', no: '04', name: 'Oil & ghee', ta: 'எண்ணெய் & நெய்' },
  { id: 'snacks', no: '05', name: 'Snacks & biscuits', ta: 'தின்பண்டம்' },
  { id: 'drinks', no: '06', name: 'Coffee, tea & drinks', ta: 'காபி & டீ' },
  { id: 'kitchen', no: '07', name: 'Kitchen & cookware', ta: 'சமையலறை' },
  { id: 'clean', no: '08', name: 'Cleaning & home care', ta: 'சுத்தம்' },
  { id: 'bath', no: '09', name: 'Bath & personal care', ta: 'குளியல்' },
  { id: 'pooja', no: '10', name: 'Pooja needs', ta: 'பூஜை பொருட்கள்' },
  { id: 'fancy', no: '11', name: 'Fancy & gifts', ta: 'ஃபேன்சி' },
  { id: 'storage', no: '12', name: 'Storage & plastic', ta: 'பாத்திரங்கள்' },
]

// [aisle, brand, name, size, mrp, price, pack, color, tag?, tamil keywords?]
const RAW = [
  ['fresh', 'Aavin', 'Toned milk', '500 ml', 22, 22, 'pouch', '#2f6db5', 'Fresh 6 AM', 'பால்'],
  ['fresh', 'Aavin', 'Full cream milk', '500 ml', 30, 30, 'pouch', '#e07a1f', null, 'பால்'],
  ['fresh', 'Aavin', 'Curd', '500 g', 35, 33, 'jar', '#3a7bc8', null, 'தயிர்'],
  ['fresh', 'Arokya', 'Thick curd', '400 g', 40, 38, 'jar', '#1f8a4c', null, 'தயிர்'],
  ['fresh', 'Milky Mist', 'Fresh paneer', '200 g', 95, 89, 'box', '#0a5aa8'],
  ['fresh', 'Amul', 'Butter', '100 g', 58, 56, 'box', '#f1c232'],
  ['fresh', 'Modern', 'Milk bread', '400 g', 45, 42, 'pouch', '#c8432b', null, 'ரொட்டி'],
  ['fresh', 'Farm', 'Country eggs', '6 nos', 60, 54, 'tray', '#c7a27a', 'Local farm', 'முட்டை'],

  ['staples', 'Jai Select', 'Ponni boiled rice', '5 kg', 360, 329, 'sack', '#c9a46a', 'Bestseller', 'அரிசி'],
  ['staples', 'Jai Select', 'Idli rice', '1 kg', 62, 58, 'sack', '#b98d55', null, 'இட்லி அரிசி'],
  ['staples', 'Aashirvaad', 'Whole wheat atta', '1 kg', 68, 63, 'pouch', '#8a5a2b', null, 'கோதுமை'],
  ['staples', 'Jai Select', 'Toor dal', '1 kg', 168, 154, 'pouch', '#e2b23a', null, 'துவரம் பருப்பு'],
  ['staples', 'Jai Select', 'Urad dal, whole', '500 g', 92, 86, 'pouch', '#4a4a3f', null, 'உளுந்து'],
  ['staples', 'Anil', 'Bombay rava', '500 g', 42, 39, 'pouch', '#d64a2a', null, 'ரவை'],
  ['staples', 'Jai Select', 'Sugar', '1 kg', 48, 46, 'pouch', '#e9e1cf', null, 'சர்க்கரை'],
  ['staples', 'Tata', 'Iodised salt', '1 kg', 30, 28, 'pouch', '#1f5fae', null, 'உப்பு'],

  ['masala', 'Sakthi', 'Sambar powder', '200 g', 82, 76, 'box', '#c62a1d', 'Bestseller', 'சாம்பார்'],
  ['masala', 'Sakthi', 'Chicken masala', '100 g', 52, 48, 'box', '#9c1b2a'],
  ['masala', 'Aachi', 'Chilli powder', '250 g', 98, 92, 'pouch', '#d1361f', null, 'மிளகாய்'],
  ['masala', 'Aachi', 'Turmeric powder', '100 g', 34, 32, 'pouch', '#e5a91a', null, 'மஞ்சள்'],
  ['masala', 'MTR', 'Rasam powder', '100 g', 70, 66, 'box', '#2b6a3a', null, 'ரசம்'],
  ['masala', 'Jai Select', 'Mustard seeds', '100 g', 22, 20, 'pouch', '#3d2a1e', null, 'கடுகு'],

  ['oil', 'Gold Winner', 'Sunflower oil', '1 L', 168, 152, 'pouch', '#f2c418', null, 'எண்ணெய்'],
  ['oil', 'Idhayam', 'Gingelly oil', '1 L', 420, 389, 'bottle', '#b8202a', null, 'நல்லெண்ணெய்'],
  ['oil', 'VVD', 'Coconut oil', '500 ml', 165, 149, 'bottle', '#2e8b57', null, 'தேங்காய் எண்ணெய்'],
  ['oil', 'Jai Select', 'Wood-pressed groundnut oil', '1 L', 290, 265, 'can', '#7a5a2a', 'Chekku', 'கடலை எண்ணெய்'],
  ['oil', 'Aavin', 'Ghee', '500 ml', 340, 330, 'jar', '#d9a521', null, 'நெய்'],

  ['snacks', 'Britannia', 'Good Day cashew', '200 g', 40, 38, 'box', '#e6a01e'],
  ['snacks', 'Parle', 'Parle-G', '250 g', 25, 25, 'box', '#f0c419'],
  ['snacks', 'Sunfeast', 'Dark Fantasy', '75 g', 40, 38, 'box', '#3b2216'],
  ['snacks', "Haldiram's", 'Aloo bhujia', '200 g', 60, 55, 'pouch', '#e3262a'],
  ['snacks', 'Jai Kitchen', 'Kai murukku', '250 g', 90, 80, 'pouch', '#c88a2a', 'Made here', 'முறுக்கு'],
  ['snacks', 'Jai Kitchen', 'Kara boondi', '200 g', 60, 54, 'pouch', '#b5481e', null, 'பூந்தி'],

  ['drinks', "Narasu's", 'Filter coffee powder', '500 g', 290, 270, 'pouch', '#5a2a1a', 'Bestseller', 'காபி'],
  ['drinks', 'Bru', 'Instant coffee', '100 g', 210, 199, 'jar', '#7a2e1f', null, 'காபி'],
  ['drinks', '3 Roses', 'Tea dust', '500 g', 285, 268, 'box', '#b5302a', null, 'டீ'],
  ['drinks', 'Boost', 'Health drink', '500 g', 285, 275, 'jar', '#d05a1e'],
  ['drinks', 'Horlicks', 'Classic malt', '500 g', 290, 279, 'jar', '#1d4f91'],
  ['drinks', 'Bovonto', 'Grape soda', '600 ml', 40, 40, 'bottle', '#8b1a3a'],

  ['kitchen', 'Prestige', 'Popular pressure cooker', '3 L', 2195, 1749, 'cooker', '#9aa1a8', '20% off', 'குக்கர்'],
  ['kitchen', 'Prestige', 'Omega Deluxe fry pan', '24 cm', 1495, 1145, 'pan', '#2a2a2a'],
  ['kitchen', 'Pigeon', 'Non-stick kadai', '24 cm', 1299, 899, 'kadai', '#7c2d24', null, 'கடாய்'],
  ['kitchen', 'Butterfly', 'Non-stick dosa tawa', '28 cm', 1150, 849, 'tawa', '#1e1e1e', null, 'தோசை கல்'],
  ['kitchen', 'Jai Select', 'Steel tumbler set', 'Set of 6', 480, 399, 'tumblers', '#b9bec4', null, 'டம்ளர்'],
  ['kitchen', 'Jai Select', 'Idli stand, 4 plates', '16 idlis', 650, 549, 'tin', '#aeb4ba', null, 'இட்லி'],
  ['kitchen', 'Milton', 'Thermosteel flask', '1 L', 1290, 999, 'bottle', '#8c949c'],

  ['clean', 'Vim', 'Dishwash bar', '300 g × 3', 75, 69, 'bar', '#2f8a2f'],
  ['clean', 'Surf Excel', 'Easy wash powder', '1 kg', 140, 132, 'pouch', '#2350a0'],
  ['clean', 'Harpic', 'Toilet cleaner', '500 ml', 112, 104, 'bottle', '#2a4fb0'],
  ['clean', 'Lizol', 'Floor cleaner, citrus', '975 ml', 235, 219, 'bottle', '#e9b81c'],
  ['clean', 'Gala', 'Spin mop', '1 set', 1499, 1099, 'tin', '#2b7fc4'],
  ['clean', 'Jai Select', 'Grass broom', '1 pc', 120, 95, 'sticks', '#9b7a3c', null, 'துடைப்பம்'],

  ['bath', 'Medimix', 'Ayurvedic soap', '125 g × 3', 165, 149, 'bar', '#2e7d32', null, 'சோப்பு'],
  ['bath', 'Hamam', 'Neem & tulsi soap', '100 g × 4', 180, 166, 'bar', '#6aa84f', null, 'சோப்பு'],
  ['bath', 'Colgate', 'Strong teeth paste', '200 g', 118, 109, 'tube', '#d0021b'],
  ['bath', 'Parachute', 'Coconut hair oil', '250 ml', 120, 112, 'bottle', '#1f7a3c'],
  ['bath', 'Clinic Plus', 'Strong & long shampoo', '340 ml', 230, 215, 'bottle', '#d75a92'],
  ['bath', 'Vicco', 'Turmeric cream', '70 g', 145, 138, 'tube', '#e6b31e'],

  ['pooja', 'Cycle', '3-in-1 agarbatti', '1 box', 50, 48, 'sticks', '#1c5e9e', null, 'ஊதுபத்தி'],
  ['pooja', 'Jai Select', 'Camphor tablets', '50 g', 75, 68, 'jar', '#ece8dc', null, 'கற்பூரம்'],
  ['pooja', 'Jai Select', 'Kumkum', '100 g', 40, 36, 'jar', '#b0182b', null, 'குங்குமம்'],
  ['pooja', 'Jai Select', 'Deepam oil', '1 L', 180, 159, 'bottle', '#c98a19', null, 'விளக்கு எண்ணெய்'],
  ['pooja', 'Jai Select', 'Cotton wicks', '100 nos', 30, 25, 'box', '#e8dccb', null, 'திரி'],

  ['fancy', 'Jai Fancy', 'Glass bangles', '1 dozen', 120, 99, 'rings', '#a3195b', null, 'வளையல்'],
  ['fancy', 'Jai Fancy', 'Hair clip set', '12 pcs', 99, 79, 'box', '#e26d8f'],
  ['fancy', 'Jai Fancy', 'Kolam stencil set', '6 pcs', 150, 120, 'box', '#d3462b', 'Margazhi', 'கோலம்'],
  ['fancy', 'Jai Fancy', 'Wooden photo frame', '5 × 7 in', 249, 199, 'box', '#8b5a2b'],
  ['fancy', 'Jai Fancy', 'Return gift pouch', 'Pack of 10', 300, 240, 'pouch', '#c2185b'],

  ['storage', 'Cello', 'Checkers container set', '1.2 L × 3', 499, 399, 'jar', '#e94b3c'],
  ['storage', 'Milton', 'Kool water jug', '2.5 L', 499, 429, 'jar', '#2b8fd6'],
  ['storage', 'Signoraware', '3-tier lunch box', '1 set', 650, 549, 'tin', '#6c3fa0'],
  ['storage', 'Jai Select', 'Plastic bucket', '16 L', 249, 199, 'tin', '#1e88e5', null, 'வாளி'],
]

export const PRODUCTS = RAW.map(([aisle, brand, name, size, mrp, price, pack, color, tag, ta], i) => ({
  id: `p${i + 1}`, aisle, brand, name, size, mrp, price, pack, color, tag: tag || null, ta: ta || '',
}))

export const BY_ID = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]))

export const DEALS = [
  { id: 'd1', kicker: 'Cookware week', title: 'Up to 30% off cookers, pans and tawas', note: 'Prestige, Pigeon and Butterfly in aisle 07', color: '#0081a7', ink: '#ffffff', aisle: 'kitchen' },
  { id: 'd2', kicker: 'Monthly list', title: '₹50 off bills over ₹1,500', note: 'Applied at billing, no code needed', color: '#a5561c', ink: '#fffdf8', aisle: 'staples' },
  { id: 'd3', kicker: 'Made at Jai Kitchen', title: 'Fresh murukku and boondi, packed this morning', note: 'Aisle 05, while it lasts', color: '#ecd3a3', ink: '#13303a', aisle: 'snacks' },
  { id: 'd4', kicker: 'Margazhi', title: 'Kolam stencils and deepam oil', note: 'Aisle 10 and 11', color: '#00607d', ink: '#ecd3a3', aisle: 'fancy' },
]

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN')
