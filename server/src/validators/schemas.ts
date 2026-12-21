import { z } from 'zod';

export const phoneSchema = z.string().regex(/^[6-9]\d{9}$/, 'Invalid phone number');
export const emailSchema = z.string().email('Invalid email address');
export const pincodeSchema = z.string().regex(/^\d{6}$/, 'Invalid pincode');
export const languageSchema = z.enum(['ta', 'en']);
export const currencySchema = z.enum(['INR']);

export const moneySchema = z.object({
  amount: z.number().min(0),
  currency: currencySchema.default('INR'),
});

export const addressSchema = z.object({
  type: z.enum(['home', 'work', 'other']).default('home'),
  name: z.string().min(1).max(100),
  phone: phoneSchema,
  line1: z.string().min(1).max(200),
  line2: z.string().max(200).optional(),
  landmark: z.string().max(100).optional(),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
  pincode: pincodeSchema,
  coordinates: z.object({
    lat: z.number(),
    lng: z.number(),
  }).optional(),
  isDefault: z.boolean().default(false),
  createdAt: z.date().optional(),
});

export const productVariantSchema = z.object({
  size: z.string().min(1).max(50),
  weight: z.string().max(50).optional(),
  unit: z.enum(['g', 'kg', 'pcs', 'ml', 'l']),
  price: z.object({
    regular: moneySchema,
    sale: moneySchema.optional(),
    offerId: z.string().optional(),
  }),
  sku: z.string().min(1).max(50),
  barcode: z.string().max(50).optional(),
  stock: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(10),
  isActive: z.boolean().default(true),
});

export const productImageSchema = z.object({
  url: z.string().min(1).max(2048).refine(
    (val) => {
      if (val.startsWith('/') && !val.startsWith('//') && !val.includes('..')) {
        return true;
      }
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Image URL must be a valid http(s) URL or relative path starting with /' }
  ),
  alt: z.string().min(1).max(200),
  isPrimary: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
});

export const packagingOptionSchema = z.object({
  size: z.string().min(1).max(50),
  weightValue: z.number().positive(),
  unit: z.enum(['g', 'kg', 'pcs', 'ml', 'l']),
  price: moneySchema.optional(),
  isActive: z.boolean().default(true),
});

export const validatePackagingSchema = z.object({
  requestedTotalValue: z.number().positive(),
  requestedUnit: z.enum(['g', 'kg', 'pcs', 'ml', 'l']),
  breakdown: z.array(z.object({
    size: z.string().min(1).max(50),
    packetCount: z.number().int().positive(),
  })).min(1),
});

export const createProductSchema = z.object({
  name: z.object({
    ta: z.string().min(1).max(200),
    en: z.string().min(1).max(200),
  }),
  description: z.object({
    ta: z.string().min(1).max(2000),
    en: z.string().min(1).max(2000),
  }),
  category: z.enum(['spices', 'pulses', 'rice', 'flour', 'oil', 'snacks', 'beverages', 'personal-care', 'household', 'special']),
  subCategory: z.string().max(100).optional(),
  brand: z.string().max(100).default('Maharaja Brands'),
  sellingMethod: z.enum(['fixed-pack', 'loose-weight', 'both']).optional(),
  stockUnit: z.enum(['g', 'kg', 'pcs', 'ml', 'l']).optional(),
  packagingOptions: z.array(packagingOptionSchema).optional(),
  variants: z.array(productVariantSchema).min(1),
  images: z.array(productImageSchema).default([]),
  tags: z.array(z.string().max(50)).default([]),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
});

export const updateProductSchema = createProductSchema.partial();

export const loginSchema = z.object({
  phone: phoneSchema,
  otp: z.string().length(6).optional(),
});

export const sendOtpSchema = z.object({
  phone: phoneSchema,
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  email: emailSchema.optional(),
  language: languageSchema.optional(),
}).refine(
  (data) => data.name !== undefined || data.email !== undefined || data.language !== undefined,
  { message: 'At least one profile field must be provided' }
);

export const updateAddressSchema = addressSchema.partial();

export const createCustomerSchema = z.object({
  phone: z.string().min(10).max(20),
  name: z.string().trim().min(1).max(100).optional(),
  email: emailSchema.optional(),
  language: languageSchema.default('ta'),
  address: addressSchema.optional(),
});

export const createOrderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    variantId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    quantity: z.number().int().min(1).max(100),
    packaging: validatePackagingSchema.optional(),
  })).min(1),
  deliveryType: z.enum(['delivery', 'pickup']),
  deliveryAddress: addressSchema.optional(),
  pickupAddress: addressSchema.optional(),
  deliveryInstructions: z.string().max(500).optional(),
  paymentMethod: z.enum(['upi', 'card', 'netbanking', 'wallet', 'cod']),
  razorpayOrderId: z.string().optional(),
});

export const createRazorpayOrderSchema = z.object({
  orderId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  items: z.array(z.object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    variantId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    quantity: z.number().int().min(1).max(100),
    packaging: validatePackagingSchema.optional(),
  })).min(1).optional(),
  receipt: z.string().min(1).max(100).optional(),
  notes: z.record(z.string()).optional(),
}).refine(
  (data) => Boolean(data.orderId) || Boolean(data.items && data.items.length > 0),
  { message: 'Either orderId or items must be provided to calculate payment amount on the server' }
);

export const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string(),
  razorpayPaymentId: z.string(),
  razorpaySignature: z.string(),
});

export const adminLoginSchema = z.object({
  username: z.string().min(3).max(50),
  password: z.string().min(6).max(100),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'pending', 'payment_pending', 'payment_verified', 'customer_contacted', 'address_verified',
    'confirmed', 'preparing', 'ready_for_dispatch', 'dispatched', 'out_for_delivery',
    'delivered', 'completed', 'cancelled', 'refunded', 'failed',
  ]),
  note: z.string().max(500).optional(),
});

export const adminVerifyOrderSchema = z.object({
  action: z.enum(['verify-payment', 'contact-customer', 'verify-address', 'confirm']),
});

export const modificationRequestSchema = z.object({
  message: z.string().trim().min(3).max(1000),
});

export const resolveModificationRequestSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  resolutionNote: z.string().trim().max(500).optional(),
});

export const orderSourceSchema = z.enum(['WEBSITE', 'WHATSAPP', 'PHONE_CALL', 'WALK_IN']);

export const createStaffOrderSchema = z.object({
  source: orderSourceSchema,
  customerId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
  customerPhone: z.string().min(10).max(20).optional(),
  customerName: z.string().trim().min(1).max(100).optional(),
  items: z.array(z.object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    variantId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    quantity: z.number().int().min(1).max(100),
    packaging: validatePackagingSchema.optional(),
  })).min(1),
  deliveryType: z.enum(['delivery', 'pickup']),
  deliveryAddress: addressSchema.optional(),
  pickupAddress: addressSchema.optional(),
  deliveryCharge: z.number().min(0).max(100000).optional(),
  discount: z.number().min(0).max(1000000).optional(),
  deliveryInstructions: z.string().max(500).optional(),
  paymentMethod: z.enum(['upi', 'card', 'netbanking', 'wallet', 'cod']),
  note: z.string().max(500).optional(),
}).refine(
  (data) => Boolean(data.customerId) || Boolean(data.customerPhone),
  { message: 'Either customerId or customerPhone must be provided' }
);

export const updateOrderChargesSchema = z.object({
  deliveryCharge: z.number().min(0).max(100000).optional(),
  discount: z.number().min(0).max(1000000).optional(),
  note: z.string().max(500).optional(),
}).refine(
  (data) => data.deliveryCharge !== undefined || data.discount !== undefined,
  { message: 'At least one of deliveryCharge or discount must be provided' }
);

export const addOrderNoteSchema = z.object({
  text: z.string().trim().min(1).max(1000),
});

export const recordPaymentSchema = z.object({
  method: z.enum(['upi', 'card', 'netbanking', 'wallet', 'cod', 'cash', 'bank_transfer']),
  amount: z.number().positive(),
  reference: z.string().trim().max(120).optional(),
  note: z.string().trim().max(500).optional(),
});

export const editOrderItemsSchema = z.object({
  items: z.array(z.object({
    productId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    variantId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    quantity: z.number().int().min(1).max(100),
    packaging: validatePackagingSchema.optional(),
  })).min(1),
  note: z.string().trim().max(500).optional(),
});

export const deliverySettingsSchema = z.object({
  enabled: z.boolean(),
  charge: moneySchema,
  minimumOrder: moneySchema,
  freeDeliveryAbove: moneySchema.optional(),
  serviceablePincodes: z.array(pincodeSchema).default([]),
  estimatedDays: z.number().int().min(0).max(30).default(1),
  cutoffTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
});

export const pickupSettingsSchema = z.object({
  enabled: z.boolean(),
  address: addressSchema,
  instructions: z.object({
    ta: z.string().min(1).max(500),
    en: z.string().min(1).max(500),
  }),
  hours: z.object({
    open: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
    close: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
  }),
  days: z.array(z.number().int().min(0).max(6)).default([0, 1, 2, 3, 4, 5, 6]),
});

export const shopSettingsSchema = z.object({
  name: z.object({ ta: z.string().min(1).max(100), en: z.string().min(1).max(100) }),
  tagline: z.object({ ta: z.string().min(1).max(200), en: z.string().min(1).max(200) }),
  owner: z.string().min(1).max(100),
  phone: phoneSchema,
  email: emailSchema,
  address: addressSchema,
  gstin: z.string().max(20).optional(),
  pan: z.string().max(20).optional(),
  logo: z.string().url().optional(),
  favicon: z.string().url().optional(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  currency: currencySchema,
  language: languageSchema,
  timezone: z.string().default('Asia/Kolkata'),
  delivery: deliverySettingsSchema,
  pickup: pickupSettingsSchema,
  maintenanceMode: z.boolean(),
  maintenanceMessage: z.object({ ta: z.string().min(1).max(500), en: z.string().min(1).max(500) }),
});

export const offerSchema = z.object({
  name: z.object({ ta: z.string().min(1).max(100), en: z.string().min(1).max(100) }),
  description: z.object({ ta: z.string().min(1).max(500), en: z.string().min(1).max(500) }),
  type: z.enum(['percentage', 'fixed', 'bogo', 'bundle']),
  value: z.number().min(0),
  applicableProducts: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).default([]),
  applicableCategories: z.array(z.enum(['spices', 'pulses', 'rice', 'flour', 'oil', 'snacks', 'beverages', 'personal-care', 'household', 'special'])).default([]),
  minOrderAmount: moneySchema.optional(),
  maxDiscount: moneySchema.optional(),
  startDate: z.date(),
  endDate: z.date(),
  usageLimit: z.number().int().min(1).optional(),
  isActive: z.boolean().default(true),
  code: z.string().max(50).optional(),
});

export const couponSchema = z.object({
  code: z.string().min(3).max(50).toUpperCase(),
  name: z.object({ ta: z.string().min(1).max(100), en: z.string().min(1).max(100) }),
  description: z.object({ ta: z.string().min(1).max(500), en: z.string().min(1).max(500) }),
  type: z.enum(['percentage', 'fixed']),
  value: z.number().min(0),
  minOrderAmount: moneySchema.optional(),
  maxDiscount: moneySchema.optional(),
  applicableProducts: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/)).default([]),
  applicableCategories: z.array(z.enum(['spices', 'pulses', 'rice', 'flour', 'oil', 'snacks', 'beverages', 'personal-care', 'household', 'special'])).default([]),
  usageLimit: z.number().int().min(1),
  userLimit: z.number().int().min(1).default(1),
  startDate: z.date(),
  endDate: z.date(),
  isActive: z.boolean().default(true),
});

export const searchFiltersSchema = z.object({
  query: z.string().max(200).optional(),
  category: z.enum(['spices', 'pulses', 'rice', 'flour', 'oil', 'snacks', 'beverages', 'personal-care', 'household', 'special']).optional(),
  subCategory: z.string().max(100).optional(),
  minPrice: z.number().min(0).optional(),
  maxPrice: z.number().min(0).optional(),
  inStock: z.boolean().optional(),
  tags: z.array(z.string().max(50)).optional(),
  sortBy: z.enum(['name', 'price', 'newest', 'popular', 'rating']).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
});

export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
});

export const aiChatSchema = z.object({
  message: z.string().min(1).max(2000),
  language: languageSchema.default('ta'),
  sessionId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
});