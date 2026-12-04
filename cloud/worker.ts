import { Container, getContainer } from "@cloudflare/containers";

interface Env {
  HANDLE: DurableObjectNamespace<Handle>;
  MCP_KEY: string;
  HANDLE_NEMLIG_LOGIN?: string;
  HANDLE_BILKATOGO_LOGIN?: string;
  HANDLE_REMA1000_LOGIN?: string;
  HANDLE_STORES?: string;
}

export class Handle extends Container<Env> {
  defaultPort = 8080;
  sleepAfter = "15m";

  constructor(ctx: DurableObjectState<{}>, env: Env) {
    super(ctx, env);
    const pass = ["HANDLE_NEMLIG_LOGIN", "HANDLE_BILKATOGO_LOGIN", "HANDLE_REMA1000_LOGIN", "HANDLE_STORES"] as const;
    this.envVars = Object.fromEntries(pass.filter((k) => env[k]).map((k) => [k, env[k]!]));
  }
}

// Auth: the key as `Authorization: Bearer <key>` or `X-API-Key: <key>` (claude.ai "API key"),
// or in the path, https://<worker>/<MCP_KEY>/mcp.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const key = env.MCP_KEY?.trim();
    const url = new URL(request.url);
    const sent = request.headers.get("X-API-Key") ?? request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (key && url.pathname.startsWith(`/${key}/`)) url.pathname = url.pathname.slice(key.length + 1);
    else if (!key || sent?.trim() !== key) return new Response("Not found", { status: 404 });
    return getContainer(env.HANDLE).fetch(new Request(url, request));
  },
};
