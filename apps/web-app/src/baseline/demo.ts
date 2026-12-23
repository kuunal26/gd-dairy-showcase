export interface RoleTab {
  id: string;
  title: string;
  tabs: string[];
}

export const categories = [
  { name: 'Fresh Milk', icon: 'droplet' },
  { name: 'Dairy Products', icon: 'package' },
  { name: 'Sweets', icon: 'gift' },
  { name: 'Fruits & Vegetables', icon: 'sun' },
  { name: 'Garden Care', icon: 'feather' }
];

// The prices below are the ones the app was built with. The live price list published from the admin panel
// (Products & prices) is laid over them while the app runs (lib/liveCatalog.ts): `price`, `unit`, `variants` and
// `available` then change. Do not put a price inside a description: it would go stale.
export interface ProductVariant {
  unit: string;
  price: number;
  /** false once the admin has switched this pack off (it keeps its place so carts and links still line up). */
  available?: boolean;
}

export interface DemoProduct {
  id: number;
  name: string;
  category: string;
  price: number;
  unit: string;
  description: string;
  image: string;
  variants?: ProductVariant[];
  /** false once the admin has taken the product off sale. */
  available?: boolean;
}

const rawProducts: readonly [string, string, number, string, string, string, ProductVariant[]?][] = [
  [
    'Cow Milk',
    'Fresh Milk',
    73,
    '1 Litre',
    'Fresh pasteurized cow milk for your morning tea or breakfast.',
    '/products/cow-milk.webp',
    [
      { unit: '1 Litre', price: 73 },
      { unit: '500 mL', price: 37 }
    ]
  ],
  [
    'Buffalo Milk',
    'Fresh Milk',
    85,
    '1 Litre',
    'Rich, creamy buffalo milk for everyday use.',
    '/products/buffalo-milk.webp',
    [
      { unit: '1 Litre', price: 85 },
      { unit: '500 mL', price: 43 }
    ]
  ],
  [
    'Cultured Cow Ghee',
    'Dairy Products',
    699,
    '1 kg',
    'Aromatic dairy cow ghee for everyday cooking and nutrition.',
    '/products/cow-ghee.webp',
    [
      { unit: '1 kg', price: 699 },
      { unit: '500 g', price: 350 },
      { unit: '250 g', price: 175 }
    ]
  ],
  ['Butter', 'Dairy Products', 83, '100 g', 'Creamy butter for toast, snacks and cooking.', '/products/butter.webp'],
  [
    'Paneer',
    'Dairy Products',
    128,
    '250 g',
    'Soft fresh paneer for curries and snacks.',
    '/products/paneer.webp',
    [
      { unit: '250 g', price: 128 },
      { unit: '500 g', price: 255 }
    ]
  ],
  [
    'Curd',
    'Dairy Products',
    150,
    '1 kg',
    'Smooth farm-fresh set curd.',
    '/products/curd.webp',
    [
      { unit: '1 kg', price: 150 },
      { unit: '400 g', price: 60 }
    ]
  ],
  ['Buttermilk', 'Dairy Products', 20, '200 mL', 'Light and refreshing chilled buttermilk.', '/products/buttermilk.webp'],
  ['Shrikhand', 'Sweets', 90, '250 g', 'Creamy sweetened yogurt.', '/products/shrikhand.webp'],
  ['Aamrakhand', 'Sweets', 90, '250 g', 'Mango-flavoured shrikhand.', '/products/amrakhand.webp'],
  ['Basundi', 'Sweets', 100, '250 mL', 'Traditional thickened sweet milk.', '/products/basundi.webp'],
  ['Seasonal Fruit Box', 'Fruits & Vegetables', 139, '1 kg', 'A rotating selection of seasonal fruits.', '/products/fruits-veggies.webp'],
  ['Leafy Greens', 'Fruits & Vegetables', 25, '1 bunch', 'Fresh seasonal leafy greens.', '/products/fruits-veggies.webp'],
  ['Mixed Vegetables', 'Fruits & Vegetables', 65, '500 g', 'A selection of vegetables for daily cooking.', '/products/fruits-veggies.webp'],
  ['Vermicompost', 'Garden Care', 70, '1 kg', 'Organic soil enrichment for home gardens.', '/products/garden.svg'],
  ['Organic Manure', 'Garden Care', 60, '1 kg', 'An organic amendment for garden soil.', '/products/garden.svg'],
  ['Potting Mix', 'Garden Care', 110, '2 kg', 'A ready-to-use mix for potted plants.', '/products/garden.svg'],
  [
    'Desi Cow Milk',
    'Fresh Milk',
    100,
    '1 Litre',
    'Fresh nutritious A2 milk from desi cows.',
    '/products/desi-cow-milk.webp',
    [
      { unit: '1 Litre', price: 100 },
      { unit: '500 mL', price: 50 }
    ]
  ],
  [
    'Cultured Buffalo Ghee',
    'Dairy Products',
    849,
    '1 kg',
    'Rich buffalo milk ghee prepared traditionally.',
    // New file name, not a replaced file: browsers keep a product picture for 7 days.
    '/products/buffalo-ghee-v2.webp',
    [
      { unit: '1 kg', price: 849 },
      { unit: '500 g', price: 425 },
      { unit: '250 g', price: 215 }
    ]
  ],
  [
    'Cultured Desi Cow Ghee',
    'Dairy Products',
    1500,
    '500 g',
    'Pure traditional Bilona Desi Cow Ghee.',
    '/products/desi-cow-ghee.webp',
    [
      { unit: '500 g', price: 1500 },
      { unit: '1 kg', price: 3000 },
      { unit: '250 g', price: 750 }
    ]
  ],
  ['Lassi', 'Dairy Products', 40, '250 mL', 'Chilled traditional lassi.', '/products/buttermilk.webp'],
  ['Khawa', 'Dairy Products', 105, '200 g', 'Reduced milk solids for traditional sweets.', '/products/khava.webp']
];

export const products: DemoProduct[] = rawProducts.map(([name, category, price, unit, description, image, variants], id) => ({
  id,
  name,
  category,
  price,
  unit,
  description,
  image,
  variants
}));

// Cart keys: the product id, plus 1000 per pack-size step, so each size is priced as shown.
export const cartKey = (productId: number, variantIdx = 0) => variantIdx * 1000 + productId;

/** False when the product, or the pack this cart key points at, is off sale (or does not exist). */
export const isCartKeyAvailable = (key: number) => {
  const product = products[key % 1000];
  if (!product || product.available === false) return false;
  const pack = Math.floor(key / 1000);
  return pack === 0 || (!!product.variants?.[pack] && product.variants[pack].available !== false);
};

export const cartLines = (cart: Record<number, number>) =>
  Object.entries(cart)
    .map(([raw, quantity]) => {
      const key = Number(raw);
      const product = products[key % 1000];
      const variant = product.variants?.[Math.floor(key / 1000)];
      return {
        ...product,
        key,
        unit: variant?.unit ?? product.unit,
        price: variant?.price ?? product.price,
        quantity,
      };
    })
    .filter((line) => line.quantity > 0 && isCartKeyAvailable(line.key))
    .sort((a, b) => a.id - b.id || a.key - b.key);

export const productByName = (name: string): DemoProduct | undefined =>
  products.find((item) => item.name.toLowerCase() === name.toLowerCase()) ||
  products.find((item) => item.name.toLowerCase().includes(name.toLowerCase())) ||
  products[0];

export const rupees = (value: number) => '₹' + Number(value || 0).toLocaleString('en-IN');
