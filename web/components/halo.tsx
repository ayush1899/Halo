"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { cityById } from "@/lib/catalog";
import { demoCredentials } from "../../shared/demo";
import { haversine, matchCity, nearestCity, priceOrder } from "@/lib/logic";
import type { Address, CartItem, Order, Payment, Product, PublicUser, Role, Shop } from "@/lib/types";

export function homeFor(role: Role) {
  if (role === "vendor") return "/v";
  if (role === "rider") return "/r";
  if (role === "admin") return "/a";
  return "/c";
}

type Origin = { lat: number; lng: number };

type HaloContextValue = {
  booting: boolean;
  user: PublicUser | null;
  shops: Shop[];
  products: Product[];
  orders: Order[];
  people: PublicUser[];
  cityId: string;
  cityName: string;
  locationLabel: string;
  mode: "city" | "device";
  far: boolean;
  locating: boolean;
  locationError: string;
  distanceNote: string;
  origin: Origin;
  lines: { qty: number; product: Product }[];
  cartShop: Shop | null;
  money: { subtotal: number; fee: number; platform: number; total: number };
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  switchAsk: Product | null;
  confirmSwitch: () => void;
  cancelSwitch: () => void;
  query: string;
  setQuery: (value: string) => void;
  login: (email: string, password: string) => Promise<PublicUser>;
  register: (input: Record<string, unknown>) => Promise<PublicUser>;
  enterDemo: (role: Role, cityId: string) => Promise<PublicUser>;
  logout: () => Promise<void>;
  locate: () => Promise<boolean>;
  setCity: (id: string) => void;
  add: (product: Product) => void;
  setQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  reorder: (order: Order) => void;
  placeOrder: (input: { address: Address; payment: Payment; note: string; saveAddress: boolean }) => Promise<Order>;
  act: (orderId: string, action: string, otp?: string) => Promise<void>;
  saveProduct: (input: { id?: string; name?: string; price?: number; blurb?: string; available?: boolean }) => Promise<void>;
  removeProduct: (id: string) => Promise<void>;
  setShopOpen: (open: boolean) => Promise<void>;
  setOnline: (online: boolean) => Promise<void>;
  setRiderCity: (cityId: string) => Promise<void>;
  saveAddress: (address: Address) => Promise<void>;
};

const HaloContext = createContext<HaloContextValue | null>(null);

export function HaloProvider({ children }: { children: React.ReactNode }) {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [people, setPeople] = useState<PublicUser[]>([]);
  const [cityId, setCityId] = useState("bengaluru");
  const [locationLabel, setLocationLabel] = useState("Bengaluru");
  const [mode, setMode] = useState<"city" | "device">("city");
  const [coords, setCoords] = useState<Origin | null>(null);
  const [far, setFar] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [switchAsk, setSwitchAsk] = useState<Product | null>(null);
  const [query, setQuery] = useState("");

  const request = useCallback(async (path: string, init?: RequestInit, auth = true) => {
    const token = localStorage.getItem("halo_token");
    let response: Response;
    try {
      response = await fetch(path, {
        ...init,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(init?.headers || {}),
        },
      });
    } catch {
      throw new Error("Halo can't reach the server.");
    }
    const data = await response.json().catch(() => ({}));
    if (response.status === 401 && auth) {
      localStorage.removeItem("halo_token");
      localStorage.removeItem("halo_user");
      setUser(null);
    }
    if (!response.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }, []);

  const applyCatalog = useCallback((data: { user: PublicUser; shops: Shop[]; products: Product[]; orders: Order[]; people?: PublicUser[] }) => {
    setUser((current) => (JSON.stringify(current) === JSON.stringify(data.user) ? current : data.user));
    setShops(data.shops);
    setProducts(data.products);
    setOrders(data.orders);
    setPeople(data.people ?? []);
  }, []);

  const refresh = useCallback(async () => {
    if (!localStorage.getItem("halo_token")) return;
    applyCatalog(await request("/api/catalog"));
  }, [applyCatalog, request]);

  useEffect(() => {
    const savedCity = localStorage.getItem("halo_city");
    const known = savedCity ? cityById(savedCity) : null;
    if (known) {
      setCityId(known.id);
      setLocationLabel(known.name);
    }
    const raw = localStorage.getItem("halo_user");
    const token = localStorage.getItem("halo_token");
    if (raw && token) {
      try {
        setUser(JSON.parse(raw) as PublicUser);
      } catch {
        localStorage.removeItem("halo_user");
      }
    }
    setBooting(false);
  }, []);

  useEffect(() => {
    if (!user) return;
    let stop = false;
    const tick = async () => {
      try {
        const data = await request("/api/catalog");
        if (!stop) applyCatalog(data);
      } catch {
        /* The next tick retries. A signed-out session is cleared in request(). */
      }
    };
    void tick();
    const timer = window.setInterval(tick, 3000);
    return () => {
      stop = true;
      window.clearInterval(timer);
    };
  }, [user?.id, applyCatalog, request]);

  useEffect(() => {
    if (!user) {
      setCart([]);
      setCartReady(false);
      return;
    }
    const raw = localStorage.getItem(`halo_cart_${user.id}`);
    try {
      setCart(raw ? (JSON.parse(raw) as CartItem[]) : []);
    } catch {
      setCart([]);
    }
    setCartReady(true);
  }, [user?.id]);

  useEffect(() => {
    if (!user || !cartReady) return;
    localStorage.setItem(`halo_cart_${user.id}`, JSON.stringify(cart));
  }, [cart, cartReady, user]);

  const remember = (next: PublicUser, token: string) => {
    localStorage.setItem("halo_token", token);
    localStorage.setItem("halo_user", JSON.stringify(next));
    setUser(next);
  };

  const login = async (email: string, password: string) => {
    const data = await request("/api/auth", { method: "POST", body: JSON.stringify({ mode: "login", email, password }) }, false);
    remember(data.user, data.token);
    applyCatalog(await request("/api/catalog"));
    return data.user as PublicUser;
  };

  const register = async (input: Record<string, unknown>) => {
    const data = await request("/api/auth", { method: "POST", body: JSON.stringify({ mode: "register", ...input }) }, false);
    remember(data.user, data.token);
    applyCatalog(await request("/api/catalog"));
    return data.user as PublicUser;
  };

  const enterDemo = (role: Role, demoCityId: string) => {
    const credentials = demoCredentials(role, demoCityId);
    return login(credentials.email, credentials.password).then((next) => {
      setCity(credentials.cityId);
      return next;
    });
  };

  const logout = async () => {
    try {
      await request("/api/logout", { method: "POST", body: "{}" }, false);
    } catch {
      /* The local session still needs to close. */
    }
    localStorage.removeItem("halo_token");
    localStorage.removeItem("halo_user");
    setUser(null);
    setOrders([]);
    setCart([]);
    setCartOpen(false);
  };

  const locate = async () => {
    setLocating(true);
    setLocationError("");
    try {
      if (!navigator.geolocation) throw new Error("This browser does not share location.");
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
      });
      const lat = position.coords.latitude;
      const lng = position.coords.longitude;
      let detected = "";
      try {
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
        const data = await response.json();
        const city = data.city || data.locality || "";
        const area = data.locality && data.city && data.locality !== data.city ? data.locality : "";
        detected = area ? `${area}, ${city}` : city;
      } catch {
        detected = "";
      }
      const nearest = nearestCity(lat, lng);
      const named = detected ? matchCity(detected) : null;
      const chosen = named ?? nearest;
      setCoords({ lat, lng });
      setCityId(chosen.id);
      setMode("device");
      setFar(haversine({ lat, lng }, chosen) > 80);
      setLocationLabel(detected || chosen.name);
      localStorage.setItem("halo_city", chosen.id);
      return true;
    } catch (error) {
      const code = typeof error === "object" && error && "code" in error ? Number((error as { code: number }).code) : 0;
      setLocationError(code === 1 ? "Location is blocked. Choose a city, or allow location in the browser." : "We could not read your location. Choose a city.");
      return false;
    } finally {
      setLocating(false);
    }
  };

  const setCity = (id: string) => {
    const city = cityById(id);
    if (!city) return;
    setCityId(city.id);
    setMode("city");
    setFar(false);
    setCoords(null);
    setLocationLabel(city.name);
    setLocationError("");
    localStorage.setItem("halo_city", city.id);
  };

  const lines = useMemo(() => {
    return cart.flatMap((item) => {
      const product = products.find((entry) => entry.id === item.productId && entry.available);
      return product ? [{ qty: item.qty, product }] : [];
    });
  }, [cart, products]);

  const cartShop = shops.find((shop) => shop.id === lines[0]?.product.shopId) ?? null;
  const money = priceOrder(lines.map((line) => ({ price: line.product.price, qty: line.qty })), cartShop?.fee ?? 0);
  const city = cityById(cityId) ?? cityById("bengaluru")!;
  const origin = mode === "device" && coords ? coords : { lat: city.lat, lng: city.lng };

  const add = (product: Product) => {
    const shop = shops.find((item) => item.id === product.shopId);
    if (!shop?.open || !product.available) return;
    const currentShop = cart.map((item) => products.find((entry) => entry.id === item.productId)?.shopId).find(Boolean);
    if (cart.length && currentShop && currentShop !== product.shopId) {
      setSwitchAsk(product);
      return;
    }
    setCart((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (existing) return current.map((item) => (item.productId === product.id ? { ...item, qty: Math.min(10, item.qty + 1) } : item));
      return [...current, { productId: product.id, qty: 1 }];
    });
    setCartOpen(true);
  };

  const setQty = (productId: string, qty: number) => {
    setCart((current) => {
      if (qty <= 0) return current.filter((item) => item.productId !== productId);
      if (!current.some((item) => item.productId === productId)) return [...current, { productId, qty: Math.min(10, qty) }];
      return current.map((item) => (item.productId === productId ? { ...item, qty: Math.min(10, qty) } : item));
    });
  };

  const confirmSwitch = () => {
    if (!switchAsk) return;
    setCart([{ productId: switchAsk.id, qty: 1 }]);
    setSwitchAsk(null);
    setCartOpen(true);
  };

  const reorder = (order: Order) => {
    const shop = shops.find((item) => item.id === order.shopId);
    const next = order.items.flatMap((item) => {
      const product = products.find((entry) => entry.id === item.productId && entry.available);
      return product ? [{ productId: product.id, qty: item.qty }] : [];
    });
    if (!shop?.open || !next.length) throw new Error("Those items are not available right now.");
    setCart(next);
    setCartOpen(true);
  };

  const placeOrder = async (input: { address: Address; payment: Payment; note: string; saveAddress: boolean }) => {
    if (!cartShop) throw new Error("Your cart is empty.");
    const data = await request("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        shopId: cartShop.id,
        items: lines.map((line) => ({ productId: line.product.id, qty: line.qty })),
        ...input,
      }),
    });
    setCart([]);
    setCartOpen(false);
    if (data.user) {
      setUser(data.user);
      localStorage.setItem("halo_user", JSON.stringify(data.user));
    }
    await refresh();
    return data.order as Order;
  };

  const act = async (orderId: string, action: string, otp?: string) => {
    await request(`/api/orders/${orderId}`, { method: "PATCH", body: JSON.stringify({ action, otp }) });
    await refresh();
  };

  const saveProduct = async (input: { id?: string; name?: string; price?: number; blurb?: string; available?: boolean }) => {
    if (input.id) await request(`/api/products/${input.id}`, { method: "PATCH", body: JSON.stringify(input) });
    else await request("/api/products", { method: "POST", body: JSON.stringify(input) });
    await refresh();
  };

  const removeProduct = async (id: string) => {
    await request(`/api/products/${id}`, { method: "DELETE" });
    await refresh();
  };

  const setShopOpen = async (open: boolean) => {
    await request("/api/shop", { method: "PATCH", body: JSON.stringify({ open }) });
    await refresh();
  };

  const setOnline = async (online: boolean) => {
    await request("/api/me", { method: "PATCH", body: JSON.stringify({ online }) });
    await refresh();
  };

  const setRiderCity = async (nextCity: string) => {
    await request("/api/me", { method: "PATCH", body: JSON.stringify({ cityId: nextCity }) });
    await refresh();
  };

  const saveAddress = async (address: Address) => {
    const data = await request("/api/me", { method: "PATCH", body: JSON.stringify({ address }) });
    setUser(data.user);
    localStorage.setItem("halo_user", JSON.stringify(data.user));
  };

  const value: HaloContextValue = {
    booting,
    user,
    shops,
    products,
    orders,
    people,
    cityId,
    cityName: city.name,
    locationLabel,
    mode,
    far,
    locating,
    locationError,
    distanceNote: mode === "device" ? "Distances from where you are." : "Distances from the city centre. Use your location for a closer match.",
    origin,
    lines,
    cartShop,
    money,
    cartOpen,
    setCartOpen,
    switchAsk,
    confirmSwitch,
    cancelSwitch: () => setSwitchAsk(null),
    query,
    setQuery,
    login,
    register,
    enterDemo,
    logout,
    locate,
    setCity,
    add,
    setQty,
    clearCart: () => setCart([]),
    reorder,
    placeOrder,
    act,
    saveProduct,
    removeProduct,
    setShopOpen,
    setOnline,
    setRiderCity,
    saveAddress,
  };

  return <HaloContext.Provider value={value}>{children}</HaloContext.Provider>;
}

export function useHalo() {
  const value = useContext(HaloContext);
  if (!value) throw new Error("useHalo must be used inside HaloProvider");
  return value;
}
