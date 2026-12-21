const bcrypt = require('bcrypt');
const { validateProductInput } = require('../validators/product_validator');

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const DEMO_SELLER = {
  id: 'demo-seller',
  name: 'Demo Seller',
  email: 'seller@example.com',
  password: 'Seller123!'
};

const CATALOG = [
  // Electronics
  {
    title: 'Wireless Noise-Cancelling Headphones',
    category: 'Electronics',
    price: '129.99',
    stock: 18,
    description: 'Over-ear Bluetooth headphones with adaptive noise cancellation and 30-hour battery life.',
    offer: { discount_percentage: 20, days: 10 }
  },
  {
    title: 'Mechanical Keyboard',
    category: 'Electronics',
    price: '89.50',
    stock: 12,
    description: 'Compact hot-swappable mechanical keyboard with tactile switches and white backlight.',
    offer: { sale_price: '74.99', days: 5 }
  },
  {
    title: 'Portable Bluetooth Speaker',
    category: 'Electronics',
    price: '59.99',
    stock: 25,
    description: 'Water-resistant portable speaker with rich bass and 12 hours of playback.'
  },
  {
    title: 'Smart Fitness Watch',
    category: 'Electronics',
    price: '149.00',
    stock: 9,
    description: 'Fitness watch with heart-rate tracking, sleep insights and built-in GPS.',
    offer: { discount_percentage: 15, days: 14 }
  },
  {
    title: 'USB-C Docking Station',
    category: 'Electronics',
    price: '79.99',
    stock: 14,
    description: 'Eight-in-one USB-C hub with HDMI, Ethernet, card readers and fast charging.'
  },
  {
    title: '27-inch QHD Monitor',
    category: 'Electronics',
    price: '279.99',
    stock: 7,
    description: 'Slim-bezel 27-inch QHD display with 75 Hz refresh rate and adjustable stand.'
  },
  {
    title: 'Compact Mirrorless Camera',
    category: 'Electronics',
    price: '599.00',
    stock: 4,
    description: 'Lightweight mirrorless camera with 24 MP sensor and 4K video recording.'
  },
  {
    title: 'Fast-Charging Power Bank',
    category: 'Electronics',
    price: '39.95',
    stock: 40,
    description: '20,000 mAh power bank with dual USB-C ports and pass-through charging.',
    offer: { discount_percentage: 10, schedule: 'expired' }
  },
  {
    title: 'Noise-Isolating Earbuds',
    category: 'Electronics',
    price: '49.99',
    stock: 0,
    description: 'Wired earbuds with replaceable silicone tips and in-line microphone.'
  },
  {
    title: 'Smart Home Hub',
    category: 'Electronics',
    price: '109.00',
    stock: 11,
    description: 'Central smart home controller compatible with Wi-Fi, Zigbee and Bluetooth devices.',
    offer: { discount_percentage: 20, schedule: 'upcoming' }
  },

  // Home & Kitchen
  {
    title: 'Ceramic Pour-Over Coffee Set',
    category: 'Home & Kitchen',
    price: '44.00',
    stock: 16,
    description: 'Hand-glazed ceramic dripper and carafe set for slow, balanced pour-over coffee.'
  },
  {
    title: 'Cast Iron Skillet 12-inch',
    category: 'Home & Kitchen',
    price: '54.95',
    stock: 20,
    description: 'Pre-seasoned cast iron skillet for stovetop, oven and campfire cooking.'
  },
  {
    title: 'Bamboo Cutting Board Set',
    category: 'Home & Kitchen',
    price: '29.99',
    stock: 32,
    description: 'Three durable bamboo cutting boards with non-slip edges and easy-grip handles.'
  },
  {
    title: 'Stainless Steel French Press',
    category: 'Home & Kitchen',
    price: '34.50',
    stock: 15,
    description: 'Double-walled 1-liter French press that keeps coffee hot for longer.'
  },
  {
    title: 'Linen Throw Blanket',
    category: 'Home & Kitchen',
    price: '68.00',
    stock: 10,
    description: 'Breathable stonewashed linen throw blanket that softens with every wash.',
    offer: { discount_percentage: 25, days: 7 }
  },
  {
    title: 'Aromatherapy Essential Oil Diffuser',
    category: 'Home & Kitchen',
    price: '42.99',
    stock: 22,
    description: 'Ultrasonic diffuser with warm ambient light and automatic shut-off.'
  },
  {
    title: 'Insulated Travel Mug',
    category: 'Home & Kitchen',
    price: '26.95',
    stock: 35,
    description: 'Leak-resistant 16 oz stainless steel mug keeps drinks hot for six hours.'
  },
  {
    title: 'Table Lamp with Warm LED',
    category: 'Home & Kitchen',
    price: '58.00',
    stock: 8,
    description: 'Minimalist bedside lamp with touch dimmer and warm, eye-friendly LED bulb.'
  },
  {
    title: 'Vacuum Storage Bags (8-pack)',
    category: 'Home & Kitchen',
    price: '23.99',
    stock: 0,
    description: 'Reusable vacuum-seal bags for clothes, bedding and seasonal storage.'
  },
  {
    title: 'Non-Stick Baking Sheet Set',
    category: 'Home & Kitchen',
    price: '31.50',
    stock: 19,
    description: 'Set of three heavy-gauge baking sheets with a scratch-resistant coating.'
  },

  // Fashion
  {
    title: 'Organic Cotton Hoodie',
    category: 'Fashion',
    price: '64.00',
    stock: 24,
    description: 'Relaxed-fit organic cotton hoodie with brushed fleece interior and kangaroo pocket.',
    offer: { sale_price: '49.99', days: 6 }
  },
  {
    title: 'Classic Denim Jacket',
    category: 'Fashion',
    price: '89.00',
    stock: 13,
    description: 'Mid-wash denim jacket with a timeless cut and sturdy metal buttons.'
  },
  {
    title: 'Merino Wool Beanie',
    category: 'Fashion',
    price: '28.00',
    stock: 30,
    description: 'Soft, breathable merino wool beanie for cool mornings and winter walks.'
  },
  {
    title: 'Everyday Canvas Tote',
    category: 'Fashion',
    price: '22.50',
    stock: 45,
    description: 'Roomy cotton canvas tote with reinforced handles and an inner pocket.'
  },
  {
    title: 'Leather Minimalist Wallet',
    category: 'Fashion',
    price: '45.00',
    stock: 17,
    description: 'Slim full-grain leather wallet with six card slots and a cash sleeve.'
  },
  {
    title: 'Relaxed-Fit Linen Shirt',
    category: 'Fashion',
    price: '52.00',
    stock: 12,
    description: 'Airy long-sleeve linen shirt with a relaxed collar and natural button finish.',
    offer: { discount_percentage: 15, days: 9 }
  },
  {
    title: 'Trail Running Sneakers',
    category: 'Fashion',
    price: '119.99',
    stock: 9,
    description: 'Grippy trail sneakers with cushioned midsoles and breathable mesh uppers.'
  },
  {
    title: 'Polarized Aviator Sunglasses',
    category: 'Fashion',
    price: '79.00',
    stock: 0,
    description: 'Classic aviator sunglasses with polarized UV400 lenses and metal frames.'
  },

  // Sports & Outdoors
  {
    title: 'Non-Slip Yoga Mat',
    category: 'Sports & Outdoors',
    price: '39.99',
    stock: 28,
    description: 'Extra-thick eco-friendly yoga mat with alignment lines and carrying strap.',
    offer: { discount_percentage: 20, days: 12 }
  },
  {
    title: 'Adjustable Dumbbell Set',
    category: 'Sports & Outdoors',
    price: '189.00',
    stock: 6,
    description: 'Space-saving adjustable dumbbells ranging from 5 to 52 pounds each.'
  },
  {
    title: 'Insulated Water Bottle 1L',
    category: 'Sports & Outdoors',
    price: '32.00',
    stock: 50,
    description: 'Double-walled stainless steel bottle keeps drinks cold for 24 hours.'
  },
  {
    title: 'Lightweight Camping Hammock',
    category: 'Sports & Outdoors',
    price: '49.50',
    stock: 14,
    description: 'Parachute nylon hammock with tree straps and stuff sack for easy packing.'
  },
  {
    title: '30L Hiking Backpack',
    category: 'Sports & Outdoors',
    price: '94.99',
    stock: 10,
    description: 'Ventilated hiking pack with hydration sleeve and rain cover.',
    offer: { sale_price: '79.99', days: 8 }
  },
  {
    title: 'Resistance Band Kit',
    category: 'Sports & Outdoors',
    price: '24.99',
    stock: 38,
    description: 'Five levels of latex resistance bands with handles, anchors and guide.'
  },
  {
    title: 'Folding Trekking Poles',
    category: 'Sports & Outdoors',
    price: '42.00',
    stock: 11,
    description: 'Lightweight folding trekking poles with cork grips and adjustable wrist straps.'
  },

  // Books
  {
    title: 'The Quiet Startup (Hardcover)',
    category: 'Books',
    price: '27.99',
    stock: 21,
    description: 'Practical stories and lessons from founders who built calm, profitable businesses.'
  },
  {
    title: 'Lessons in Focus',
    category: 'Books',
    price: '18.50',
    stock: 26,
    description: 'A short guide to deep work, deliberate practice and protecting your attention.',
    offer: { discount_percentage: 10, days: 15 }
  },
  {
    title: 'A Field Guide to Slow Living',
    category: 'Books',
    price: '22.00',
    stock: 15,
    description: 'Essays and rituals for a more intentional, unhurried everyday life.'
  },
  {
    title: "The Home Cook's Notebook",
    category: 'Books',
    price: '34.95',
    stock: 9,
    description: 'Seasonal recipes, kitchen notes and blank pages for your own favourites.'
  },
  {
    title: 'Atlas of Small Adventures',
    category: 'Books',
    price: '39.50',
    stock: 14,
    description: 'Illustrated weekend getaways, walking routes and roadside curiosities.'
  },

  // Beauty
  {
    title: 'Vitamin C Brightening Serum',
    category: 'Beauty',
    price: '36.00',
    stock: 27,
    description: 'Lightweight daily serum with vitamin C and hyaluronic acid for a fresh glow.',
    offer: { sale_price: '28.80', days: 4 }
  },
  {
    title: 'Hydrating Clay Face Mask',
    category: 'Beauty',
    price: '24.50',
    stock: 33,
    description: 'Gentle kaolin clay mask with aloe and glycerin for a soft, clean finish.'
  },
  {
    title: 'Shea Butter Hand Cream Trio',
    category: 'Beauty',
    price: '19.99',
    stock: 41,
    description: 'Three pocket-sized hand creams with shea butter and light botanical scents.'
  },
  {
    title: 'Argan Oil Hair Treatment',
    category: 'Beauty',
    price: '27.75',
    stock: 18,
    description: 'Leave-in argan oil treatment that tames frizz and adds shine without weight.'
  },
  {
    title: 'Mineral Sunscreen SPF 50',
    category: 'Beauty',
    price: '29.99',
    stock: 0,
    description: 'Fragrance-free mineral sunscreen with broad-spectrum SPF 50 protection.'
  },

  // Toys
  {
    title: 'Wooden Building Blocks',
    category: 'Toys',
    price: '39.00',
    stock: 17,
    description: 'Sixty sanded hardwood blocks in natural colors for open-ended building play.',
    offer: { discount_percentage: 20, days: 11 }
  },
  {
    title: 'STEM Robot Kit',
    category: 'Toys',
    price: '69.99',
    stock: 12,
    description: 'Build-and-code robot kit with sensors, motors and a beginner-friendly app.'
  },
  {
    title: 'Plush Wildlife Set',
    category: 'Toys',
    price: '34.50',
    stock: 23,
    description: 'Set of five soft plush animals with embroidered details and recycled fill.'
  },
  {
    title: 'Family Board Game',
    category: 'Toys',
    price: '44.99',
    stock: 15,
    description: 'Fast-paced tile-laying board game for two to five players aged eight and up.',
    offer: { sale_price: '35.99', days: 6 }
  },
  {
    title: 'Watercolor Art Set',
    category: 'Toys',
    price: '28.00',
    stock: 20,
    description: 'Travel watercolor palette with twelve pans, two brushes and a sketchbook.'
  }
];

function buildOfferRaw(offer, nowMs) {
  if (!offer) return undefined;
  const raw = {};
  if (offer.sale_price !== undefined) raw.sale_price = offer.sale_price;
  if (offer.discount_percentage !== undefined) raw.discount_percentage = offer.discount_percentage;

  if (offer.schedule === 'upcoming') {
    raw.start_time = new Date(nowMs + 2 * DAY).toISOString();
    raw.end_time = new Date(nowMs + 10 * DAY).toISOString();
  } else if (offer.schedule === 'expired') {
    raw.start_time = new Date(nowMs - 10 * DAY).toISOString();
    raw.end_time = new Date(nowMs - 2 * DAY).toISOString();
  } else {
    raw.start_time = new Date(nowMs - DAY).toISOString();
    raw.end_time = new Date(nowMs + (offer.days || 7) * DAY).toISOString();
  }
  return raw;
}

function buildSeedProduct(definition, index, { sellerId, nowMs }) {
  const id = `seed-${String(index + 1).padStart(3, '0')}`;
  const { errors, data } = validateProductInput({
    title: definition.title,
    description: definition.description,
    category: definition.category,
    price: definition.price,
    stock_quantity: definition.stock,
    images: [`https://picsum.photos/seed/storefront-${String(index + 1).padStart(2, '0')}/600/450`],
    offer: buildOfferRaw(definition.offer, nowMs)
  });

  if (Object.keys(errors).length > 0) {
    throw new Error(`Invalid seed product ${id} (${definition.title}): ${JSON.stringify(errors)}`);
  }

  // Stagger creation times so the seeded listing order stays stable newest-first.
  const timestamp = new Date(nowMs - index * 60 * 1000).toISOString();
  return Object.assign({
    id,
    seller_id: sellerId,
    status: 'active',
    version: 1,
    removed_at: null,
    created_at: timestamp,
    updated_at: timestamp
  }, data);
}

async function seedDemoSeller(store, options = {}) {
  const email = options.email || DEMO_SELLER.email;
  const existing = await store.User.findOne({ where: { email } });
  if (existing) return existing;

  return store.User.create({
    id: options.id || DEMO_SELLER.id,
    name: options.name || DEMO_SELLER.name,
    email,
    password_hash: await bcrypt.hash(options.password || DEMO_SELLER.password, 10),
    role: 'seller',
    email_verified: true
  });
}

async function seedStore(store, options = {}) {
  const nowMs = options.nowMs !== undefined ? options.nowMs : store.now();
  const seller = options.skipSeller
    ? null
    : await seedDemoSeller(store, options.seller || {});
  const sellerId = options.sellerId || (seller && seller.id) || DEMO_SELLER.id;

  let added = 0;
  CATALOG.forEach((definition, index) => {
    const id = `seed-${String(index + 1).padStart(3, '0')}`;
    if (store.products.some((product) => product.id === id)) return;
    store.products.push(buildSeedProduct(definition, index, { sellerId, nowMs }));
    added += 1;
  });

  return { added, total: store.products.length, sellerId };
}

module.exports = {
  CATALOG,
  DEMO_SELLER,
  seedStore,
  seedDemoSeller
};
