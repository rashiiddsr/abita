/**
 * "On the wire" type: values an API handler may return for response type T.
 * Dates from the database are serialized to ISO strings by JSON, so string fields may be a Date.
 * API mappers use `: Wire<User>` so missing/misnamed/extra fields fail at compile time.
 */
export type Wire<T> = T extends string
  ? string extends T
    ? string | Date
    : T
  : T extends (infer U)[]
    ? Wire<U>[]
    : T extends object
      ? { [K in keyof T]: Wire<T[K]> }
      : T;
