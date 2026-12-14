export type Role = "customer" | "vendor" | "rider" | "admin";
export type Payment = "upi" | "card" | "cash";
export type OrderAction =
  | "accept"
  | "reject"
  | "preparing"
  | "ready"
  | "claim"
  | "pickup"
  | "enroute"
  | "deliver"
  | "cancel";

export type Address = {
  label: string;
  line: string;
  area: string;
  city: string;
  landmark: string;
  phone: string;
};

export type User = {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone?: string;
  address?: Address;
  shopId?: string;
  vehicle?: string;
  online?: boolean;
  cityId?: string;
};

export type Shop = {
  id: string;
  name: string;
  category: string;
  cityId: string;
  area: string;
  rating: number;
  reviews: number;
  etaMin: number;
  fee: number;
  open: boolean;
  blurb: string;
  vendorId: string;
};

export type Product = {
  id: string;
  shopId: string;
  name: string;
  price: number;
  blurb: string;
  available: boolean;
};

export type OrderItem = {
  productId: string;
  name: string;
  price: number;
  qty: number;
};

export type Order = {
  id: string;
  code: string;
  customerId: string;
  customerName: string;
  shopId: string;
  riderId?: string;
  riderName?: string;
  items: OrderItem[];
  address: Address;
  payment: Payment;
  status: string;
  subtotal: number;
  fee: number;
  platform: number;
  total: number;
  createdAt: string;
  note?: string;
  handoverCode?: string;
};

export type Catalog = {
  user: User;
  shops: Shop[];
  products: Product[];
  orders: Order[];
  people?: User[];
};

export type CartLine = {
  product: Product;
  qty: number;
};

export const CITIES = [
  { id: "bengaluru", name: "Bengaluru" },
  { id: "mumbai", name: "Mumbai" },
  { id: "delhi", name: "Delhi" },
  { id: "hyderabad", name: "Hyderabad" },
  { id: "pune", name: "Pune" },
  { id: "chennai", name: "Chennai" },
  { id: "jaipur", name: "Jaipur" },
  { id: "kolkata", name: "Kolkata" },
] as const;

export const CATEGORY_LABELS: Record<string, string> = {
  food: "Food",
  books: "Books",
  gifts: "Gifts",
  stationery: "Stationery",
  grocery: "Grocery",
  pharmacy: "Pharmacy",
  flowers: "Flowers",
  bakery: "Bakery",
};

export const DEMO_ACCOUNTS: Record<Role, { email: string; password: string }> = {
  customer: { email: "aanya@halo.app", password: "halo123" },
  vendor: { email: "rohit@halo.app", password: "halo123" },
  rider: { email: "imran@halo.app", password: "halo123" },
  admin: { email: "leela@halo.app", password: "halo123" },
};
