/**
 * ABiTA API contract (response & body types) for admin/ and staff/. Only types are used (export type),
 * so zod stays out of the bundle. Copy of backend/src/shared; change both together when the contract changes.
 */
export * from "./common";
export * from "./requests";
export * from "./responses";
export type { Wire } from "./wire";
