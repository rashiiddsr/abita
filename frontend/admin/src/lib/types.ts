// /api/v1 data shapes: single source in packages/shared (the same zod schemas the API uses for validation & Swagger).
// Rename a field there -> typecheck fails at every use here.
export type * from "../../../shared";
