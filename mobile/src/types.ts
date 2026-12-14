import { CATEGORIES, CITIES } from "../shared/catalog";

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
  image?: string;
};

export type Product = {
  id: string;
  shopId: string;
  name: string;
  price: number;
  blurb: string;
  available: boolean;
  image?: string;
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

export { CITIES };

export const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map(({ id, label }) => [id, label]));
