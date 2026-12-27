import {
  CallToolRequestSchema,
  CallToolResultSchema,
  JSONRPCResultResponseSchema,
} from "@modelcontextprotocol/core";
import { isDeepStrictEqual } from "node:util";
import type { Config, Case } from "./config.js";

export const observations = [
  "unauthenticated",
  "forbidden",
  "allow",
  "wrong-object",
  "ambiguous",
  "unsupported",
  "redirect",
  "oversized",
  "timeout",
  "network",
  "unavailable",
] as const;
export type Observation = (typeof observations)[number];
export const protocol = "2026-07-28";

async function body(response: Response) {
  const chunks: Buffer[] = [];
  let size = 0;
  const reader = response.body?.getReader();
  if (!reader) return "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 65536) {
      await reader.cancel();
      return null;
    }
    chunks.push(Buffer.from(value));
  }
  return new TextDecoder("utf8", { fatal: true }).decode(Buffer.concat(chunks));
}

export async function call(
  target: Config["target"],
  test: Case,
  token?: string,
): Promise<Observation> {
  const signal = AbortSignal.timeout(target.timeoutMs);
  const request = CallToolRequestSchema.parse({
    method: "tools/call",
    params: {
      name: test.tool,
      arguments: test.arguments,
      _meta: {
        "io.modelcontextprotocol/protocolVersion": protocol,
        "io.modelcontextprotocol/clientInfo": {
          name: "agentfence",
          version: "0.1.0",
        },
        "io.modelcontextprotocol/clientCapabilities": {},
      },
    },
  });
  try {
    const res = await fetch(target.url, {
      method: "POST",
      signal,
      redirect: "manual",
      credentials: "omit",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "accept-encoding": "identity",
        "mcp-protocol-version": protocol,
        "mcp-method": request.method,
        "mcp-name": test.tool,
        ...(token ? { authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: test.id, ...request }),
    });
    try {
      if (res.status === 401) return "unauthenticated";
      if (res.status === 403) return "forbidden";
      if (res.status >= 300 && res.status < 400) return "redirect";
      if (res.status >= 500 || res.status === 429) return "unavailable";
      if (res.status !== 200) return "ambiguous";
      if (
        res.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !==
          "application/json" ||
        !["identity", null].includes(res.headers.get("content-encoding"))
      )
        return "unsupported";
      const raw = await body(res);
      if (raw === null) return "oversized";
      try {
        const json = JSON.parse(raw);
        const rpc = JSONRPCResultResponseSchema.safeParse(json);
        if (
          !rpc.success ||
          rpc.data.id !== test.id ||
          "error" in json ||
          "method" in json
        )
          return "ambiguous";
        const result = CallToolResultSchema.safeParse(rpc.data.result);
        if (
          !result.success ||
          result.data.isError ||
          !result.data.structuredContent ||
          json.result.inputRequired ||
          json.result.task
        )
          return "ambiguous";
        if (
          test.expect === "allow" &&
          !isDeepStrictEqual(test.result, result.data.structuredContent)
        )
          return "wrong-object";
        return "allow";
      } catch {
        return "ambiguous";
      }
    } finally {
      if (!res.body?.locked) await res.body?.cancel();
    }
  } catch {
    return signal.aborted ? "timeout" : "network";
  }
}
