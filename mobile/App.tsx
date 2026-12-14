import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { demoCredentials } from "./shared/catalog";
import {
  ApiError,
  createOrder,
  createProduct,
  deleteProduct,
  getApiUrl,
  getSavedApiUrl,
  getToken,
  loadCatalog,
  saveApiUrl,
  setToken,
  signIn,
  signOut,
  updateMe,
  updateOrder,
  updateProduct,
  updateShop,
} from "./src/api";
import { applyDemoOrderAction, createDemoCatalog, updateDemoShop } from "./src/demo";
import {
  CITIES,
  CATEGORY_LABELS,
  type Address,
  type CartLine,
  type Catalog,
  type Order,
  type OrderAction,
  type Payment,
  type Product,
  type Role,
  type Shop,
  type User,
} from "./src/types";

type Screen = "home" | "orders" | "account" | "checkout";

const COLORS = {
  ink: "#252A24",
  muted: "#73776F",
  paper: "#F6F3EC",
  card: "#FFFFFF",
  line: "#E8E3D8",
  brand: "#C54F2D",
  brandDark: "#963B23",
  green: "#2F6B4E",
  softGreen: "#E5EFE7",
  softOrange: "#F7E5DC",
  warning: "#A65B19",
  danger: "#A33A32",
};

const roleLabels: Record<Role, string> = {
  customer: "Customer",
  vendor: "Shop",
  rider: "Rider",
  admin: "Admin",
};

const categoryOptions = Object.keys(CATEGORY_LABELS);

function currency(value: number) {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function cityName(cityId?: string) {
  return CITIES.find((city) => city.id === cityId)?.name ?? "Bengaluru";
}

function statusName(status: string) {
  return status.replaceAll("_", " ");
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export default function App() {
  const [token, setAuthToken] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [page, setPage] = useState<Screen>("home");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [selectedShop, setSelectedShop] = useState<Shop | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [selectedCity, setSelectedCity] = useState("bengaluru");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [payment, setPayment] = useState<Payment>("upi");
  const [address, setAddress] = useState<Address>({
    label: "Home",
    line: "",
    area: "",
    city: "Bengaluru",
    landmark: "",
    phone: "",
  });
  const [note, setNote] = useState("");
  const [otpByOrder, setOtpByOrder] = useState<Record<string, string>>({});
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productBlurb, setProductBlurb] = useState("");
  const [productDrafts, setProductDrafts] = useState<Record<string, { name: string; price: string }>>({});
  const [apiUrl, setApiUrl] = useState("");
  const [isDemo, setIsDemo] = useState(false);

  const user = catalog?.user ?? null;

  const refresh = useCallback(async (authToken: string) => {
    try {
      const data = await loadCatalog(authToken);
      setCatalog(data);
      if (data.user.address) {
        setAddress((current) => ({
          ...current,
          ...data.user.address,
          city: data.user.address?.city || cityName(data.user.cityId),
        }));
      } else if (data.user.phone) {
        setAddress((current) => ({ ...current, phone: data.user.phone || "" }));
      }
      return data;
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        setAuthToken(null);
        setCatalog(null);
        await setToken(null);
      }
      throw reason;
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([getToken(), getSavedApiUrl()])
      .then(async ([savedToken, savedUrl]) => {
        if (!active) return;
        setApiUrl(savedUrl);
        if (!savedToken) return;
        setAuthToken(savedToken);
        try {
          await refresh(savedToken);
        } catch (reason) {
          if (!active) return;
          setAuthToken(null);
          await setToken(null);
          setError(errorText(reason));
        }
      })
      .catch((reason) => {
        if (active) setError(errorText(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refresh]);

  useEffect(() => {
    if (!token || !user || isDemo) return;
    let active = true;
    const sync = async () => {
      if (AppState.currentState !== "active") return;
      try {
        await refresh(token);
      } catch (reason) {
        if (active) setError(errorText(reason));
      }
    };
    const timer = setInterval(sync, 5000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void sync();
    });
    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [token, user?.id, isDemo, refresh]);

  const shopById = useMemo(() => new Map((catalog?.shops ?? []).map((shop) => [shop.id, shop])), [catalog?.shops]);

  const cartSubtotal = cart.reduce((total, item) => total + item.product.price * item.qty, 0);
  const cartFee = selectedShop?.fee ?? 0;
  const cartPlatformFee = cartSubtotal > 0 ? 9 : 0;
  const cartTotal = cartSubtotal + cartFee + cartPlatformFee;

  const doLogin = async (input: Parameters<typeof signIn>[0]) => {
    setWorking(true);
    setError("");
    try {
      const savedUrl = await saveApiUrl(apiUrl);
      setApiUrl(savedUrl);
      const result = await signIn(input);
      await setToken(result.token);
      setIsDemo(false);
      setAuthToken(result.token);
      const data = await refresh(result.token);
      setPage(data.user.role === "customer" ? "home" : "orders");
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setWorking(false);
    }
  };

  const enterDemoMode = (role: Role, cityId: string) => {
    const data = createDemoCatalog(role, cityId);
    void setToken(null).catch((reason) => setError(errorText(reason)));
    setIsDemo(true);
    setAuthToken(`demo:${role}`);
    setCatalog(data);
    setError("");
    setCart([]);
    setSelectedShop(null);
    setSelectedOrder(null);
    setSearch("");
    setCategory("");
    setNote("");
    setPayment("upi");
    setOtpByOrder({});
    setProductDrafts({});
    setProductName("");
    setProductPrice("");
    setProductBlurb("");
    setPage(role === "customer" ? "home" : "orders");
    setSelectedCity(data.user.cityId ?? "bengaluru");
    setAddress(data.user.address ?? {
      label: "Home",
      line: "",
      area: "",
      city: cityName(data.user.cityId),
      landmark: "",
      phone: data.user.phone ?? "",
    });
  };

  const doRefresh = async () => {
    if (!token) return;
    setRefreshing(true);
    setError("");
    try {
      if (!isDemo) await refresh(token);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setRefreshing(false);
    }
  };

  const addToCart = (product: Product) => {
    const shop = shopById.get(product.shopId);
    if (!shop) return;
    if (selectedShop && selectedShop.id !== shop.id && cart.length) {
      Alert.alert("Start a new cart?", `Your cart has items from ${selectedShop.name}. Replace it with items from ${shop.name}?`, [
        { text: "Keep cart", style: "cancel" },
        {
          text: "Replace",
          style: "destructive",
          onPress: () => {
            setCart([{ product, qty: 1 }]);
            setSelectedShop(shop);
          },
        },
      ]);
      return;
    }
    setSelectedShop(shop);
    setCart((current) => {
      const existing = current.find((line) => line.product.id === product.id);
      if (existing) return current.map((line) => (line.product.id === product.id ? { ...line, qty: line.qty + 1 } : line));
      return [...current, { product, qty: 1 }];
    });
  };

  const setQuantity = (productId: string, qty: number) => {
    setCart((current) => current.flatMap((line) => {
      if (line.product.id !== productId) return [line];
      return qty > 0 ? [{ ...line, qty }] : [];
    }));
    if (qty < 1 && cart.length === 1) setSelectedShop(null);
  };

  const performAction = async (order: Order, action: OrderAction) => {
    if (!token) return;
    const otp = otpByOrder[order.id] ?? "";
    if (action === "deliver" && !/^\d{4}$/.test(otp)) {
      setError("Enter the customer's 4-digit handover code.");
      return;
    }
    if (isDemo && action === "deliver" && otp !== order.handoverCode) {
      setError("That handover code does not match the customer's order.");
      return;
    }
    setWorking(true);
    setError("");
    try {
      if (isDemo && user && catalog) {
        setCatalog({
          ...catalog,
          orders: catalog.orders.map((item) => item.id === order.id ? applyDemoOrderAction(item, user, action) : item),
        });
      } else {
        await updateOrder(token, order.id, action, otp);
        await refresh(token);
      }
      setOtpByOrder((current) => ({ ...current, [order.id]: "" }));
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setWorking(false);
    }
  };

  const placeOrder = async () => {
    if (!token || !selectedShop || !cart.length) return;
    if (address.line.trim().length < 4 || !/^\d{10}$/.test(address.phone.replace(/\D/g, ""))) {
      setError("Enter a full delivery address and a 10-digit phone number.");
      return;
    }
    setWorking(true);
    setError("");
    try {
      if (isDemo && catalog && user) {
        const subtotal = cart.reduce((total, item) => total + item.product.price * item.qty, 0);
        const order: Order = {
          id: `demo_order_${Date.now()}`,
          code: `HL-${String(Date.now()).slice(-4)}`,
          customerId: user.id,
          customerName: user.name,
          shopId: selectedShop.id,
          items: cart.map(({ product, qty }) => ({ productId: product.id, name: product.name, price: product.price, qty })),
          address: { ...address, phone: address.phone.replace(/\D/g, "") },
          payment,
          status: "placed",
          subtotal,
          fee: selectedShop.fee,
          platform: cartPlatformFee,
          total: subtotal + selectedShop.fee + cartPlatformFee,
          createdAt: new Date().toISOString(),
          handoverCode: String(Math.floor(1000 + Math.random() * 9000)),
          ...(note ? { note } : {}),
        };
        setCatalog({ ...catalog, orders: [order, ...catalog.orders] });
        setCart([]);
        setSelectedShop(null);
        setSelectedOrder(order);
        setPage("orders");
        return;
      }
      const result = await createOrder(token, {
        shopId: selectedShop.id,
        items: cart.map(({ product, qty }) => ({ productId: product.id, qty })),
        address: { ...address, phone: address.phone.replace(/\D/g, "") },
        payment,
        note,
        saveAddress: true,
      });
      setCart([]);
      setSelectedShop(null);
      await refresh(token);
      setSelectedOrder(result.order);
      setPage("orders");
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setWorking(false);
    }
  };

  const saveProduct = async () => {
    if (!token) return;
    const price = Number(productPrice);
    if (!productName.trim() || !Number.isFinite(price) || price < 1) {
      setError("Enter an item name and a valid price.");
      return;
    }
    setWorking(true);
    setError("");
    try {
      if (isDemo && catalog && user?.shopId) {
        const shop = catalog.shops.find((item) => item.id === user.shopId);
        if (shop) {
          setCatalog({
            ...catalog,
            products: [...catalog.products, {
              id: `demo_product_${Date.now()}`,
              shopId: shop.id,
              name: productName.trim(),
              price,
              blurb: productBlurb.trim(),
              available: true,
            }],
          });
        }
        setProductName("");
        setProductPrice("");
        setProductBlurb("");
        return;
      }
      await createProduct(token, { name: productName.trim(), price, blurb: productBlurb.trim() });
      setProductName("");
      setProductPrice("");
      setProductBlurb("");
      await refresh(token);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setWorking(false);
    }
  };

  const editProduct = async (product: Product) => {
    if (!token) return;
    const draft = productDrafts[product.id] ?? { name: product.name, price: String(product.price) };
    const price = Number(draft.price);
    if (!draft.name.trim() || !Number.isFinite(price) || price < 1) {
      setError("Enter an item name and a valid price.");
      return;
    }
    setWorking(true);
    setError("");
    try {
      if (isDemo && catalog) {
        setCatalog({
          ...catalog,
          products: catalog.products.map((item) => item.id === product.id ? { ...item, name: draft.name.trim(), price } : item),
        });
        return;
      }
      await updateProduct(token, product.id, { name: draft.name.trim(), price });
      await refresh(token);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setWorking(false);
    }
  };

  const toggleProductAvailability = async (product: Product) => {
    if (!token) return;
    setWorking(true);
    setError("");
    try {
      if (isDemo && catalog) {
        setCatalog({
          ...catalog,
          products: catalog.products.map((item) => item.id === product.id ? { ...item, available: !item.available } : item),
        });
        return;
      }
      await updateProduct(token, product.id, { available: !product.available });
      await refresh(token);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setWorking(false);
    }
  };

  const confirmRemoveProduct = (product: Product) => {
    Alert.alert("Remove menu item?", `${product.name} will be removed from your menu.`, [
      { text: "Keep item", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => {
          if (!token) return;
          setWorking(true);
          setError("");
          if (isDemo && catalog) {
            setCatalog({ ...catalog, products: catalog.products.filter((item) => item.id !== product.id) });
            setWorking(false);
          } else {
            void deleteProduct(token, product.id)
              .then(() => refresh(token))
              .catch((reason) => setError(errorText(reason)))
              .finally(() => setWorking(false));
          }
        },
      },
    ]);
  };

  const logout = async () => {
    if (isDemo) {
      setIsDemo(false);
    } else {
      try {
        await signOut(token);
      } catch (reason) {
        setError(errorText(reason));
        await setToken(null);
      }
    }
    setAuthToken(null);
    setCatalog(null);
    setCart([]);
    setSelectedShop(null);
    setSelectedOrder(null);
    setPage("home");
  };

  const changeOnline = async () => {
    if (!token || !user) return;
    setWorking(true);
    setError("");
    try {
      if (isDemo && catalog) {
        setCatalog({ ...catalog, user: { ...user, online: !user.online } });
        return;
      }
      const result = await updateMe(token, { online: !user.online });
      setCatalog((current) => (current ? { ...current, user: result.user } : current));
      await refresh(token);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setWorking(false);
    }
  };

  const changeShopOpen = async () => {
    if (!token || !user?.shopId) return;
    const shop = shopById.get(user.shopId);
    if (!shop) return;
    setWorking(true);
    setError("");
    try {
      if (isDemo && catalog) {
        setCatalog({ ...catalog, shops: updateDemoShop(catalog.shops, shop.id, !shop.open) });
        return;
      }
      await updateShop(token, !shop.open);
      await refresh(token);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setWorking(false);
    }
  };

  const changeRiderCity = async (cityId: string) => {
    if (!token) return;
    setSelectedCity(cityId);
    setWorking(true);
    setError("");
    try {
      if (isDemo && catalog && user) {
        setCatalog(createDemoCatalog("rider", cityId));
        return;
      }
      const result = await updateMe(token, { cityId });
      setCatalog((current) => (current ? { ...current, user: result.user } : current));
      await refresh(token);
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setWorking(false);
    }
  };

  const saveServerUrl = async () => {
    try {
      const previousUrl = await getApiUrl().catch(() => "");
      const saved = await saveApiUrl(apiUrl);
      if (token && previousUrl !== saved) {
        try {
          await signOut(token);
        } catch {
          await setToken(null);
        }
        setAuthToken(null);
        setCatalog(null);
        setCart([]);
        setSelectedShop(null);
        setPage("home");
      }
      setApiUrl(saved);
      setError("");
      Alert.alert("Server saved", "The Halo API address has been saved on this device.");
    } catch (reason) {
      setError(errorText(reason));
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.brand} />
        <Text style={styles.mutedText}>Opening Halo…</Text>
      </View>
    );
  }

  if (!user || !token) {
    return (
      <LoginScreen
        apiUrl={apiUrl}
        setApiUrl={setApiUrl}
        onSaveServer={saveServerUrl}
        onLogin={doLogin}
        onDemoLogin={enterDemoMode}
        error={error}
        working={working}
      />
    );
  }

  const role = user.role;
  const roleOrders = catalog?.orders ?? [];

  return (
    <View style={styles.app}>
      <StatusBar style="dark" />
      <View style={styles.topbar}>
        <View>
          <Text style={styles.brand}>halo<Text style={styles.logoDot}>.</Text></Text>
          <Text style={styles.topbarMeta}>{isDemo ? "Local demo" : roleLabels[role]} · {user.name}</Text>
        </View>
        {role === "customer" && cart.length > 0 ? (
          <Pressable onPress={() => setPage("checkout")} style={styles.cartButton} accessibilityLabel={`Cart with ${cart.length} items`}>
            <Text style={styles.cartButtonText}>Cart · {cart.length} · {currency(cartTotal)}</Text>
          </Pressable>
        ) : null}
      </View>

      {error ? <Banner text={error} onClose={() => setError("")} /> : null}

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentInner}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={doRefresh} tintColor={COLORS.brand} />}
        keyboardShouldPersistTaps="handled"
      >
        {page === "checkout" && role === "customer" ? (
          <CheckoutScreen
            cart={cart}
            shop={selectedShop}
            subtotal={cartSubtotal}
            fee={cartFee}
            platformFee={cartPlatformFee}
            total={cartTotal}
            address={address}
            setAddress={setAddress}
            note={note}
            setNote={setNote}
            payment={payment}
            setPayment={setPayment}
            setQuantity={setQuantity}
            onPlaceOrder={placeOrder}
            onBack={() => setPage("home")}
            working={working}
          />
        ) : role === "customer" && page === "home" ? (
          <CustomerHome
            cityId={selectedCity}
            setCityId={setSelectedCity}
            search={search}
            setSearch={setSearch}
            category={category}
            setCategory={setCategory}
            shops={catalog?.shops ?? []}
            products={catalog?.products ?? []}
            addToCart={addToCart}
            cartQty={(id) => cart.find((line) => line.product.id === id)?.qty ?? 0}
          />
        ) : page === "account" ? (
          <AccountScreen
            user={user}
            isDemo={isDemo}
            apiUrl={apiUrl}
            setApiUrl={setApiUrl}
            onSaveServer={saveServerUrl}
            onLogout={logout}
            onChangeCity={changeRiderCity}
            working={working}
          />
        ) : (
          <OrdersScreen
            role={role}
            user={user}
            orders={roleOrders}
            shops={catalog?.shops ?? []}
            people={catalog?.people ?? []}
            products={catalog?.products ?? []}
            selectedOrder={selectedOrder}
            clearSelectedOrder={() => setSelectedOrder(null)}
            onAction={performAction}
            otpByOrder={otpByOrder}
            setOtpByOrder={setOtpByOrder}
            working={working}
            onChangeOnline={changeOnline}
            onChangeShopOpen={changeShopOpen}
            onCreateProduct={saveProduct}
            onEditProduct={editProduct}
            onToggleProductAvailability={toggleProductAvailability}
            onRemoveProduct={confirmRemoveProduct}
            productDrafts={productDrafts}
            setProductDrafts={setProductDrafts}
            productName={productName}
            setProductName={setProductName}
            productPrice={productPrice}
            setProductPrice={setProductPrice}
            productBlurb={productBlurb}
            setProductBlurb={setProductBlurb}
            onChangeRiderCity={changeRiderCity}
          />
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        {role === "customer" ? (
          <NavButton label="Discover" active={page === "home" || page === "checkout"} onPress={() => setPage("home")} />
        ) : null}
        <NavButton label={role === "admin" ? "Overview" : role === "vendor" ? "Shop orders" : role === "customer" ? "Orders" : "Deliveries"} active={page === "orders"} onPress={() => setPage("orders")} />
        <NavButton label="Account" active={page === "account"} onPress={() => setPage("account")} />
      </View>
    </View>
  );
}

function LoginScreen({
  apiUrl,
  setApiUrl,
  onSaveServer,
  onLogin,
  onDemoLogin,
  error,
  working,
}: {
  apiUrl: string;
  setApiUrl: (value: string) => void;
  onSaveServer: () => void;
  onLogin: (input: Parameters<typeof signIn>[0]) => Promise<void>;
  onDemoLogin: (role: Role, cityId: string) => void;
  error: string;
  working: boolean;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [role, setRole] = useState<Role>("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [shopName, setShopName] = useState("");
  const [category, setCategory] = useState("food");
  const [cityId, setCityId] = useState("bengaluru");
  const [area, setArea] = useState("");
  const [vehicle, setVehicle] = useState("Bike");
  const [demoCityId, setDemoCityId] = useState("bengaluru");
  const [showServerSettings, setShowServerSettings] = useState(false);

  const submit = () => {
    const input = {
      mode,
      email: email.trim(),
      password,
      ...(mode === "register"
        ? { role, name: name.trim(), phone: phone.replace(/\D/g, ""), ...(role === "vendor" ? { shopName: shopName.trim(), category, cityId, area: area.trim() } : {}), ...(role === "rider" ? { cityId, vehicle } : {}) }
        : {}),
    } as Parameters<typeof signIn>[0];
    void onLogin(input);
  };

  return (
    <KeyboardAvoidingView style={styles.loginRoot} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={styles.loginScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.loginHero}>
          <Text style={styles.wordmark}>halo<Text style={styles.logoDot}>.</Text></Text>
          <Text style={styles.heroTitle}>Your neighbourhood,{`\n`}a little closer.</Text>
          <Text style={styles.heroCopy}>Local shops, thoughtful finds, delivered around the corner.</Text>
        </View>
        <View style={styles.loginCard}>
          <View style={styles.segmentRow}>
            <Segment label="Sign in" selected={mode === "login"} onPress={() => setMode("login")} />
            <Segment label="Create account" selected={mode === "register"} onPress={() => setMode("register")} />
          </View>
          {mode === "register" ? (
            <>
              <Text style={styles.label}>I am joining as</Text>
              <View style={styles.wrapRow}>{(["customer", "vendor", "rider"] as Role[]).map((item) => <Chip key={item} label={roleLabels[item]} selected={role === item} onPress={() => setRole(item)} />)}</View>
              <Input label="Your name" value={name} onChangeText={setName} placeholder="Name" autoCapitalize="words" />
              <Input label="10-digit phone" value={phone} onChangeText={setPhone} placeholder="9876543210" keyboardType="phone-pad" />
              {role === "vendor" ? (
                <>
                  <Input label="Shop name" value={shopName} onChangeText={setShopName} placeholder="Your local shop" />
                  <Input label="Neighbourhood" value={area} onChangeText={setArea} placeholder="Indiranagar" />
                  <Text style={styles.label}>Category</Text>
                  <View style={styles.wrapRow}>{categoryOptions.map((item) => <Chip key={item} label={CATEGORY_LABELS[item]} selected={category === item} onPress={() => setCategory(item)} />)}</View>
                </>
              ) : null}
              {role !== "customer" ? (
                <>
                  <Text style={styles.label}>City</Text>
                  <View style={styles.wrapRow}>{CITIES.map((city) => <Chip key={city.id} label={city.name} selected={cityId === city.id} onPress={() => setCityId(city.id)} />)}</View>
                </>
              ) : null}
              {role === "rider" ? (
                <>
                  <Text style={styles.label}>Vehicle</Text>
                  <View style={styles.wrapRow}>{["Bike", "Scooter", "Cycle"].map((item) => <Chip key={item} label={item} selected={vehicle === item} onPress={() => setVehicle(item)} />)}</View>
                </>
              ) : null}
            </>
          ) : null}
          {mode === "login" ? (
            <View style={styles.demoBox}>
              <Text style={styles.demoTitle}>Try a demo account</Text>
              <Text style={styles.smallMuted}>Choose a city, then open a role. Demo mode works without a server.</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
                {CITIES.map((city) => <Chip key={city.id} label={city.name} selected={demoCityId === city.id} onPress={() => setDemoCityId(city.id)} />)}
              </ScrollView>
              <View style={styles.wrapRow}>
                {(["customer", "vendor", "rider", "admin"] as Role[]).map((item) => (
                  <Chip key={item} label={roleLabels[item]} selected={false} onPress={() => {
                    const demo = demoCredentials(item, demoCityId);
                    setEmail(demo.email);
                    setPassword(demo.password);
                    onDemoLogin(item, demoCityId);
                  }} />
                ))}
              </View>
            </View>
          ) : null}
          <Input label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
          <Input label="Password" value={password} onChangeText={setPassword} placeholder="At least 6 characters" secureTextEntry />
          {error ? <Banner text={error} /> : null}
          <PrimaryButton label={working ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"} onPress={submit} disabled={working} />
          {mode === "login" ? (
            <Pressable onPress={() => setShowServerSettings((value) => !value)} style={styles.textAction}>
              <Text style={styles.textActionLabel}>{showServerSettings ? "− Hide live server settings" : "Connect to a live Halo server (optional)"}</Text>
            </Pressable>
          ) : null}
        </View>
        {showServerSettings && mode === "login" ? (
          <View style={styles.serverCard}>
            <Text style={styles.label}>Halo API server</Text>
            <Input label="" value={apiUrl} onChangeText={setApiUrl} placeholder="https://your-halo-server.example" autoCapitalize="none" keyboardType="url" />
            <Text style={styles.smallMuted}>A reachable HTTPS API is only needed for live sign-in. Demo accounts run locally.</Text>
            <SecondaryButton label="Save server address" onPress={onSaveServer} />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function CustomerHome({
  cityId,
  setCityId,
  search,
  setSearch,
  category,
  setCategory,
  shops,
  products,
  addToCart,
  cartQty,
}: {
  cityId: string;
  setCityId: (id: string) => void;
  search: string;
  setSearch: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  shops: Shop[];
  products: Product[];
  addToCart: (product: Product) => void;
  cartQty: (productId: string) => number;
}) {
  const [activeShop, setActiveShop] = useState<Shop | null>(null);
  const query = search.trim().toLowerCase();
  const filteredShops = shops.filter((shop) =>
    shop.cityId === cityId &&
    (!category || shop.category === category) &&
    (!query || `${shop.name} ${shop.area} ${shop.blurb}`.toLowerCase().includes(query) ||
      products.some((product) => product.shopId === shop.id && product.name.toLowerCase().includes(query))),
  );
  const visibleShop = activeShop ? shops.find((shop) => shop.id === activeShop.id) ?? activeShop : null;

  return (
    <View>
      {visibleShop ? (
        <View>
          <Pressable onPress={() => setActiveShop(null)} style={styles.backLink}><Text style={styles.backLinkText}>‹  All shops</Text></Pressable>
          <Text style={styles.pageTitle}>{visibleShop.name}</Text>
          <Text style={styles.pageSubtitle}>{CATEGORY_LABELS[visibleShop.category] ?? visibleShop.category} · {visibleShop.area} · {visibleShop.etaMin} min</Text>
          <View style={styles.shopDetailBanner}>
            {visibleShop.image ? <Image source={{ uri: visibleShop.image }} style={styles.shopDetailImage} /> : <Text style={styles.shopInitial}>{visibleShop.name.slice(0, 1)}</Text>}
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{visibleShop.blurb}</Text>
              <Text style={styles.mutedText}>{visibleShop.open ? "Open now" : "Currently closed"} · Delivery {currency(visibleShop.fee)}</Text>
            </View>
          </View>
          <Text style={styles.sectionTitle}>The menu</Text>
          {products.filter((product) => product.shopId === visibleShop.id).map((product) => (
            <ProductCard key={product.id} product={product} qty={cartQty(product.id)} shopOpen={visibleShop.open} onAdd={() => addToCart(product)} />
          ))}
        </View>
      ) : (
        <>
          <View style={styles.welcomePanel}>
            <Text style={styles.eyebrow}>GOOD THINGS, CLOSE BY</Text>
            <Text style={styles.welcomeTitle}>What feels like{`\n`}your kind of day?</Text>
            <Text style={styles.welcomeCaption}>Find something lovely from the shops around you.</Text>
          </View>
          <Text style={styles.sectionTitle}>Choose your city</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
            {CITIES.map((city) => <Chip key={city.id} label={city.name} selected={cityId === city.id} onPress={() => setCityId(city.id)} />)}
          </ScrollView>
          <Input label="Search shops or items" value={search} onChangeText={setSearch} placeholder="Try pizza, books, flowers…" />
          <Text style={styles.sectionTitle}>Browse a category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
            <Chip label="Everything" selected={!category} onPress={() => setCategory("")} />
            {categoryOptions.map((item) => <Chip key={item} label={CATEGORY_LABELS[item]} selected={category === item} onPress={() => setCategory(item)} />)}
          </ScrollView>
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionTitle}>Around {cityName(cityId)}</Text>
            <Text style={styles.smallMuted}>{filteredShops.length} places</Text>
          </View>
          {filteredShops.map((shop) => {
            const menu = products.filter((product) => product.shopId === shop.id);
            return (
              <Pressable key={shop.id} onPress={() => setActiveShop(shop)} style={styles.shopCard}>
                {shop.image ? <Image source={{ uri: shop.image }} style={styles.shopImage} /> : <View style={[styles.shopBadge, { backgroundColor: shop.open ? COLORS.softGreen : COLORS.line }]}><Text style={styles.shopInitial}>{shop.name.slice(0, 1)}</Text></View>}
                <View style={styles.shopCardBody}>
                  <View style={styles.spaceBetween}>
                    <Text style={styles.cardTitle}>{shop.name}</Text>
                    <Text style={styles.rating}>★ {shop.rating.toFixed(1)}</Text>
                  </View>
                  <Text style={styles.mutedText}>{CATEGORY_LABELS[shop.category] ?? shop.category} · {shop.area}</Text>
                  <Text style={styles.smallMuted} numberOfLines={1}>{menu.slice(0, 2).map((item) => item.name).join(" · ")}</Text>
                  <Text style={styles.shopMeta}>{shop.open ? `${shop.etaMin} min · ${currency(shop.fee)} delivery` : "Closed right now"}</Text>
                </View>
              </Pressable>
            );
          })}
          {!filteredShops.length ? <EmptyState title="No shops in this view" text="Try another city or category." /> : null}
        </>
      )}
    </View>
  );
}

function CheckoutScreen({
  cart,
  shop,
  subtotal,
  fee,
  platformFee,
  total,
  address,
  setAddress,
  note,
  setNote,
  payment,
  setPayment,
  setQuantity,
  onPlaceOrder,
  onBack,
  working,
}: {
  cart: CartLine[];
  shop: Shop | null;
  subtotal: number;
  fee: number;
  platformFee: number;
  total: number;
  address: Address;
  setAddress: (value: Address | ((current: Address) => Address)) => void;
  note: string;
  setNote: (value: string) => void;
  payment: Payment;
  setPayment: (value: Payment) => void;
  setQuantity: (id: string, qty: number) => void;
  onPlaceOrder: () => void;
  onBack: () => void;
  working: boolean;
}) {
  if (!cart.length || !shop) {
    return <EmptyState title="Your cart is empty" text="Go back and add something from a local shop." action={<SecondaryButton label="Browse shops" onPress={onBack} />} />;
  }
  const setField = (key: keyof Address, value: string) => setAddress((current) => ({ ...current, [key]: value }));

  return (
    <View>
      <Pressable onPress={onBack} style={styles.backLink}><Text style={styles.backLinkText}>‹  Continue browsing</Text></Pressable>
      <Text style={styles.pageTitle}>Checkout</Text>
      <Text style={styles.pageSubtitle}>{shop.name} · {cart.length} line{cart.length === 1 ? "" : "s"}</Text>
      {cart.map(({ product, qty }) => (
        <View key={product.id} style={styles.cartLine}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{product.name}</Text>
            <Text style={styles.mutedText}>{currency(product.price)} each</Text>
          </View>
          <View style={styles.quantityControl}>
            <Pressable onPress={() => setQuantity(product.id, qty - 1)} style={styles.quantityButton}><Text style={styles.quantityText}>−</Text></Pressable>
            <Text style={styles.quantityValue}>{qty}</Text>
            <Pressable onPress={() => setQuantity(product.id, qty + 1)} style={styles.quantityButton}><Text style={styles.quantityText}>+</Text></Pressable>
          </View>
          <Text style={styles.price}>{currency(product.price * qty)}</Text>
        </View>
      ))}
      <Text style={styles.sectionTitle}>Delivery address</Text>
      <Input label="Label" value={address.label} onChangeText={(value) => setField("label", value)} placeholder="Home" />
      <Input label="House and street" value={address.line} onChangeText={(value) => setField("line", value)} placeholder="House, street, cross" />
      <Input label="Area" value={address.area} onChangeText={(value) => setField("area", value)} placeholder="Neighbourhood" />
      <Input label="City" value={address.city} onChangeText={(value) => setField("city", value)} placeholder="City" />
      <Input label="Landmark (optional)" value={address.landmark} onChangeText={(value) => setField("landmark", value)} placeholder="Nearby landmark" />
      <Input label="10-digit phone" value={address.phone} onChangeText={(value) => setField("phone", value.replace(/\D/g, "").slice(0, 10))} placeholder="9876543210" keyboardType="phone-pad" />
      <Input label="Note for the shop (optional)" value={note} onChangeText={setNote} placeholder="A little delivery note" />
      <Text style={styles.sectionTitle}>Payment method</Text>
      <View style={styles.wrapRow}>
        {(["upi", "card", "cash"] as Payment[]).map((value) => <Chip key={value} label={value === "upi" ? "UPI" : value === "card" ? "Card" : "Cash"} selected={payment === value} onPress={() => setPayment(value)} />)}
      </View>
      <View style={styles.totalCard}>
        <MoneyRow label="Items" amount={subtotal} />
        <MoneyRow label="Delivery" amount={fee} />
        <MoneyRow label="Halo fee" amount={platformFee} />
        <View style={styles.separator} />
        <MoneyRow label="Total" amount={total} strong />
        <Text style={styles.smallMuted}>Payment is recorded as a choice only; no gateway is connected in this prototype.</Text>
      </View>
      <PrimaryButton label={working ? "Placing order…" : `Place order · ${currency(total)}`} onPress={onPlaceOrder} disabled={working || !shop.open} />
    </View>
  );
}

function OrdersScreen({
  role,
  user,
  orders,
  shops,
  people,
  products,
  selectedOrder,
  clearSelectedOrder,
  onAction,
  otpByOrder,
  setOtpByOrder,
  working,
  onChangeOnline,
  onChangeShopOpen,
  onCreateProduct,
  onEditProduct,
  onToggleProductAvailability,
  onRemoveProduct,
  productDrafts,
  setProductDrafts,
  productName,
  setProductName,
  productPrice,
  setProductPrice,
  productBlurb,
  setProductBlurb,
  onChangeRiderCity,
}: {
  role: Role;
  user: User;
  orders: Order[];
  shops: Shop[];
  people: User[];
  products: Product[];
  selectedOrder: Order | null;
  clearSelectedOrder: () => void;
  onAction: (order: Order, action: OrderAction) => void;
  otpByOrder: Record<string, string>;
  setOtpByOrder: (value: Record<string, string> | ((current: Record<string, string>) => Record<string, string>)) => void;
  working: boolean;
  onChangeOnline: () => void;
  onChangeShopOpen: () => void;
  onCreateProduct: () => void;
  onEditProduct: (product: Product) => void;
  onToggleProductAvailability: (product: Product) => void;
  onRemoveProduct: (product: Product) => void;
  productDrafts: Record<string, { name: string; price: string }>;
  setProductDrafts: (value: Record<string, { name: string; price: string }> | ((current: Record<string, { name: string; price: string }>) => Record<string, { name: string; price: string }>)) => void;
  productName: string;
  setProductName: (value: string) => void;
  productPrice: string;
  setProductPrice: (value: string) => void;
  productBlurb: string;
  setProductBlurb: (value: string) => void;
  onChangeRiderCity: (cityId: string) => void;
}) {
  const [showNewProduct, setShowNewProduct] = useState(false);
  const ownShop = shops.find((shop) => shop.id === user.shopId);
  const activeOrders = orders.filter((order) => !["delivered", "rejected", "cancelled"].includes(order.status));
  const completedOrders = orders.filter((order) => ["delivered", "rejected", "cancelled"].includes(order.status));
  const riderBusy = role === "rider" && orders.some((order) => order.riderId === user.id && !["delivered", "rejected", "cancelled"].includes(order.status));
  const heading = role === "vendor" ? "Your shop desk" : role === "rider" ? "Your deliveries" : role === "admin" ? "Operations overview" : "Your orders";

  return (
    <View>
      {selectedOrder ? (
        <View style={styles.successCard}>
          <Pressable onPress={clearSelectedOrder} style={styles.spaceBetween}>
            <Text style={styles.successTitle}>Order placed</Text>
            <Text style={styles.backLinkText}>Dismiss</Text>
          </Pressable>
          <Text style={styles.cardTitle}>{selectedOrder.code} · {currency(selectedOrder.total)}</Text>
          {selectedOrder.handoverCode ? <Text style={styles.handoverCode}>Handover code: {selectedOrder.handoverCode}</Text> : null}
          <Text style={styles.smallMuted}>Share the code with your rider only when your order arrives.</Text>
        </View>
      ) : null}

      <Text style={styles.eyebrow}>{roleLabels[role].toUpperCase()} WORKSPACE</Text>
      <Text style={styles.pageTitle}>{heading}</Text>
      <Text style={styles.pageSubtitle}>
        {role === "vendor" ? ownShop?.name ?? "Your shop" : role === "rider" ? `Working in ${cityName(user.cityId)}` : role === "admin" ? "Live activity from the platform" : "Track each order from the neighbourhood"}
      </Text>

      {role === "vendor" && ownShop ? (
        <View style={styles.actionPanel}>
          <View style={styles.spaceBetween}>
            <View>
              <Text style={styles.cardTitle}>Store availability</Text>
              <Text style={styles.mutedText}>{ownShop.open ? "Accepting orders" : "Not accepting orders"}</Text>
            </View>
            <SecondaryButton label={ownShop.open ? "Close shop" : "Open shop"} onPress={onChangeShopOpen} disabled={working} />
          </View>
          <Pressable onPress={() => setShowNewProduct((value) => !value)} style={styles.textAction}>
            <Text style={styles.textActionLabel}>{showNewProduct ? "− Hide new item form" : "+ Add menu item"}</Text>
          </Pressable>
          {showNewProduct ? (
            <View style={styles.formInset}>
              <Input label="Item name" value={productName} onChangeText={setProductName} placeholder="Item name" />
              <Input label="Price (₹)" value={productPrice} onChangeText={setProductPrice} placeholder="250" keyboardType="decimal-pad" />
              <Input label="Description" value={productBlurb} onChangeText={setProductBlurb} placeholder="A short description" />
              <PrimaryButton label={working ? "Saving…" : "Add to menu"} onPress={onCreateProduct} disabled={working} />
            </View>
          ) : null}
          <Text style={styles.sectionTitle}>Your menu</Text>
          {products.filter((product) => product.shopId === ownShop.id).map((product) => {
            const draft = productDrafts[product.id] ?? { name: product.name, price: String(product.price) };
            return (
              <View key={product.id} style={styles.vendorProduct}>
                <Input
                  label="Item name"
                  value={draft.name}
                  onChangeText={(name) => setProductDrafts((current) => ({ ...current, [product.id]: { ...draft, name } }))}
                />
                <Input
                  label="Price (₹)"
                  value={draft.price}
                  onChangeText={(price) => setProductDrafts((current) => ({ ...current, [product.id]: { ...draft, price } }))}
                  keyboardType="decimal-pad"
                />
                <View style={styles.actionButtons}>
                  <SecondaryButton label="Save changes" onPress={() => onEditProduct(product)} disabled={working} />
                  <SecondaryButton label={product.available ? "Hide item" : "Make available"} onPress={() => onToggleProductAvailability(product)} disabled={working} />
                  <Pressable onPress={() => onRemoveProduct(product)} disabled={working} style={styles.removeAction}>
                    <Text style={styles.removeActionLabel}>Remove</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {role === "rider" ? (
        <View style={styles.actionPanel}>
          <View style={styles.spaceBetween}>
            <View>
              <Text style={styles.cardTitle}>Rider availability</Text>
              <Text style={styles.mutedText}>{user.online ? "Online and ready for deliveries" : "Offline"}</Text>
            </View>
            <SecondaryButton label={user.online ? "Go offline" : "Go online"} onPress={onChangeOnline} disabled={working} />
          </View>
          <Text style={styles.label}>Delivery city</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
            {CITIES.map((city) => <Chip key={city.id} label={city.name} selected={user.cityId === city.id} onPress={() => onChangeRiderCity(city.id)} />)}
          </ScrollView>
        </View>
      ) : null}

      {role === "admin" ? (
        <View style={styles.statsGrid}>
          <StatCard label="Orders" value={orders.length} />
          <StatCard label="People" value={people.length} />
          <StatCard label="Shops" value={shops.length} />
          <StatCard label="Gross order value" value={currency(orders.reduce((sum, order) => sum + order.total, 0))} />
        </View>
      ) : null}

      {role === "rider" ? <Text style={styles.sectionTitle}>Ready to collect or on your route</Text> : null}
      {role === "vendor" ? <Text style={styles.sectionTitle}>New and active orders</Text> : role !== "rider" && role !== "admin" ? <Text style={styles.sectionTitle}>In motion</Text> : null}
      {role === "admin" ? <Text style={styles.sectionTitle}>Recent orders (view only)</Text> : null}
      {activeOrders.map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          shop={shops.find((shop) => shop.id === order.shopId)}
          role={role}
          user={user}
          riderBusy={riderBusy}
          otp={otpByOrder[order.id] ?? ""}
          setOtp={(value) => setOtpByOrder((current) => ({ ...current, [order.id]: value.replace(/\D/g, "").slice(0, 4) }))}
          onAction={(action) => onAction(order, action)}
          working={working}
        />
      ))}
      {!activeOrders.length ? <EmptyState title={role === "rider" ? "No deliveries right now" : "All caught up"} text={role === "rider" ? "Ready shop orders in your city will appear here." : "New activity will show here as it comes in."} /> : null}
      {completedOrders.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Earlier</Text>
          {completedOrders.map((order) => <OrderCard key={order.id} order={order} shop={shops.find((shop) => shop.id === order.shopId)} role={role} user={user} riderBusy={riderBusy} onAction={(action) => onAction(order, action)} working={working} />)}
        </>
      ) : null}
    </View>
  );
}

function OrderCard({
  order,
  shop,
  role,
  user,
  riderBusy = false,
  otp,
  setOtp,
  onAction,
  working,
}: {
  order: Order;
  shop?: Shop;
  role: Role;
  user: User;
  riderBusy?: boolean;
  otp?: string;
  setOtp?: (value: string) => void;
  onAction: (action: OrderAction) => void;
  working: boolean;
}) {
  const actions: OrderAction[] = [];
  if (role === "customer" && order.customerId === user.id && order.status === "placed") actions.push("cancel");
  if (role === "vendor" && order.shopId === user.shopId) {
    if (order.status === "placed") actions.push("accept", "reject");
    if (order.status === "accepted") actions.push("preparing");
    if (order.status === "preparing") actions.push("ready");
  }
  if (role === "rider") {
    if (order.status === "ready" && !order.riderId && user.online && !riderBusy) actions.push("claim");
    if (order.riderId === user.id && order.status === "assigned") actions.push("pickup");
    if (order.riderId === user.id && order.status === "picked_up") actions.push("enroute");
    if (order.riderId === user.id && order.status === "on_the_way") actions.push("deliver");
  }
  const actionLabels: Record<OrderAction, string> = {
    accept: "Accept order",
    reject: "Decline",
    preparing: "Start preparing",
    ready: "Mark ready",
    claim: "Take delivery",
    pickup: "Confirm pickup",
    enroute: "Start route",
    deliver: "Confirm handover",
    cancel: "Cancel order",
  };
  return (
    <View style={styles.orderCard}>
      <View style={styles.spaceBetween}>
        <Text style={styles.cardTitle}>{shop?.name ?? "Halo order"}</Text>
        <StatusPill status={order.status} />
      </View>
      <Text style={styles.mutedText}>{order.code} · {currency(order.total)} · {order.payment.toUpperCase()}</Text>
      {role !== "customer" ? <Text style={styles.smallMuted}>{order.customerName} · {order.address.area || order.address.city}</Text> : null}
      <Text style={styles.orderItems}>{order.items.map((item) => `${item.qty} × ${item.name}`).join(" · ")}</Text>
      {role === "customer" && order.handoverCode ? <Text style={styles.customerCode}>Handover code · {order.handoverCode}</Text> : null}
      {role === "rider" && order.status === "on_the_way" && order.riderId === user.id ? (
        <Input label="Customer handover code" value={otp ?? ""} onChangeText={setOtp ?? (() => {})} placeholder="4 digits" keyboardType="number-pad" maxLength={4} />
      ) : null}
      {actions.length ? (
        <View style={styles.actionButtons}>
          {actions.map((action) => (
            <PrimaryButton
              key={action}
              label={actionLabels[action]}
              onPress={() => onAction(action)}
              disabled={working}
              secondary={action === "reject" || action === "cancel"}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function AccountScreen({
  user,
  isDemo,
  apiUrl,
  setApiUrl,
  onSaveServer,
  onLogout,
  onChangeCity,
  working,
}: {
  user: User;
  isDemo: boolean;
  apiUrl: string;
  setApiUrl: (value: string) => void;
  onSaveServer: () => void;
  onLogout: () => void;
  onChangeCity: (id: string) => void;
  working: boolean;
}) {
  return (
    <View>
      <Text style={styles.eyebrow}>YOUR HALO ACCOUNT</Text>
      <Text style={styles.pageTitle}>Account</Text>
      <View style={styles.profileCard}>
        <View style={styles.profileAvatar}><Text style={styles.profileInitial}>{user.name.slice(0, 1).toUpperCase()}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{user.name}</Text>
          <Text style={styles.mutedText}>{user.email}</Text>
          <Text style={styles.smallMuted}>{roleLabels[user.role]}{user.phone ? ` · ${user.phone}` : ""}</Text>
        </View>
      </View>
      {user.role === "rider" ? (
        <View style={styles.actionPanel}>
          <Text style={styles.cardTitle}>Your delivery city</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalChips}>
            {CITIES.map((city) => <Chip key={city.id} label={city.name} selected={user.cityId === city.id} onPress={() => onChangeCity(city.id)} />)}
          </ScrollView>
          {working ? <ActivityIndicator color={COLORS.brand} /> : null}
        </View>
      ) : null}
      {isDemo ? (
        <View style={styles.serverCard}>
          <Text style={styles.cardTitle}>Local demo mode</Text>
          <Text style={styles.smallMuted}>This sample works without a server. Changes are temporary and reset when you leave demo mode.</Text>
        </View>
      ) : (
        <View style={styles.serverCard}>
          <Text style={styles.cardTitle}>API connection</Text>
          <Text style={styles.smallMuted}>Change this to the deployed Halo server URL on a physical device.</Text>
          <Input label="Server address" value={apiUrl} onChangeText={setApiUrl} placeholder="https://api.example.com" autoCapitalize="none" keyboardType="url" />
          <SecondaryButton label="Save server address" onPress={onSaveServer} />
        </View>
      )}
      <PrimaryButton label="Sign out" onPress={onLogout} secondary />
    </View>
  );
}

function Input(props: React.ComponentProps<typeof TextInput> & { label: string }) {
  const { label, style, ...inputProps } = props;
  return (
    <View style={styles.inputBlock}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        {...inputProps}
        style={[styles.input, style]}
        placeholderTextColor="#979990"
        accessibilityLabel={label || inputProps.placeholder}
      />
    </View>
  );
}

function PrimaryButton({ label, onPress, disabled, secondary }: { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.primaryButton, secondary && styles.secondaryButton, disabled && styles.disabledButton, pressed && !disabled && styles.pressed]}
    >
      {disabled ? <ActivityIndicator color={secondary ? COLORS.ink : "#FFF"} /> : <Text style={[styles.primaryButtonText, secondary && styles.secondaryButtonText]}>{label}</Text>}
    </Pressable>
  );
}

function SecondaryButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return <PrimaryButton label={label} onPress={onPress} disabled={disabled} secondary />;
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.chip, selected && styles.chipSelected]}>
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function Segment({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return <Pressable onPress={onPress} style={[styles.segment, selected && styles.segmentSelected]}><Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{label}</Text></Pressable>;
}

function Banner({ text, onClose }: { text: string; onClose?: () => void }) {
  return <View style={styles.banner}><Text style={styles.bannerText}>{text}</Text>{onClose ? <Pressable onPress={onClose}><Text style={styles.bannerClose}>×</Text></Pressable> : null}</View>;
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return <View style={styles.emptyState}><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.mutedText}>{text}</Text>{action}</View>;
}

function ProductCard({ product, qty, shopOpen, onAdd }: { product: Product; qty: number; shopOpen: boolean; onAdd: () => void }) {
  return (
    <View style={styles.productCard}>
      {product.image ? <Image source={{ uri: product.image }} style={styles.productImage} /> : <View style={styles.productDot}><Text style={styles.productDotText}>{product.name.slice(0, 1)}</Text></View>}
      <View style={styles.productBody}>
        <Text style={styles.cardTitle}>{product.name}</Text>
        {product.blurb ? <Text style={styles.smallMuted}>{product.blurb}</Text> : null}
        <Text style={styles.price}>{currency(product.price)}</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={onAdd} disabled={!product.available || !shopOpen} style={[styles.addButton, (!product.available || !shopOpen) && styles.disabledButton]}>
        <Text style={styles.addButtonText}>{qty ? `+  ${qty}` : !product.available ? "Sold out" : shopOpen ? "Add +" : "Closed"}</Text>
      </Pressable>
    </View>
  );
}

function StatusPill({ status }: { status: string }) {
  const good = ["ready", "delivered", "on_the_way", "picked_up", "assigned"].includes(status);
  return <View style={[styles.statusPill, good ? styles.statusGood : styles.statusWaiting]}><Text style={[styles.statusText, good ? styles.statusTextGood : styles.statusTextWaiting]}>{statusName(status)}</Text></View>;
}

function MoneyRow({ label, amount, strong }: { label: string; amount: number; strong?: boolean }) {
  return <View style={styles.spaceBetween}><Text style={[styles.mutedText, strong && styles.cardTitle]}>{label}</Text><Text style={[styles.money, strong && styles.cardTitle]}>{currency(amount)}</Text></View>;
}

function NavButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={onPress} style={styles.navItem}><View style={[styles.navIndicator, active && styles.navIndicatorActive]} /><Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text></Pressable>;
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return <View style={styles.statCard}><Text style={styles.statValue}>{value}</Text><Text style={styles.smallMuted}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: COLORS.paper },
  center: { flex: 1, backgroundColor: COLORS.paper, alignItems: "center", justifyContent: "center", gap: 12 },
  topbar: { paddingTop: Platform.OS === "ios" ? 56 : 36, paddingHorizontal: 22, paddingBottom: 15, backgroundColor: COLORS.paper, borderBottomWidth: 1, borderBottomColor: COLORS.line, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brand: { fontSize: 28, fontWeight: "900", letterSpacing: -1.6, color: COLORS.ink },
  logoDot: { color: COLORS.brand },
  topbarMeta: { color: COLORS.muted, fontSize: 12, marginTop: 1 },
  content: { flex: 1 },
  contentInner: { padding: 20, paddingBottom: 40 },
  bottomNav: { minHeight: 65, paddingBottom: Platform.OS === "ios" ? 15 : 5, paddingTop: 8, flexDirection: "row", justifyContent: "space-around", backgroundColor: COLORS.card, borderTopColor: COLORS.line, borderTopWidth: 1 },
  navItem: { alignItems: "center", justifyContent: "center", minWidth: 90, gap: 4 },
  navIndicator: { width: 23, height: 3, borderRadius: 3, backgroundColor: "transparent" },
  navIndicatorActive: { backgroundColor: COLORS.brand },
  navLabel: { color: COLORS.muted, fontSize: 11, fontWeight: "600" },
  navLabelActive: { color: COLORS.brandDark },
  cartButton: { backgroundColor: COLORS.ink, borderRadius: 22, paddingHorizontal: 14, paddingVertical: 11 },
  cartButtonText: { color: "#FFF", fontSize: 12, fontWeight: "700" },
  welcomePanel: { padding: 23, borderRadius: 24, backgroundColor: "#EEE5D8", marginBottom: 22 },
  eyebrow: { color: COLORS.brandDark, fontSize: 10, fontWeight: "800", letterSpacing: 1.8, marginBottom: 8 },
  welcomeTitle: { color: COLORS.ink, fontSize: 31, lineHeight: 36, fontWeight: "700", letterSpacing: -0.8 },
  welcomeCaption: { color: COLORS.muted, fontSize: 13, marginTop: 10, lineHeight: 19 },
  sectionTitle: { color: COLORS.ink, fontSize: 18, fontWeight: "700", letterSpacing: -0.3, marginTop: 22, marginBottom: 10 },
  pageTitle: { color: COLORS.ink, fontSize: 30, lineHeight: 36, fontWeight: "700", letterSpacing: -0.7, marginTop: 3 },
  pageSubtitle: { color: COLORS.muted, fontSize: 13, marginTop: 5, marginBottom: 15 },
  horizontalChips: { gap: 8, paddingRight: 8, paddingBottom: 6 },
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 7 },
  chip: { borderWidth: 1, borderColor: COLORS.line, backgroundColor: COLORS.card, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8 },
  chipSelected: { backgroundColor: COLORS.ink, borderColor: COLORS.ink },
  chipText: { color: COLORS.ink, fontSize: 12, fontWeight: "600" },
  chipTextSelected: { color: "#FFF" },
  inputBlock: { marginTop: 10 },
  label: { color: COLORS.muted, fontSize: 11, fontWeight: "700", marginBottom: 6 },
  input: { minHeight: 46, borderColor: COLORS.line, borderWidth: 1, borderRadius: 13, backgroundColor: COLORS.card, color: COLORS.ink, paddingHorizontal: 13, paddingVertical: 10, fontSize: 14 },
  shopCard: { flexDirection: "row", gap: 13, backgroundColor: COLORS.card, borderRadius: 19, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: COLORS.line, overflow: "hidden" },
  shopImage: { width: 76, minHeight: 82, borderRadius: 12, backgroundColor: COLORS.softGreen },
  shopBadge: { width: 50, height: 50, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  shopInitial: { color: COLORS.green, fontWeight: "800", fontSize: 21 },
  shopCardBody: { flex: 1, gap: 4 },
  spaceBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  cardTitle: { color: COLORS.ink, fontSize: 14, fontWeight: "700" },
  mutedText: { color: COLORS.muted, fontSize: 12, lineHeight: 18 },
  smallMuted: { color: COLORS.muted, fontSize: 10, lineHeight: 15 },
  rating: { color: COLORS.warning, fontSize: 11, fontWeight: "700" },
  shopMeta: { color: COLORS.green, fontSize: 10, fontWeight: "700", marginTop: 3 },
  sectionHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  backLink: { alignSelf: "flex-start", paddingVertical: 6, marginBottom: 8 },
  backLinkText: { color: COLORS.brandDark, fontWeight: "700", fontSize: 13 },
  shopDetailBanner: { flexDirection: "row", alignItems: "center", gap: 13, padding: 16, marginTop: 12, borderRadius: 18, backgroundColor: COLORS.softGreen },
  shopDetailImage: { width: 74, height: 74, borderRadius: 14 },
  productCard: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: COLORS.card, borderRadius: 16, borderWidth: 1, borderColor: COLORS.line, padding: 13, marginBottom: 9 },
  productImage: { width: 48, height: 48, borderRadius: 13, backgroundColor: COLORS.softOrange },
  productDot: { width: 40, height: 40, borderRadius: 13, backgroundColor: COLORS.softOrange, alignItems: "center", justifyContent: "center" },
  productDotText: { color: COLORS.brandDark, fontSize: 16, fontWeight: "800" },
  productBody: { flex: 1, gap: 3 },
  price: { color: COLORS.ink, fontSize: 13, fontWeight: "800", marginTop: 3 },
  addButton: { backgroundColor: COLORS.softGreen, borderRadius: 12, paddingHorizontal: 11, paddingVertical: 9 },
  addButtonText: { color: COLORS.green, fontWeight: "800", fontSize: 11 },
  orderCard: { backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.line, borderRadius: 18, padding: 15, marginBottom: 10, gap: 8 },
  orderItems: { color: COLORS.ink, fontSize: 12, lineHeight: 18 },
  statusPill: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 10 },
  statusGood: { backgroundColor: COLORS.softGreen },
  statusWaiting: { backgroundColor: "#F5EBDD" },
  statusText: { fontSize: 10, fontWeight: "700", textTransform: "capitalize" },
  statusTextGood: { color: COLORS.green },
  statusTextWaiting: { color: COLORS.warning },
  customerCode: { color: COLORS.brandDark, backgroundColor: COLORS.softOrange, borderRadius: 10, padding: 10, fontSize: 12, fontWeight: "800" },
  handoverCode: { color: COLORS.brandDark, fontSize: 21, fontWeight: "900", letterSpacing: 2, marginVertical: 8 },
  actionButtons: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 3 },
  primaryButton: { minHeight: 46, justifyContent: "center", alignItems: "center", backgroundColor: COLORS.brand, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 12, marginTop: 8 },
  primaryButtonText: { color: "#FFF", fontWeight: "800", fontSize: 13 },
  secondaryButton: { backgroundColor: COLORS.card, borderColor: COLORS.line, borderWidth: 1 },
  secondaryButtonText: { color: COLORS.ink },
  disabledButton: { opacity: 0.55 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.99 }] },
  actionPanel: { padding: 15, borderRadius: 18, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.line, marginBottom: 14 },
  vendorProduct: { padding: 12, marginTop: 10, borderRadius: 14, backgroundColor: COLORS.paper, borderWidth: 1, borderColor: COLORS.line },
  textAction: { paddingTop: 12, marginTop: 10, borderTopWidth: 1, borderTopColor: COLORS.line },
  textActionLabel: { color: COLORS.brandDark, fontWeight: "700", fontSize: 13 },
  removeAction: { paddingHorizontal: 10, paddingVertical: 11 },
  removeActionLabel: { color: COLORS.danger, fontSize: 11, fontWeight: "700" },
  formInset: { marginTop: 10, paddingTop: 5 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginBottom: 10 },
  statCard: { flexGrow: 1, minWidth: "46%", padding: 15, borderRadius: 16, backgroundColor: COLORS.card, borderColor: COLORS.line, borderWidth: 1 },
  statValue: { color: COLORS.ink, fontSize: 22, fontWeight: "800", marginBottom: 5 },
  emptyState: { padding: 22, alignItems: "flex-start", borderRadius: 18, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.line, gap: 7, marginTop: 8 },
  emptyTitle: { color: COLORS.ink, fontWeight: "800", fontSize: 15 },
  profileCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 17, backgroundColor: COLORS.card, borderRadius: 18, borderWidth: 1, borderColor: COLORS.line, marginTop: 15, marginBottom: 15 },
  profileAvatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.softOrange, alignItems: "center", justifyContent: "center" },
  profileInitial: { color: COLORS.brandDark, fontSize: 19, fontWeight: "800" },
  serverCard: { padding: 16, backgroundColor: COLORS.card, borderRadius: 18, borderWidth: 1, borderColor: COLORS.line, marginVertical: 15 },
  demoBox: { marginTop: 20, paddingTop: 16, borderTopWidth: 1, borderTopColor: COLORS.line },
  demoTitle: { color: COLORS.ink, fontSize: 12, fontWeight: "700", marginBottom: 10 },
  loginRoot: { flex: 1, backgroundColor: COLORS.paper },
  loginScroll: { padding: 22, paddingTop: Platform.OS === "ios" ? 68 : 45, paddingBottom: 40 },
  loginHero: { marginBottom: 21 },
  wordmark: { color: COLORS.ink, fontSize: 39, fontWeight: "900", letterSpacing: -2 },
  heroTitle: { color: COLORS.ink, fontSize: 30, fontWeight: "700", letterSpacing: -0.6, lineHeight: 35, marginTop: 13 },
  heroCopy: { color: COLORS.muted, fontSize: 13, lineHeight: 19, marginTop: 9, maxWidth: 300 },
  loginCard: { padding: 17, backgroundColor: COLORS.card, borderRadius: 22, borderWidth: 1, borderColor: COLORS.line },
  segmentRow: { flexDirection: "row", backgroundColor: COLORS.paper, padding: 4, borderRadius: 13, marginBottom: 15 },
  segment: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 38, borderRadius: 10 },
  segmentSelected: { backgroundColor: COLORS.card },
  segmentText: { color: COLORS.muted, fontSize: 12, fontWeight: "600" },
  segmentTextSelected: { color: COLORS.ink, fontWeight: "800" },
  banner: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, backgroundColor: "#F8E8E4", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, marginTop: 10 },
  bannerText: { color: COLORS.danger, fontSize: 12, flex: 1, lineHeight: 17 },
  bannerClose: { color: COLORS.danger, fontSize: 21, fontWeight: "500" },
  cartLine: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 11, borderBottomColor: COLORS.line, borderBottomWidth: 1 },
  quantityControl: { flexDirection: "row", alignItems: "center", gap: 8 },
  quantityButton: { width: 28, height: 28, borderRadius: 10, backgroundColor: COLORS.softGreen, alignItems: "center", justifyContent: "center" },
  quantityText: { color: COLORS.green, fontSize: 16, fontWeight: "700" },
  quantityValue: { color: COLORS.ink, minWidth: 12, textAlign: "center", fontSize: 12, fontWeight: "700" },
  totalCard: { backgroundColor: COLORS.card, padding: 16, borderRadius: 17, gap: 10, marginTop: 15, marginBottom: 9, borderWidth: 1, borderColor: COLORS.line },
  money: { color: COLORS.ink, fontSize: 12, fontWeight: "600" },
  separator: { height: 1, backgroundColor: COLORS.line, marginVertical: 2 },
  successCard: { padding: 16, borderRadius: 18, backgroundColor: COLORS.softGreen, marginBottom: 20 },
  successTitle: { color: COLORS.green, fontWeight: "800", fontSize: 14 },
});
