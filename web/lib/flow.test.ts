import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CITIES, demoCredentials } from "./catalog";

const base = process.env.HALO_URL ?? "http://127.0.0.1:3000";

async function api(path: string, init: RequestInit = {}, token = "") {
  const response = await fetch(`${base}/api/${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, data };
}

async function login(email: string) {
  const result = await api("auth", { method: "POST", body: JSON.stringify({ mode: "login", email, password: "halo123" }) });
  assert.equal(result.status, 200, JSON.stringify(result.data));
  return result.data as { token: string; user: { id: string; role: string } };
}

describe("live api", () => {
  it("hides the handover code from the rider and rejects a wrong code", async () => {
    const customer = await login("aanya@halo.app");
    const vendor = await login("rohit@halo.app");
    const email = `flow_rider_${Date.now()}@halo.app`;
    const registeredRider = await api("auth", {
      method: "POST",
      body: JSON.stringify({ mode: "register", role: "rider", name: "Flow Rider", email, password: "halo123", cityId: "bengaluru", vehicle: "Bike" }),
    });
    assert.equal(registeredRider.status, 200);
    const rider = registeredRider.data as { token: string };
    const online = await api("me", { method: "PATCH", body: JSON.stringify({ online: true }) }, rider.token);
    assert.equal(online.status, 200);
    const catalog = await api("catalog", {}, customer.token);
    const product = catalog.data.products.find((item: { shopId: string; available: boolean }) => item.shopId === "shop_bengaluru_food" && item.available);
    const placed = await api("orders", {
      method: "POST",
      body: JSON.stringify({
        shopId: "shop_bengaluru_food",
        items: [{ productId: product.id, qty: 1 }],
        address: { label: "Home", line: "14, 4th Cross, 12th Main", area: "Indiranagar", city: "Bengaluru", landmark: "Metro", phone: "9876543210" },
        payment: "cash",
      }),
    }, customer.token);
    assert.equal(placed.status, 200, JSON.stringify(placed.data));
    const id = placed.data.order.id as string;
    const code = placed.data.order.handoverCode as string;
    assert.match(code, /^\d{4}$/);

    for (const action of ["accept", "preparing", "ready"]) {
      const step = await api(`orders/${id}`, { method: "PATCH", body: JSON.stringify({ action }) }, vendor.token);
      assert.equal(step.status, 200, action);
    }
    for (const action of ["claim", "pickup", "enroute"]) {
      const step = await api(`orders/${id}`, { method: "PATCH", body: JSON.stringify({ action }) }, rider.token);
      assert.equal(step.status, 200, `${action} ${JSON.stringify(step.data)}`);
      assert.equal(step.data.order.handoverCode, undefined);
    }
    const wrong = await api(`orders/${id}`, { method: "PATCH", body: JSON.stringify({ action: "deliver", otp: "0000" }) }, rider.token);
    assert.equal(wrong.status, 400);
    const right = await api(`orders/${id}`, { method: "PATCH", body: JSON.stringify({ action: "deliver", otp: code }) }, rider.token);
    assert.equal(right.status, 200);
    assert.equal(right.data.order.status, "delivered");
    assert.equal(right.data.order.handoverCode, undefined);
  });

  it("keeps one customer's orders away from another", async () => {
    const email = `audit_${Date.now()}@halo.app`;
    const created = await api("auth", {
      method: "POST",
      body: JSON.stringify({ mode: "register", role: "customer", name: "Audit Guest", email, password: "halo123" }),
    });
    assert.equal(created.status, 200);
    const catalog = await api("catalog", {}, created.data.token);
    assert.equal(catalog.data.orders.length, 0);
    assert.equal(catalog.data.user.role, "customer");
  });

  it("stops a customer from cancelling another customer's order", async () => {
    const owner = await login("aanya@halo.app");
    const catalog = await api("catalog", {}, owner.token);
    const placed = catalog.data.orders.find((order: { status: string }) => order.status === "placed");
    assert.ok(placed);
    const email = `other_${Date.now()}@halo.app`;
    const other = await api("auth", {
      method: "POST",
      body: JSON.stringify({ mode: "register", role: "customer", name: "Other Guest", email, password: "halo123" }),
    });
    assert.equal(other.status, 200);
    const result = await api(`orders/${placed.id}`, { method: "PATCH", body: JSON.stringify({ action: "cancel" }) }, other.data.token);
    assert.equal(result.status, 400);
    const again = await api("catalog", {}, owner.token);
    const still = again.data.orders.find((order: { id: string }) => order.id === placed.id);
    assert.equal(still.status, "placed");
  });

  it("stops a shop from editing another shop's item", async () => {
    const vendor = await login("rohit@halo.app");
    const catalog = await api("catalog", {}, vendor.token);
    const foreign = catalog.data.products.find((product: { shopId: string }) => product.shopId !== "shop_bengaluru_food");
    const result = await api(`products/${foreign.id}`, { method: "PATCH", body: JSON.stringify({ price: 1 }) }, vendor.token);
    assert.equal(result.status, 404);
  });

  it("serves matching city-specific demo profiles, photos, menus, and orders", async () => {
    for (const city of CITIES) {
      const customer = await login(demoCredentials("customer", city.id).email);
      const vendor = await login(demoCredentials("vendor", city.id).email);
      const rider = await login(demoCredentials("rider", city.id).email);
      const [customerCatalog, vendorCatalog, riderCatalog] = await Promise.all([
        api("catalog", {}, customer.token),
        api("catalog", {}, vendor.token),
        api("catalog", {}, rider.token),
      ]);

      assert.equal(customerCatalog.status, 200);
      assert.equal(customerCatalog.data.user.cityId, city.id);
      assert.equal(customerCatalog.data.shops.length, 64);
      assert.equal(customerCatalog.data.products.length, 256);
      assert.ok(customerCatalog.data.shops.every((shop: { image?: string }) => Boolean(shop.image)));
      assert.ok(customerCatalog.data.products.every((product: { image?: string }) => Boolean(product.image)));
      assert.equal(vendorCatalog.data.user.shopId, `shop_${city.id}_food`);
      assert.ok(vendorCatalog.data.orders.some((order: { status: string }) => order.status === "placed"));
      assert.equal(riderCatalog.data.user.cityId, city.id);
      assert.ok(riderCatalog.data.orders.some((order: { status: string }) => order.status === "ready"));
    }

    const admin = await login(demoCredentials("admin").email);
    const adminCatalog = await api("catalog", {}, admin.token);
    assert.ok(adminCatalog.data.people.length >= CITIES.length * 3 + 1);
    assert.equal(adminCatalog.data.orders.filter((order: { id: string }) => order.id.startsWith("ord_demo_")).length, CITIES.length * 4);
  });
});
