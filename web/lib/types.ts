export type Role = "customer" | "vendor" | "rider" | "admin";

export type CategoryId =
  | "food"
  | "books"
  | "gifts"
  | "stationery"
  | "grocery"
  | "pharmacy"
  | "flowers"
  | "bakery";

export type Payment = "upi" | "card" | "cash";

export type OrderStatus =
  | "placed"
  | "accepted"
  | "preparing"
  | "ready"
  | "assigned"
  | "picked_up"
  | "on_the_way"
  | "delivered"
  | "rejected"
  | "cancelled";

export type Action =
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
  passwordHash: string;
  phone?: string;
  address?: Address;
  shopId?: string;
  vehicle?: string;
  online?: boolean;
  cityId?: string;
};

export type PublicUser = Omit<User, "passwordHash">;

export type Shop = {
  id: string;
  name: string;
  category: CategoryId;
  cityId: string;
  area: string;
  lat: number;
  lng: number;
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
  status: OrderStatus;
  subtotal: number;
  fee: number;
  platform: number;
  total: number;
  createdAt: string;
  updatedAt: string;
  note?: string;
  handoverCode?: string;
};

export type Session = {
  token: string;
  userId: string;
  expiresAt: string;
};

export type Db = {
  version: number;
  users: User[];
  shops: Shop[];
  products: Product[];
  orders: Order[];
  sessions: Session[];
};

export type CartItem = {
  productId: string;
  qty: number;
};
