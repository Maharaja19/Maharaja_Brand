import { ShopSettings, ProductCategory, Language, Currency } from './types';

export const SUPPORTED_LANGUAGES: Language[] = ['ta', 'en'];

export const DEFAULT_LANGUAGE: Language = 'ta';

export const SUPPORTED_CURRENCIES: Currency[] = ['INR'];

export const DEFAULT_CURRENCY: Currency = 'INR';

export const PRODUCT_CATEGORIES: Record<ProductCategory, { name: Record<Language, string>; description: Record<Language, string>; sortOrder: number }> = {
  spices: {
    name: { ta: 'மளிகைப் பொருட்கள்', en: 'Spices' },
    description: { ta: 'தூய்மையான மசாலா பொருட்கள்', en: 'Pure spice products' },
    sortOrder: 1,
  },
  pulses: {
    name: { ta: 'பருப்பு வகைகள்', en: 'Pulses & Lentils' },
    description: { ta: 'உயர் தர பருப்புகள்', en: 'High quality pulses' },
    sortOrder: 2,
  },
  rice: {
    name: { ta: 'அரிசி வகைகள்', en: 'Rice Varieties' },
    description: { ta: 'தூய்மையான அரிசி', en: 'Pure rice varieties' },
    sortOrder: 3,
  },
  flour: {
    name: { ta: 'மாவு வகைகள்', en: 'Flour & Atta' },
    description: { ta: 'சுத்த மாவு பொருட்கள்', en: 'Pure flour products' },
    sortOrder: 4,
  },
  oil: {
    name: { ta: 'எண்ணெய் வகைகள்', en: 'Oils' },
    description: { ta: 'இயற்கை எண்ணெய்கள்', en: 'Natural oils' },
    sortOrder: 5,
  },
  snacks: {
    name: { ta: 'தீனிகள்', en: 'Snacks' },
    description: { ta: 'சுவையான தீனிகள்', en: 'Tasty snacks' },
    sortOrder: 6,
  },
  beverages: {
    name: { ta: 'பானங்கள்', en: 'Beverages' },
    description: { ta: 'தண்ணீரூறுகள்', en: 'Refreshing beverages' },
    sortOrder: 7,
  },
  'personal-care': {
    name: { ta: 'தனிம ישרவ் மற்றும் சுகாதாரம்', en: 'Personal Care' },
    description: { ta: 'தனிப்பட்ட பராமரிப்பு', en: 'Personal care products' },
    sortOrder: 8,
  },
  household: {
    name: { ta: 'வீட்டு பொருட்கள்', en: 'Household' },
    description: { ta: 'வீட்டுக்கு தேவையானவை', en: 'Household essentials' },
    sortOrder: 9,
  },
  special: {
    name: { ta: 'விசேஷ பொருட்கள்', en: 'Special Items' },
    description: { ta: 'விசேஷ தேர்வுகள்', en: 'Special selections' },
    sortOrder: 10,
  },
};

export const ORDER_STATUS_LABELS: Record<string, Record<Language, string>> = {
  pending: { ta: 'தேவைப்படுத்தப்பட்டது', en: 'Pending' },
  payment_pending: { ta: 'கட்டணம் انتظارத்தில்', en: 'Payment Pending' },
  payment_verified: { ta: 'கட்டணம் சரிபார்க்கப்பட்டது', en: 'Payment Verified' },
  customer_contacted: { ta: 'வாடிக்கையாளர் தொடர்பு கொள்ளப்பட்டது', en: 'Customer Contacted' },
  address_verified: { ta: 'முகவரி சரிபார்க்கப்பட்டது', en: 'Address Verified' },
  confirmed: { ta: 'உறுதி செய்யப்பட்டது', en: 'Confirmed' },
  preparing: { ta: 'தயாராகுகிறது', en: 'Preparing' },
  ready_for_dispatch: { ta: 'அனுப்பத்திற்கு தயார்', en: 'Ready for Dispatch' },
  dispatched: { ta: 'அனுப்பப்பட்டது', en: 'Dispatched' },
  out_for_delivery: { ta: 'விநியோகத்தில்', en: 'Out for Delivery' },
  delivered: { ta: 'வசதி செய்யப்பட்டது', en: 'Delivered' },
  completed: { ta: 'முடிந்தது', en: 'Completed' },
  cancelled: { ta: 'ரத்து செய்யப்பட்டது', en: 'Cancelled' },
  refunded: { ta: 'திரும்பி வைக்கப்பட்டது', en: 'Refunded' },
  failed: { ta: 'தவறியது', en: 'Failed' },
};

export const PAYMENT_STATUS_LABELS: Record<string, Record<Language, string>> = {
  pending: { ta: 'நிலநாட்டம்', en: 'Pending' },
  processing: { ta: 'செயலாக்கப்படுகிறது', en: 'Processing' },
  completed: { ta: 'முடிந்தது', en: 'Completed' },
  failed: { ta: 'தவறியது', en: 'Failed' },
  refunded: { ta: 'திரும்பி வைக்கப்பட்டது', en: 'Refunded' },
  cancelled: { ta: 'ரத்து செய்யப்பட்டது', en: 'Cancelled' },
};

export const PAYMENT_METHOD_LABELS: Record<string, Record<Language, string>> = {
  upi: { ta: 'UPI', en: 'UPI' },
  card: { ta: 'அட்டை', en: 'Card' },
  netbanking: { ta: 'நெற்றுல் வங்கி', en: 'Net Banking' },
  wallet: { ta: 'பூசை', en: 'Wallet' },
  cod: { ta: 'காசு பணம் ஏற்று', en: 'Cash on Delivery' },
};

export const DEFAULT_SHOP_SETTINGS: Omit<ShopSettings, 'razorpay' | 'cloudinary' | 'gemini'> = {
  name: { ta: 'மகாராஜா பிராண்ட்', en: 'Maharaja Brands' },
  tagline: { ta: 'தரமான மளிகை & பலசரக்கு', en: 'Quality Spices & Groceries' },
  owner: 'M.முருகலெட்சுமி',
  phone: '9486611573',
  email: 'n.murugakumar11573@gmail.com',
  address: {
    type: 'work',
    name: 'மகாராஜா பிராண்ட்',
    phone: '9486611573',
    line1: 'Door No: 2/49, West Street',
    line2: 'JJ Nagar',
    city: 'Udangudi',
    state: 'Tamil Nadu',
    pincode: '628203',
    isDefault: true,
    createdAt: new Date(),
  },
  gstin: '',
  pan: '',
  logo: '/shop-logo.png',
  favicon: '/favicon.ico',
  primaryColor: '#7a122e',
  secondaryColor: '#054e45',
  currency: 'INR',
  language: 'ta',
  timezone: 'Asia/Kolkata',
  delivery: {
    enabled: true,
    charge: { amount: 0, currency: 'INR' },
    minimumOrder: { amount: 0, currency: 'INR' },
    freeDeliveryAbove: { amount: 500, currency: 'INR' },
    serviceablePincodes: ['628203', '628201', '628202', '628204', '628205'],
    estimatedDays: 1,
    cutoffTime: '18:00',
  },
  pickup: {
    enabled: true,
    address: {
      type: 'work',
      name: 'மகாராஜா பிராண்ட்',
      phone: '9486611573',
      line1: 'Door No: 2/49, West Street',
      line2: 'JJ Nagar',
      city: 'Udangudi',
      state: 'Tamil Nadu',
      pincode: '628203',
      isDefault: true,
      createdAt: new Date(),
    },
    instructions: {
      ta: 'கடையில் நேரடியாக வாங்குங்கள்',
      en: 'Collect directly from shop',
    },
    hours: { open: '08:00', close: '21:00' },
    days: [0, 1, 2, 3, 4, 5, 6],
  },
  maintenanceMode: false,
  maintenanceMessage: {
    ta: 'நிர்வாகம் நடவடிக்கைகளில் இருப்பதால் தற்காலிகமாக மூடியுள்ளது',
    en: 'Temporarily closed for maintenance',
  },
};

export const UNITS = ['g', 'kg', 'pcs', 'ml', 'l'] as const;

export const ORDER_STATUSES = [
  'pending',
  'payment_pending',
  'payment_verified',
  'customer_contacted',
  'address_verified',
  'confirmed',
  'preparing',
  'ready_for_dispatch',
  'dispatched',
  'out_for_delivery',
  'delivered',
  'completed',
  'cancelled',
  'refunded',
  'failed',
] as const;

export const PAYMENT_STATUSES = [
  'pending',
  'processing',
  'completed',
  'failed',
  'refunded',
  'cancelled',
] as const;

export const ADMIN_ROLES = ['super-admin', 'admin', 'manager', 'staff'] as const;

export const PERMISSIONS: string[] = [
  'products:read',
  'products:write',
  'products:delete',
  'orders:read',
  'orders:write',
  'orders:verify-payment',
  'orders:contact-customer',
  'orders:verify-address',
  'orders:confirm',
  'orders:dispatch',
  'orders:deliver',
  'orders:cancel',
  'inventory:read',
  'inventory:write',
  'users:read',
  'users:write',
  'settings:read',
  'settings:write',
  'reports:read',
  'analytics:read',
];

export const ROLE_PERMISSIONS: Record<string, string[]> = {
  'super-admin': PERMISSIONS,
  admin: [
    'products:read',
    'products:write',
    'products:delete',
    'orders:read',
    'orders:write',
    'orders:verify-payment',
    'orders:contact-customer',
    'orders:verify-address',
    'orders:confirm',
    'orders:dispatch',
    'orders:deliver',
    'orders:cancel',
    'inventory:read',
    'inventory:write',
    'users:read',
    'users:write',
    'settings:read',
    'settings:write',
    'reports:read',
    'analytics:read',
  ],
  manager: [
    'products:read',
    'products:write',
    'orders:read',
    'orders:write',
    'orders:verify-payment',
    'orders:contact-customer',
    'orders:verify-address',
    'orders:confirm',
    'orders:dispatch',
    'orders:deliver',
    'inventory:read',
    'inventory:write',
    'users:read',
    'reports:read',
    'analytics:read',
  ],
  staff: [
    'products:read',
    'orders:read',
    'orders:contact-customer',
    'orders:verify-address',
    'orders:dispatch',
    'orders:deliver',
    'inventory:read',
  ],
};

export const DEFAULT_PRODUCTS = [
  {
    tamilName: 'பொட்டுக்கடலை',
    englishName: 'Pottukadalai / Fried Gram',
    category: 'pulses' as ProductCategory,
    description: 'உயர்தரமான வறுத்த பொட்டுக்கடலை. சட்னி, மிக்சர் மற்றும் மாலை நேர சுவையான நொறுக்குத் தீனிகளுக்கு ஏற்றது.',
    variants: [
      { size: '50 g', price: 10, unit: 'g' as const },
      { size: '100 g', price: 20, unit: 'g' as const },
      { size: '200 g', price: 40, unit: 'g' as const },
      { size: '500 g', price: 100, unit: 'g' as const },
    ],
    image: 'pottukadalai.jpg',
    stock: 100,
  },
  {
    tamilName: 'சீரகம்',
    englishName: 'Seeragam / Cumin Seeds',
    category: 'spices' as ProductCategory,
    description: 'தூய்மையான இயற்கை நறுமணமும் செரிமான நன்மைகளும் நிறைந்த முதல் தர முழு சீரகம்.',
    variants: [
      { size: '50 g', price: 28, unit: 'g' as const },
      { size: '100 g', price: 56, unit: 'g' as const },
      { size: '250 g', price: 140, unit: 'g' as const },
    ],
    image: 'seeragam.jpg',
    stock: 100,
  },
  {
    tamilName: 'சோம்பு',
    englishName: 'Sombu / Fennel Seeds',
    category: 'spices' as ProductCategory,
    description: 'இனிய மணமும் தூய பசும் நிறமும் கொண்ட சமையல் சோம்பு. பிரியாணி மற்றும் மசாலா சமையலுக்கு ஏற்றது.',
    variants: [
      { size: '50 g', price: 20, unit: 'g' as const },
      { size: '100 g', price: 40, unit: 'g' as const },
      { size: '250 g', price: 100, unit: 'g' as const },
    ],
    image: 'sombu.jpg',
    stock: 100,
  },
  {
    tamilName: 'கடுகு',
    englishName: 'Kadugu / Mustard Seeds',
    category: 'spices' as ProductCategory,
    description: 'பாரம்பரிய தாளிப்பிற்கு உகந்த சுத்தமான உருண்டை கருங்கடுகு விதைகள்.',
    variants: [
      { size: '50 g', price: 10, unit: 'g' as const },
      { size: '100 g', price: 20, unit: 'g' as const },
      { size: '250 g', price: 50, unit: 'g' as const },
    ],
    image: 'kadugu.jpg',
    stock: 100,
  },
  {
    tamilName: 'மிளகு',
    englishName: 'Milagu / Black Pepper',
    category: 'spices' as ProductCategory,
    description: 'வீரியமும் சுவையும் மிகுந்த முழு கருப்பு மிளகு. ரசம், பொங்கல் மற்றும் காரசாரமான சமையலுக்கு சிறந்தது.',
    variants: [
      { size: '50 g', price: 65, unit: 'g' as const },
      { size: '100 g', price: 125, unit: 'g' as const },
    ],
    image: 'milagu.jpg',
    stock: 100,
  },
  {
    tamilName: 'வெந்தயம்',
    englishName: 'Vendhayam / Fenugreek Seeds',
    category: 'special' as ProductCategory,
    description: 'உயர்தர பாரம்பரிய சுத்தமான வெந்தயம். ஆரோக்கியமும் மருத்துவக் குணமும் நிறைந்தது.',
    variants: [
      { size: '50 g', price: 10, unit: 'g' as const },
      { size: '100 g', price: 20, unit: 'g' as const },
      { size: '250 g', price: 50, unit: 'g' as const },
    ],
    image: 'vendhayam.jpg',
    stock: 100,
  },
];

export const PAGINATION_DEFAULTS = {
  page: 1,
  limit: 20,
  maxLimit: 100,
};

export const CACHE_TTL = {
  products: 300,
  categories: 600,
  settings: 300,
  user: 60,
} as const;

export const RATE_LIMITS = {
  auth: { windowMs: 15 * 60 * 1000, max: 10 },
  api: { windowMs: 60 * 1000, max: 100 },
  search: { windowMs: 60 * 1000, max: 30 },
  payment: { windowMs: 60 * 1000, max: 10 },
} as const;