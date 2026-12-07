// /api/v1 data shapes: single source in packages/shared (the same zod schemas the API uses for validation & Swagger).
// Rename a field there -> typecheck fails at every usage here.
export type * from "../../../shared";
export type { AppNotification as Notification, AttendanceOut as Attendance, LeaveOut as Leave, SwapOut as Swap } from "../../../shared";
