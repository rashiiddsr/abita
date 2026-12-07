/** GET /api/v1/events: Server-Sent Events stream for the admin dashboard & staff app (see core/events.ts). */
import { Controller, Get, Req, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Request, Response } from "express";
import { bus, type Evt } from "../core/events";
import { scopeUnits } from "../core/auth";
import { HttpError } from "../core/http";
import { authenticate, Public } from "../common/nest";

const PING_MS = 15_000;
// The connection is closed periodically (on restart the server waits for open streams to finish);
// EventSource reconnects automatically and missed events are resent via Last-Event-ID.
const MAX_LIFETIME_MS = 25_000;

@ApiTags("Real-time")
@Controller()
export class RealtimeController {
  @Public() // authenticate manually so errors are still JSON before the stream opens
  @Get("events")
  async events(@Req() req: Request, @Res() res: Response) {
    let user;
    try {
      user = await authenticate(req);
    } catch (e) {
      const err = e as HttpError;
      res.status(err.status ?? 401).json({ detail: err.detail ?? "Silakan login terlebih dahulu." });
      return;
    }
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform", // no-transform: the proxy (Next.js) doesn't gzip & buffer the stream
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    const send = (e: Evt) => res.write(`id: ${e.id}\ndata: ${JSON.stringify(e)}\n\n`);
    const sub = { userId: user.id, role: user.role, units: scopeUnits(user), push: send };
    const last = (req.headers["last-event-id"] as string | undefined) ?? (req.query.last as string | undefined) ?? null;
    res.write("retry: 3000\n\n");
    // Missed events are resent; if no longer complete (API restarted / buffer overrun), the client reloads all data.
    if (last && !bus.covers(last)) res.write("event: reset\ndata: {}\n\n");
    else for (const e of bus.since(sub, last)) send(e);
    res.write(`id: ${bus.cursor()}\nevent: ready\ndata: {}\n\n`);
    const off = bus.subscribe(sub);
    const ping = setInterval(() => res.write(": ping\n\n"), PING_MS);
    const end = setTimeout(() => res.end(), MAX_LIFETIME_MS);
    req.on("close", () => {
      off();
      clearInterval(ping);
      clearTimeout(end);
    });
  }
}
