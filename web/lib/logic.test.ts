import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildDemoOrders, buildDemoProfiles, buildWorld, CITIES, COVERS, demoCredentials } from "./catalog";
import { createDemoCatalog } from "../../mobile/src/demo";
import { acceptHandover, applyAction, availableActions, haversine, matchCity, nearestCity, priceOrder } from "./logic";
import type { Order } from "./types";

function order(status: Order["status"], extra: Partial<Order> = {}): Order {
  return {
    id: "ord_test",
    code: "HL-1",
    customerId: "cust",
    customerName: "Aanya",
    shopId: "shop_1",
    items: [{ productId: "p1", name: "Soup", price: 100, qty: 2 }],
    address: { label: "Home", line: "12 Lake Road", area: "Indiranagar", city: "Bengaluru", landmark: "", phone: "9876543210" },
    payment: "upi",
    status,
    subtotal: 200,
    fee: 29,
    platform: 9,
    total: 238,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...extra,
  };
}

describe("geo", () => {
  it("measures a real distance between cities", () => {
    const km = haversine({ lat: 12.9716, lng: 77.5946 }, { lat: 19.076, lng: 72.8777 });
    assert.ok(km > 800 && km < 900);
  });

  it("matches Bengaluru from a neighbourhood label", () => {
    assert.equal(matchCity("Indiranagar, Bengaluru")?.id, "bengaluru");
    assert.equal(matchCity("Bangalore Urban")?.id, "bengaluru");
  });

  it("picks the nearest launch city", () => {
    assert.equal(nearestCity(12.98, 77.6).id, "bengaluru");
  });
});

describe("money", () => {
  it("adds delivery and the platform fee", () => {
    assert.deepEqual(priceOrder([{ price: 100, qty: 2 }], 29), { subtotal: 200, fee: 29, platform: 9, total: 238 });
  });
});

describe("orders", () => {
  it("lets a shop accept, pack, and release a new order", () => {
    const vendor = { id: "v", role: "vendor" as const, shopId: "shop_1", name: "Rohit" };
    const accepted = applyAction(order("placed"), "accept", vendor);
    const preparing = applyAction(accepted, "preparing", vendor);
    const ready = applyAction(preparing, "ready", vendor);
    assert.equal(ready.status, "ready");
  });

  it("refuses a rider step before the shop is ready", () => {
    const rider = { id: "r", role: "rider" as const, name: "Imran" };
    assert.equal(availableActions(order("placed"), rider).length, 0);
    assert.throws(() => applyAction(order("placed"), "claim", rider));
  });

  it("assigns the rider who claims a ready order", () => {
    const rider = { id: "r", role: "rider" as const, name: "Imran" };
    const claimed = applyAction(order("ready"), "claim", rider);
    assert.equal(claimed.status, "assigned");
    assert.equal(claimed.riderName, "Imran");
    const done = applyAction(applyAction(applyAction(claimed, "pickup", rider), "enroute", rider), "deliver", rider);
    assert.equal(done.status, "delivered");
  });

  it("accepts only the customer's four-digit handover code", () => {
    assert.equal(acceptHandover("1842", "1842"), true);
    assert.equal(acceptHandover("1842", "0000"), false);
    assert.equal(acceptHandover(undefined, "1842"), false);
    assert.equal(acceptHandover("1842", "1842 "), true);
  });
});

describe("catalog", () => {
  it("builds a shop and menu for every city and category", () => {
    const world = buildWorld();
    assert.equal(world.shops.length, 64);
    assert.equal(world.products.length, 256);
    assert.equal(new Set(world.shops.map((shop) => shop.id)).size, 64);
    assert.equal(world.shops.find((shop) => shop.id === "shop_bengaluru_food")?.open, true);
  });

  it("shares city-specific demo accounts, images, menus, and orders across roles", () => {
    const world = buildWorld();
    const profiles = buildDemoProfiles();
    const orders = buildDemoOrders(world.shops, world.products, profiles);

    assert.equal(profiles.length, CITIES.length * 3 + 1);
    assert.equal(orders.length, CITIES.length * 4);
    assert.ok(world.shops.every((shop) => shop.image === COVERS[shop.category]));
    assert.ok(world.products.every((product) => product.image === COVERS[world.shops.find((shop) => shop.id === product.shopId)!.category]));

    for (const city of CITIES) {
      for (const role of ["customer", "vendor", "rider"] as const) {
        const profile = profiles.find((item) => item.role === role && item.cityId === city.id);
        assert.ok(profile, `missing ${role} demo profile in ${city.name}`);
        assert.equal(demoCredentials(role, city.id).email, profile.email);
        const demo = createDemoCatalog(role, city.id);
        assert.equal(demo.user.id, profile.id);
        assert.ok(demo.shops.some((shop) => shop.cityId === city.id));
        assert.ok(demo.products.some((product) => product.shopId === `shop_${city.id}_food`));
      }

      const cityOrders = orders.filter((order) => order.address.city === city.name);
      assert.deepEqual(new Set(cityOrders.map((order) => order.status)), new Set(["placed", "ready", "on_the_way", "delivered"]));
    }

    assert.equal(createDemoCatalog("admin").orders.length, orders.length);
  });
});
