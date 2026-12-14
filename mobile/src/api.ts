import * as SecureStore from "expo-secure-store";
import type { Address, Catalog, Order, Payment, Role, User } from "./types";

const API_URL_KEY = "halo_api_url";
const TOKEN_KEY = "halo_access_token";
const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

export type AuthInput = {
  mode: "login" | "register";
  email: string;
  password: string;
  role?: Role;
  name?: string;
  phone?: string;
  shopName?: string;
  category?: string;
  cityId?: string;
  area?: string;
  vehicle?: string;
};

type AuthResponse = { token: string; user: User };

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export async function getApiUrl() {
  const url = await getSavedApiUrl();
  if (!/^https:\/\/.+/i.test(url)) {
    throw new Error("Set a reachable HTTPS Halo API URL before signing in.");
  }
  return url;
}

export async function getSavedApiUrl() {
  const url = (await SecureStore.getItemAsync(API_URL_KEY)) || configuredUrl || "";
  return url.trim().replace(/\/+$/, "");
}

export async function saveApiUrl(value: string) {
  const normalized = value.trim().replace(/\/+$/, "");
  if (!/^https:\/\/.+/i.test(normalized)) {
    throw new Error("Use an HTTPS server URL, for example https://api.example.com");
  }
  await SecureStore.setItemAsync(API_URL_KEY, normalized);
  return normalized;
}

export async function getToken() {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setToken(token: string | null) {
  if (token) await SecureStore.setItemAsync(TOKEN_KEY, token);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

async function request<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const baseUrl = await getApiUrl();
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new Error(`Unable to reach Halo at ${baseUrl}. Check the server URL and network.`);
  }

  const payload = await response.json().catch(() => ({} as { error?: string }));
  if (!response.ok) {
    throw new ApiError("error" in payload && typeof payload.error === "string" ? payload.error : "The request could not be completed.", response.status);
  }
  return payload as T;
}

export function signIn(input: AuthInput) {
  return request<AuthResponse>("auth", { method: "POST", body: JSON.stringify(input) });
}

export async function loadCatalog(token: string) {
  return request<Catalog>("catalog", {}, token);
}

export async function signOut(token: string | null) {
  if (token) {
    await request<{ ok: boolean }>("logout", { method: "POST", body: "{}" }, token);
  }
  await setToken(null);
}

export function createOrder(
  token: string,
  input: { shopId: string; items: { productId: string; qty: number }[]; address: Address; payment: Payment; note: string; saveAddress: boolean },
) {
  return request<{ order: Order; user: User }>("orders", { method: "POST", body: JSON.stringify(input) }, token);
}

export function updateOrder(token: string, orderId: string, action: string, otp?: string) {
  return request<{ order: Order }>(
    `orders/${encodeURIComponent(orderId)}`,
    { method: "PATCH", body: JSON.stringify({ action, ...(otp ? { otp } : {}) }) },
    token,
  );
}

export function updateMe(token: string, input: { online?: boolean; cityId?: string }) {
  return request<{ user: User }>("me", { method: "PATCH", body: JSON.stringify(input) }, token);
}

export function updateShop(token: string, open: boolean) {
  return request<{ shop: { id: string; open: boolean } }>("shop", { method: "PATCH", body: JSON.stringify({ open }) }, token);
}

export function createProduct(token: string, input: { name: string; price: number; blurb: string }) {
  return request<{ product: { id: string } }>("products", { method: "POST", body: JSON.stringify(input) }, token);
}

export function updateProduct(token: string, productId: string, input: { name?: string; price?: number; blurb?: string; available?: boolean }) {
  return request<{ product: { id: string } }>(
    `products/${encodeURIComponent(productId)}`,
    { method: "PATCH", body: JSON.stringify(input) },
    token,
  );
}

export function deleteProduct(token: string, productId: string) {
  return request<{ ok: boolean }>(
    `products/${encodeURIComponent(productId)}`,
    { method: "DELETE" },
    token,
  );
}
