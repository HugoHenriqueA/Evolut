/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as evolut from "../evolut.js";
import type * as http from "../http.js";
import type * as insights from "../insights.js";
import type * as usage from "../usage.js";
import type * as terms from "../terms.js";
import type * as product from "../product.js";
import type * as finance from "../finance.js";
import type * as support from "../support.js";
import type * as notifications from "../notifications.js";
import type * as business from "../business.js";
import type * as asaasBusiness from "../asaasBusiness.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  evolut: typeof evolut;
  http: typeof http;
  insights: typeof insights;
  usage: typeof usage;
  terms: typeof terms;
  product: typeof product;
  finance: typeof finance;
  support: typeof support;
  notifications: typeof notifications;
  business: typeof business;
  asaasBusiness: typeof asaasBusiness;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
};
