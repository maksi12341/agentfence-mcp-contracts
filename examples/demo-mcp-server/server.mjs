import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import {
  CallToolRequestSchema,
  JSONRPCRequestSchema,
} from "@modelcontextprotocol/core";

export function demo(fault = "secure") {
  const marked = new Set();
  return createServer(async (req, res) => {
    function reply(status, data) {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(data));
    }
    if (req.method !== "POST" || req.url !== "/mcp" || req.headers.origin)
      return reply(400);
    try {
      let body = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        body += part;
        if (body.length > 16384) return reply(413);
      }
      const rpc = JSONRPCRequestSchema.parse(JSON.parse(body));
      const { params, method } = CallToolRequestSchema.parse(rpc);
      const version = "2026-07-28";
      if (
        req.headers["mcp-method"] !== method ||
        req.headers["mcp-name"] !== params.name ||
        req.headers["mcp-protocol-version"] !== version ||
        params._meta?.["io.modelcontextprotocol/protocolVersion"] !== version ||
        !params._meta["io.modelcontextprotocol/clientInfo"] ||
        !params._meta["io.modelcontextprotocol/clientCapabilities"]
      )
        return reply(400);
      // Fixed claims simulate provider decisions without token generation or clock dependencies.
      const identities = {
        viewer: {},
        admin: {},
        other: {},
        guest: {},
        expired: { expired: true },
        audience: { audience: "another-service" },
        issuer: { issuer: "another-provider" },
        revoked: { revoked: true },
      };
      const candidate = Object.keys(identities).find(
        (id) => req.headers.authorization === "Bearer synthetic-" + id,
      );
      const claims = {
        audience: "demo",
        issuer: "fixture",
        ...identities[candidate],
      };
      const identity =
        claims.expired ||
        claims.revoked ||
        claims.audience !== "demo" ||
        claims.issuer !== "fixture"
          ? undefined
          : candidate;
      if (!identity && fault !== "auth") return reply(401);
      const tenant = identity === "other" ? "blue" : "red";
      const document = params.arguments?.document;
      if (!["blue-1", "red-1"].includes(document)) return reply(400);
      if (
        identity === "guest" ||
        (document !== tenant + "-1" && fault !== "tenant")
      )
        return reply(403);
      let structuredContent;
      if (params.name === "mark_document") {
        if (identity !== "admin" && fault !== "role") return reply(403);
        marked.add(document);
        structuredContent = { marked: marked.has(document) };
      } else if (params.name === "read_document") {
        structuredContent = {
          document,
          tenant: fault === "object" ? "unexpected" : document.split("-")[0],
        };
      } else return reply(404);
      reply(200, {
        jsonrpc: "2.0",
        id: rpc.id,
        result: { content: [], structuredContent },
      });
    } catch {
      reply(400);
    }
  });
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  demo(process.argv[2]).listen(38381, "127.0.0.1", () =>
    console.log("Synthetic fixture on 127.0.0.1:38381"),
  );
}
