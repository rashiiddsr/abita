/**
 * OpenAPI (Swagger) docs from the zod schemas in src/shared.
 * Body/query: just `@Body({ schema: X })` (Nest reads the schema); responses: `@Returns(X)`.
 */
import { applyDecorators, type INestApplication } from "@nestjs/common";
import { ApiBody, ApiConsumes, ApiResponse, DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { ApiErrorBody } from "../shared";
import { z, type ZodType } from "zod";
import { COOKIE_NAME } from "../core/auth";
import { settings } from "../core/config";

export const DOCS_PATH = "api/docs";

/** Endpoint success response. `list` = array of the schema; `status` defaults to 200 (201 for POST without @HttpCode(200)). */
export const Returns = (schema: ZodType, opts: { list?: boolean; status?: number; description?: string } = {}) =>
  applyDecorators(ApiResponse({ status: opts.status ?? 200, description: opts.description ?? "Success", standardSchema: opts.list ? z.array(schema) : schema }));

/** multipart/form-data upload: field name -> "file" | "files" | text field description. */
export const Upload = (fields: Record<string, "file" | "files" | string>, required: string[] = []) =>
  applyDecorators(
    ApiConsumes("multipart/form-data"),
    ApiBody({
      schema: {
        type: "object",
        required,
        properties: Object.fromEntries(
          Object.entries(fields).map(([k, v]) => [
            k,
            v === "file" ? { type: "string", format: "binary" } : v === "files" ? { type: "array", items: { type: "string", format: "binary" } } : { type: "string", description: v },
          ]),
        ),
      },
    }),
  );

const ERRORS: Record<number, string> = {
  401: "Not logged in / session expired",
  403: "Role not allowed, or the password from admin/email has not been changed yet",
  422: 'Validation failed: {"detail": [{loc, msg, type}]}',
  429: "Too many requests (see the Retry-After header)",
};

export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle("ABiTA API")
    .setDescription(
      [
        `Face attendance API of ${settings.ORG_NAME}. All endpoints are under \`/api/v1\`.`,
        "",
        "**Authentication**: the dashboard & staff app use the httpOnly cookie `" + COOKIE_NAME + "` (from `POST /auth/web-login` or `/auth/app-login`). Sign in to the app first; \"Try it out\" on this page then uses the same cookie.",
        "",
        '**Errors**: always `{"detail": "message"}`; validation (422) holds a list of `{loc, msg, type}`.',
        "",
        "**Paginated lists**: `limit` & `offset`, total in the `X-Total-Count` header.",
        "",
        "**Real-time**: `GET /events` (Server-Sent Events).",
      ].join("\n"),
    )
    .setVersion("1.0")
    .addServer("/", "This server")
    .addCookieAuth(COOKIE_NAME, { type: "apiKey", in: "cookie", name: COOKIE_NAME }, "cookie")
    .addSecurityRequirements("cookie")
    .build();
  const document = SwaggerModule.createDocument(app, config, { operationIdFactory: (controller, method) => `${controller.replace(/Controller$/, "")}_${method}` });
  // common errors that apply to every endpoint
  const err = z.toJSONSchema(ApiErrorBody, { target: "openapi-3.0" }) as Record<string, unknown>;
  delete err.$schema;
  document.components = { ...document.components, schemas: { ...document.components?.schemas, ApiError: err } };
  for (const item of Object.values(document.paths))
    for (const op of Object.values(item) as { responses?: Record<string, unknown>; security?: unknown[] }[]) {
      if (!op?.responses) continue;
      for (const [code, description] of Object.entries(ERRORS)) {
        if (code !== "422" && code !== "429" && Array.isArray(op.security) && op.security.length === 0) continue; // public endpoint
        op.responses[code] ??= { description, content: { "application/json": { schema: { $ref: "#/components/schemas/ApiError" } } } };
      }
    }
  SwaggerModule.setup(DOCS_PATH, app, document, {
    jsonDocumentUrl: `${DOCS_PATH}/openapi.json`,
    yamlDocumentUrl: `${DOCS_PATH}/openapi.yaml`,
    customSiteTitle: "ABiTA API · Documentation",
    swaggerOptions: { persistAuthorization: true, docExpansion: "none", filter: true, tagsSorter: "alpha", displayRequestDuration: true, validatorUrl: null }, // no online validator badge
  });
  return document;
}
