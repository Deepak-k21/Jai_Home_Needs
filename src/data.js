// Jai Home Needs: shop settings. Everything the owner may want to change is here.
// Products, prices and stock are changed on the /admin page, not here.

export const STORE = {
  name: 'Jai Home Needs',
  ta: 'ஜெய் ஹோம் நீட்ஸ்',
  address: '151, Sathy Road, Valliampalayam Pirivu',
  city: 'Kurumbapalayam, Coimbatore 641035',
  phone: '099433 04929',
  tel: '+919943304929',
  rating: 4.2,
  reviews: 295,
  opens: 8, // 24-hour clock
  closes: 21,
}

// Paste the shop's UPI ID between the quotes, e.g. 'shopname@okaxis'.
// The QR code is a picture: save it as src/assets/payment/upi-qr.png (or .jpg).
export const PAYMENT = {
  upiId: '',
  payee: 'Jai Home Needs',
}

// Delivery charge rules, in rupees.
export const RULES = { freeOver: 299, delivery: 25, bigBillOver: 1500, bigBillOff: 50, bag: 10 }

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

export const DEALS = [
  { id: 'd1', kicker: 'Cookware', title: 'Cookers, pans and tawas below MRP', note: 'Prestige, Pigeon and Butterfly in aisle 07', color: '#0081a7', ink: '#ffffff', aisle: 'kitchen' },
  { id: 'd2', kicker: 'Monthly list', title: `₹${RULES.bigBillOff} off bills of ₹${RULES.bigBillOver.toLocaleString('en-IN')} or more`, note: 'Applied at billing, no code needed', color: '#a5561c', ink: '#fffdf8', aisle: 'staples' },
  { id: 'd3', kicker: 'Snack shelf', title: 'Murukku, boondi and tea-time biscuits', note: 'All in aisle 05', color: '#ecd3a3', ink: '#13303a', aisle: 'snacks' },
  { id: 'd4', kicker: 'Pooja & kolam', title: 'Kolam stencils and deepam oil', note: 'Aisles 10 and 11', color: '#00607d', ink: '#ecd3a3', aisle: 'fancy' },
]

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN')

export const openNow = (d = new Date()) => d.getHours() >= STORE.opens && d.getHours() < STORE.closes
export const hour12 = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`

export const isUpi = (pay) => pay === 'upi-scan' || pay === 'upi-id'
export const payLabel = (pay, mode) => ({
  'upi-scan': 'UPI scan', 'upi-id': 'UPI ID', card: 'Card at counter',
}[pay] || (mode === 'pickup' ? 'Cash at counter' : 'Cash on delivery'))
