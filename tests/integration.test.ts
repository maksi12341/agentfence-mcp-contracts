import { it, expect, afterEach, vi } from "vitest";
import { createServer, type Server } from "node:http";
import { once } from "node:events";
import { parseEnv } from "node:util";
import { demo } from "../examples/demo-mcp-server/server.mjs";
import { run, exitCode, render } from "../src/index.js";
import { read } from "../src/config.js";
import { formats } from "../src/report.js";
const servers: Server[] = [];
async function setup(
  server: Server,
  file = "multi-tenant/config",
  timeoutMs = 3000,
) {
  servers.push(server);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw Error();
  const cfg = JSON.parse(read("examples/" + file + ".json"));
  cfg.target = { url: "http://127.0.0.1:" + address.port + "/mcp", timeoutMs };
  for (const [k, v] of Object.entries(
    parseEnv(read("examples/demo-mcp-server/demo.env")),
  ))
    vi.stubEnv(k, v);
  return cfg;
}
afterEach(() => {
  for (const server of servers.splice(0)) {
    server.close();
    server.closeAllConnections();
  }
  vi.unstubAllEnvs();
});
it.each([
  ["secure", 0],
  ["tenant", 2],
  ["auth", 6],
  ["object", 3],
] as const)("checks tenant suite %s", async (mode, count) => {
  const result = await run(JSON.stringify(await setup(demo(mode))));
  expect(result.findings.filter((r) => r.status === "fail")).toHaveLength(
    count,
  );
  expect(exitCode(result.findings)).toBe(count ? 1 : 0);
});
it.each(["secure", "role"])("checks write restrictions %s", async (mode) => {
  const source = JSON.stringify(await setup(demo(mode), "basic/write"));
  await expect(run(source)).rejects.toThrow(/write/);
  const rows = (await run(source, { write: true })).findings;
  expect(rows.map((r) => r.status)).toEqual([
    mode === "role" ? "fail" : "pass",
    "pass",
  ]);
});
it("resolves every credential before sending anything", async () => {
  let calls = 0;
  const c = await setup(
    createServer(() => {
      calls++;
    }),
  );
  vi.stubEnv("AF_REVOKED", undefined);
  await expect(run(JSON.stringify(c))).rejects.toThrow();
  expect(calls).toBe(0);
});
it.each([
  "timeout",
  "redirect",
  "oversized",
  "unsupported",
  "ambiguous",
  "network",
  "unavailable",
  "bad-id",
  "tool-error",
  "missing",
  "invalid",
  "conflict",
  "pending",
  "echo",
  "bad-status",
])("handles %s safely", async (mode) => {
  let calls = 0;
  const secret = "synthetic-viewer";
  const server = createServer((req, res) => {
    calls++;
    if (mode === "timeout") return;
    if (mode === "network") return req.socket.destroy();
    if (mode === "redirect") {
      res.writeHead(307, { location: "/other" });
      return res.end();
    }
    res.writeHead(
      mode === "unavailable" ? 503 : mode === "bad-status" ? 404 : 200,
      {
        "content-type":
          mode === "unsupported" ? "text/event-stream" : "application/json",
      },
    );
    if (mode === "oversized") return res.end("a".repeat(65537));
    if (mode === "invalid") return res.end(secret);
    const result = {
      inputRequired: mode === "pending" ? {} : undefined,
      content: [],
      structuredContent: mode === "missing" ? undefined : { data: secret },
      isError: mode === "tool-error",
    };
    res.end(
      JSON.stringify({
        jsonrpc: "2.0",
        id: mode === "bad-id" ? "different" : "read-viewer",
        result: mode === "ambiguous" ? {} : result,
        error: mode === "conflict" ? { code: 0, message: secret } : undefined,
      }),
    );
  });
  const c = await setup(
    server,
    "basic/config",
    mode === "timeout" ? 150 : 1500,
  );
  c.tests.shift();
  const { findings } = await run(JSON.stringify(c));
  expect(calls).toBe(1);
  expect(findings[0]?.observed).toBe(
    mode === "echo"
      ? "wrong-object"
      : [
            "bad-id",
            "tool-error",
            "missing",
            "invalid",
            "conflict",
            "pending",
            "bad-status",
          ].includes(mode)
        ? "ambiguous"
        : mode,
  );
  expect(exitCode(findings)).toBe(mode === "echo" ? 1 : 2);
  for (const format of formats) {
    const report = render(findings, format);
    expect(report).not.toContain(secret);
    expect(report).not.toContain("red-1");
  }
});
