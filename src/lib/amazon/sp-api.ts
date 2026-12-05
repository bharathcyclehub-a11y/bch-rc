/**
 * Amazon Selling Partner API (SP-API) Client
 *
 * Handles Login with Amazon (LWA) OAuth 2.0 token refreshes and
 * authenticated calls to Amazon SP-API endpoints for Amazon India.
 */

import type {
  AmazonOrder,
  AmazonOrderItem,
  GetOrderItemsResponse,
  GetOrdersResponse,
} from "./types";

const LWA_TOKEN_URL = "https://api.amazon.com/auth/o2/token";
export const DEFAULT_MARKETPLACE_ID = "A21TJRUUN4KGV"; // Amazon India (amazon.in)
export const DEFAULT_SP_API_ENDPOINT = "https://sellingpartnerapi-eu.amazon.com"; // EU/India Gateway

interface CachedToken {
  accessToken: string;
  expiresAt: number; // Unix timestamp ms
}

let cachedLwaToken: CachedToken | null = null;

export function getAmazonConfig() {
  const clientId =
    process.env.AMAZON_SP_API_CLIENT_ID || process.env.AMAZON_CLIENT_ID || "";
  const clientSecret =
    process.env.AMAZON_SP_API_CLIENT_SECRET || process.env.AMAZON_CLIENT_SECRET || "";
  const refreshToken =
    process.env.AMAZON_SP_API_REFRESH_TOKEN || process.env.AMAZON_REFRESH_TOKEN || "";
  const marketplaceId =
    process.env.AMAZON_MARKETPLACE_ID || DEFAULT_MARKETPLACE_ID;
  const endpoint =
    process.env.AMAZON_SP_API_ENDPOINT || DEFAULT_SP_API_ENDPOINT;

  const isConfigured = Boolean(clientId && clientSecret && refreshToken);

  return {
    clientId,
    clientSecret,
    refreshToken,
    marketplaceId,
    endpoint,
    isConfigured,
  };
}

/**
 * Exchange the long-lived LWA Refresh Token for a short-lived Access Token.
 * Tokens are valid for 1 hour; we cache and refresh 5 minutes before expiry.
 */
export async function getLwaAccessToken(): Promise<string> {
  const config = getAmazonConfig();
  if (!config.isConfigured) {
    throw new Error(
      "Amazon SP-API credentials are not configured in environment variables (AMAZON_CLIENT_ID, AMAZON_CLIENT_SECRET, AMAZON_REFRESH_TOKEN)."
    );
  }

  const now = Date.now();
  if (cachedLwaToken && cachedLwaToken.expiresAt > now + 5 * 60 * 1000) {
    return cachedLwaToken.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: config.refreshToken,
    client_id: config.clientId,
    client_secret: config.clientSecret,
  });

  const res = await fetch(LWA_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(
      `Failed to refresh Amazon LWA Access Token (HTTP ${res.status}): ${errorText}`
    );
  }

  const data = (await res.json()) as {
    access_token: string;
    expires_in: number;
    token_type: string;
  };

  cachedLwaToken = {
    accessToken: data.access_token,
    expiresAt: now + data.expires_in * 1000,
  };

  return data.access_token;
}

/**
 * Make an authenticated call to an SP-API endpoint.
 */
export async function fetchSpApi<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined>
): Promise<T> {
  const config = getAmazonConfig();
  const accessToken = await getLwaAccessToken();

  let url = `${config.endpoint}${path}`;
  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        searchParams.append(key, String(value));
      }
    }
    const qs = searchParams.toString();
    if (qs) {
      url += (url.includes("?") ? "&" : "?") + qs;
    }
  }

  const res = await fetch(url, {
    method: "GET",
    headers: {
      "x-amz-access-token": accessToken,
      "user-agent": "POCKET-RC-DASHBOARD/1.0 (Language=Node.js)",
      Accept: "application/json",
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Amazon SP-API Error (HTTP ${res.status} on ${path}): ${errText}`);
  }

  return (await res.json()) as T;
}

export interface FetchOrdersOptions {
  createdAfter?: Date | string;
  orderStatuses?: string[]; // e.g. ["Unshipped", "PartiallyShipped", "Shipped"]
  nextToken?: string;
  maxResultsPerPage?: number;
}

/**
 * Fetch orders from Amazon SP-API v0
 */
export async function getAmazonOrders(
  options: FetchOrdersOptions = {}
): Promise<{ orders: AmazonOrder[]; nextToken?: string }> {
  const config = getAmazonConfig();
  const createdAfterStr = options.createdAfter
    ? options.createdAfter instanceof Date
      ? options.createdAfter.toISOString()
      : options.createdAfter
    : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(); // Default to last 30 days

  const statuses = options.orderStatuses || ["Unshipped", "PartiallyShipped", "Shipped"];

  const params: Record<string, string | number | undefined> = {
    MarketplaceIds: config.marketplaceId,
    OrderStatuses: statuses.join(","),
  };

  if (options.nextToken) {
    params.NextToken = options.nextToken;
  } else {
    params.CreatedAfter = createdAfterStr;
    if (options.maxResultsPerPage) {
      params.MaxResultsPerPage = options.maxResultsPerPage;
    }
  }

  const res = await fetchSpApi<GetOrdersResponse>("/orders/v0/orders", params);

  return {
    orders: res.payload?.Orders || [],
    nextToken: res.payload?.NextToken,
  };
}

/**
 * Fetch line items for a specific Amazon order
 */
export async function getAmazonOrderItems(
  amazonOrderId: string
): Promise<AmazonOrderItem[]> {
  const res = await fetchSpApi<GetOrderItemsResponse>(
    `/orders/v0/orders/${encodeURIComponent(amazonOrderId)}/orderItems`
  );

  return res.payload?.OrderItems || [];
}
