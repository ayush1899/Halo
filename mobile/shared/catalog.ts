import type { CategoryId, Order, Payment, Product, Role, Shop } from "../../web/lib/types";

export type City = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  aliases: string[];
  areas: string[];
};

export type MenuItem = { name: string; price: number; blurb: string };

export type Category = {
  id: CategoryId;
  label: string;
  tint: string;
  ink: string;
  blurb: string;
  names: string[];
  menu: MenuItem[];
};

export const CITIES: City[] = [
  { id: "bengaluru", name: "Bengaluru", lat: 12.9716, lng: 77.5946, aliases: ["bengaluru", "bangalore"], areas: ["Indiranagar", "Koramangala", "Jayanagar", "Malleshwaram"] },
  { id: "mumbai", name: "Mumbai", lat: 19.076, lng: 72.8777, aliases: ["mumbai", "bombay"], areas: ["Bandra", "Andheri", "Dadar", "Colaba"] },
  { id: "delhi", name: "Delhi", lat: 28.6139, lng: 77.209, aliases: ["delhi", "new delhi"], areas: ["Hauz Khas", "Karol Bagh", "Saket", "Chanakyapuri"] },
  { id: "hyderabad", name: "Hyderabad", lat: 17.385, lng: 78.4867, aliases: ["hyderabad"], areas: ["Banjara Hills", "Jubilee Hills", "Gachibowli", "Abids"] },
  { id: "pune", name: "Pune", lat: 18.5204, lng: 73.8567, aliases: ["pune"], areas: ["Kothrud", "Koregaon Park", "Deccan", "Viman Nagar"] },
  { id: "chennai", name: "Chennai", lat: 13.0827, lng: 80.2707, aliases: ["chennai", "madras"], areas: ["Adyar", "T Nagar", "Besant Nagar", "Mylapore"] },
  { id: "jaipur", name: "Jaipur", lat: 26.9124, lng: 75.7873, aliases: ["jaipur"], areas: ["C Scheme", "Malviya Nagar", "Vaishali Nagar", "Bani Park"] },
  { id: "kolkata", name: "Kolkata", lat: 22.5726, lng: 88.3639, aliases: ["kolkata", "calcutta"], areas: ["Park Street", "Ballygunge", "Salt Lake", "Alipore"] },
];

export const COVERS: Record<CategoryId, string> = {
  food: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1400&q=70",
  books: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1400&q=70",
  gifts: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1400&q=70",
  stationery: "https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=1400&q=70",
  grocery: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1400&q=70",
  pharmacy: "https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=1400&q=70",
  flowers: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=1400&q=70",
  bakery: "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1400&q=70",
};

export const CATEGORIES: Category[] = [
  {
    id: "food",
    label: "Food",
    tint: "#F6D6C8",
    ink: "#8A3418",
    blurb: "A small kitchen cooking to order.",
    names: ["Saffron & Rye", "Copper Pot", "Night Market", "Tiffin Room", "Salt & Citrus", "The Gentle Oven", "Second Bowl", "Kiln Table"],
    menu: [
      { name: "Wood-fired margherita", price: 349, blurb: "San Marzano, fior di latte, basil" },
      { name: "Charred chilli paneer", price: 289, blurb: "Sesame, spring onion, house chilli oil" },
      { name: "Slow dal and rice", price: 240, blurb: "Tempered tadka, ghee, lime" },
      { name: "Jaggery cold brew", price: 180, blurb: "Twelve-hour brew, orange peel" },
    ],
  },
  {
    id: "books",
    label: "Books",
    tint: "#E4D7C5",
    ink: "#5C4630",
    blurb: "New titles and well-kept secondhand copies.",
    names: ["Chapter House", "Margin Notes", "Quiet Stack", "Paper Lantern Books", "The Last Shelf", "Folio & Co", "Binding Time", "Open Paragraph"],
    menu: [
      { name: "The city in the evening", price: 499, blurb: "Essays on streets after dark" },
      { name: "A pocket atlas of trees", price: 650, blurb: "Field drawings and short notes" },
      { name: "Kitchen Hindi", price: 399, blurb: "Recipes with the words beside them" },
      { name: "Paperback mystery set", price: 720, blurb: "Three slim novels, one sitting each" },
    ],
  },
  {
    id: "gifts",
    label: "Gifts",
    tint: "#F3D5D0",
    ink: "#8C3A42",
    blurb: "Wrapped and ready the same day.",
    names: ["Little Ribbon", "Wrapped Twice", "The Good Parcel", "Keepsake", "Soft Occasion", "Gilded Thing", "Near & Dear", "Sunday Parcel"],
    menu: [
      { name: "Hand-thrown cup", price: 890, blurb: "Speckled clay, one of a small batch" },
      { name: "Cotton scarf", price: 740, blurb: "Woven check, gift-folded" },
      { name: "Brass key dish", price: 560, blurb: "For the table by the door" },
      { name: "Letter-pressed card set", price: 320, blurb: "Eight cards, envelopes included" },
    ],
  },
  {
    id: "stationery",
    label: "Stationery",
    tint: "#D9E2F2",
    ink: "#2A4068",
    blurb: "Paper, pens, and the good notebooks.",
    names: ["Ink & Ivory", "Desk Season", "Plain Notebook", "The Pencil Room", "Margin Supply", "Cream Paper", "Slow Stationery", "Line & Loop"],
    menu: [
      { name: "A5 layflat notebook", price: 420, blurb: "Cream paper, stitched binding" },
      { name: "Graphite pencil pair", price: 160, blurb: "Soft lead, cedar body" },
      { name: "Ink bottle, black", price: 380, blurb: "Slow-drying, fountain-pen safe" },
      { name: "Desk blotter", price: 540, blurb: "Leatherette, warm brown" },
    ],
  },
  {
    id: "grocery",
    label: "Grocery",
    tint: "#DCE8D4",
    ink: "#2E5328",
    blurb: "Daily staples from the neighbourhood.",
    names: ["Daily Crate", "Neighbour Basket", "Green List", "The Pantry Step", "Fresh Count", "Kitchen Run", "Sprout & Co", "Market Bag"],
    menu: [
      { name: "Sonamasuri rice, 1kg", price: 145, blurb: "Aged, for the everyday pot" },
      { name: "Cold-pressed groundnut oil", price: 280, blurb: "500 ml, nutty and clean" },
      { name: "Filter coffee, 200g", price: 220, blurb: "Light on chicory" },
      { name: "Jaggery block", price: 90, blurb: "Small batch, not too dark" },
    ],
  },
  {
    id: "pharmacy",
    label: "Pharmacy",
    tint: "#D5EEEA",
    ink: "#0E5C56",
    blurb: "Everyday essentials, packed with care.",
    names: ["Care Counter", "Little Clinic", "Well Kept", "North Cross Pharmacy", "Gentle Dose", "The White Shelf", "Nearcare", "Mint Street Pharmacy"],
    menu: [
      { name: "Digital thermometer", price: 249, blurb: "Fast read, with a case" },
      { name: "Daily vitamin strip", price: 180, blurb: "Ten tablets" },
      { name: "Soothing balm", price: 120, blurb: "For dry hands" },
      { name: "Oral rehydration", price: 40, blurb: "One sachet" },
    ],
  },
  {
    id: "flowers",
    label: "Flowers",
    tint: "#F8E0EA",
    ink: "#8A3A5A",
    blurb: "Stems cut this morning.",
    names: ["Petal Lane", "Stem & String", "Morning Bunch", "The Flower Window", "Bloom Courier", "Soft Stems", "Vase No. 4", "Field Note Flowers"],
    menu: [
      { name: "Monsoon bunch", price: 650, blurb: "Tuberoses and a little greenery" },
      { name: "Three-stem tie", price: 280, blurb: "Tied simply, no plastic wrap" },
      { name: "Desk vase", price: 480, blurb: "Short glass, ready for water" },
      { name: "Petal box", price: 900, blurb: "A low arrangement that travels" },
    ],
  },
  {
    id: "bakery",
    label: "Bakery",
    tint: "#F6E6C8",
    ink: "#7A5414",
    blurb: "Bread out of the oven in batches.",
    names: ["Warm Crumb", "Second Proof", "Butter Lane", "The Early Loaf", "Sugar Window", "Oven Hour", "Milk Bread Co", "Golden Tray"],
    menu: [
      { name: "Milk bread loaf", price: 90, blurb: "Soft crumb, baked at dawn" },
      { name: "Burnt basque slice", price: 160, blurb: "One slice, keep it cool" },
      { name: "Almond croissant", price: 140, blurb: "Laminated this morning" },
      { name: "Jaggery cookie twin", price: 110, blurb: "Two cookies, a little salt" },
    ],
  },
];

export function categoryById(id: CategoryId) {
  return CATEGORIES.find((category) => category.id === id) ?? CATEGORIES[0];
}

export function cityById(id: string) {
  return CITIES.find((city) => city.id === id) ?? null;
}

export function buildWorld(): { shops: Shop[]; products: Product[] } {
  const shops: Shop[] = [];
  const products: Product[] = [];

  CITIES.forEach((city, cityIndex) => {
    CATEGORIES.forEach((category, catIndex) => {
      const angle = (catIndex / CATEGORIES.length) * Math.PI * 2;
      const radius = 0.018 + (cityIndex % 3) * 0.004;
      const id = `shop_${city.id}_${category.id}`;
      const closed = (cityIndex + catIndex) % 7 === 0 && !(cityIndex === 0 && catIndex === 0);
      shops.push({
        id,
        name: category.names[cityIndex % category.names.length],
        category: category.id,
        cityId: city.id,
        area: city.areas[catIndex % city.areas.length],
        lat: city.lat + Math.sin(angle) * radius,
        lng: city.lng + Math.cos(angle) * radius * 1.15,
        rating: Math.round((4.4 + ((cityIndex + catIndex) % 5) * 0.1) * 10) / 10,
        reviews: 120 + cityIndex * 40 + catIndex * 17,
        etaMin: 18 + catIndex * 3 + (cityIndex % 4) * 2,
        fee: [29, 25, 35, 19, 25, 15, 39, 29][catIndex],
        open: !closed,
        blurb: `${category.blurb} Serving ${city.areas[catIndex % city.areas.length]}, ${city.name}.`,
        vendorId: catIndex === 0 ? demoIds("vendor", city.id).id : `vendor_${city.id}_${category.id}`,
        image: COVERS[category.id],
      });
      category.menu.forEach((item, index) => {
        products.push({
          id: `${id}_${index}`,
          shopId: id,
          name: item.name,
          price: item.price,
          blurb: item.blurb,
          available: true,
          image: COVERS[category.id],
        });
      });
    });
  });

  return { shops, products };
}

export type DemoProfile = {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone?: string;
  address?: {
    label: string;
    line: string;
    area: string;
    city: string;
    landmark: string;
    phone: string;
  };
  shopId?: string;
  vehicle?: string;
  online?: boolean;
  cityId?: string;
};

const demoNames: Record<Exclude<Role, "admin">, string[]> = {
  customer: ["Aanya Shah", "Meera Iyer", "Kabir Mehta", "Ishita Rao", "Arjun Nair", "Nila Krishnan", "Aarav Sharma", "Riya Sen"],
  vendor: ["Rohit Menon", "Ananya Desai", "Vikram Sethi", "Sana Reddy", "Dev Kulkarni", "Kavya Iyer", "Mihir Joshi", "Mousumi Das"],
  rider: ["Imran Qureshi", "Rohan Patil", "Adil Khan", "Sandeep Rao", "Nikhil Pawar", "Arun Kumar", "Manish Yadav", "Sourav Das"],
};

const defaultEmails: Record<Role, string> = {
  customer: "aanya@halo.app",
  vendor: "rohit@halo.app",
  rider: "imran@halo.app",
  admin: "leela@halo.app",
};

export function demoIds(role: Role, cityId: string) {
  const suffix = cityId === "bengaluru" ? "" : `_${cityId}`;
  if (role === "admin") return { id: "u_admin", email: defaultEmails.admin };
  const stem = role === "customer" ? "u_customer" : role === "vendor" ? "u_vendor" : "u_rider";
  const emailStem = role === "customer" ? "aanya" : role === "vendor" ? "rohit" : "imran";
  return {
    id: `${stem}${suffix}`,
    email: cityId === "bengaluru" ? defaultEmails[role] : `${emailStem}.${cityId}@halo.app`,
  };
}

export function demoCredentials(role: Role, cityId = "bengaluru") {
  const city = cityById(cityId) ?? CITIES[0];
  return {
    email: demoIds(role, city.id).email,
    password: "halo123",
    cityId: city.id,
  };
}

export function buildDemoProfiles(): DemoProfile[] {
  const profiles: DemoProfile[] = [];
  CITIES.forEach((city, index) => {
    const area = city.areas[0];
    const customer = demoIds("customer", city.id);
    const vendor = demoIds("vendor", city.id);
    const rider = demoIds("rider", city.id);
    const phone = `987654${String(3210 + index).padStart(4, "0")}`;
    profiles.push(
      {
        id: customer.id,
        role: "customer",
        name: demoNames.customer[index],
        email: customer.email,
        phone,
        cityId: city.id,
        address: { label: "Home", line: `14, ${index + 2}th Cross, ${index + 10}th Main`, area, city: city.name, landmark: `Near ${area} Market`, phone },
      },
      {
        id: vendor.id,
        role: "vendor",
        name: demoNames.vendor[index],
        email: vendor.email,
        cityId: city.id,
        shopId: `shop_${city.id}_food`,
      },
      {
        id: rider.id,
        role: "rider",
        name: demoNames.rider[index],
        email: rider.email,
        phone: `998877${String(6655 + index).padStart(4, "0")}`,
        vehicle: index % 2 ? "Bike" : "Scooter",
        online: true,
        cityId: city.id,
      },
    );
  });
  profiles.push({ id: "u_admin", role: "admin", name: "Leela Iyer", email: defaultEmails.admin });
  return profiles;
}

export function demoProfileFor(role: Role, cityId = "bengaluru") {
  const city = cityById(cityId) ?? CITIES[0];
  return buildDemoProfiles().find((profile) => profile.role === role && (role === "admin" || profile.cityId === city.id)) ?? null;
}

function stamp(minutesAgo: number) {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

export function buildDemoOrders(shops: Shop[], products: Product[], profiles = buildDemoProfiles()): Order[] {
  const orders: Order[] = [];
  CITIES.forEach((city, cityIndex) => {
    const shop = shops.find((item) => item.id === `shop_${city.id}_food`);
    const customer = profiles.find((item) => item.role === "customer" && item.cityId === city.id);
    const rider = profiles.find((item) => item.role === "rider" && item.cityId === city.id);
    if (!shop || !customer || !customer.address || !rider) return;
    const address = customer.address;
    const menu = products.filter((item) => item.shopId === shop.id);
    const seedOrders: Array<{ status: Order["status"]; index: number; minutesAgo: number; riderId?: string }> = [
      { status: "placed", index: 0, minutesAgo: 8 },
      { status: "ready", index: 1, minutesAgo: 18 },
      { status: "on_the_way", index: 2, minutesAgo: 14, riderId: rider.id },
      { status: "delivered", index: 3, minutesAgo: 50, riderId: rider.id },
    ];
    seedOrders.forEach((seed, orderIndex) => {
      const product = menu[seed.index];
      if (!product) return;
      const subtotal = product.price;
      const fee = shop.fee;
      const platform = 9;
      const serial = 1842 + cityIndex * 4 + orderIndex;
      const createdAt = stamp(seed.minutesAgo);
      orders.push({
        id: `ord_demo_${city.id}_${seed.status}`,
        code: `HL-${serial}`,
        customerId: customer.id,
        customerName: customer.name,
        shopId: shop.id,
        ...(seed.riderId ? { riderId: seed.riderId, riderName: rider.name } : {}),
        items: [{ productId: product.id, name: product.name, price: product.price, qty: orderIndex === 2 ? 2 : 1 }],
        address,
        payment: (["upi", "cash", "card", "upi"] as Payment[])[orderIndex],
        status: seed.status,
        subtotal: subtotal * (orderIndex === 2 ? 2 : 1),
        fee,
        platform,
        total: subtotal * (orderIndex === 2 ? 2 : 1) + fee + platform,
        createdAt,
        updatedAt: createdAt,
        note: orderIndex === 0 ? "Please leave at the front desk." : undefined,
        handoverCode: String(serial).slice(-4),
      });
    });
  });
  return orders;
}
