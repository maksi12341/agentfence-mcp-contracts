import { unlinkSync } from "node:fs";
import { it, expect, describe, vi, afterEach } from "vitest";
import { parse, read, save, preflight, levels } from "../src/config.js";
import { assess, exitCode } from "../src/engine.js";
import { render, formats } from "../src/report.js";
import { stringify } from "yaml";
const source = read("examples/basic/config.json");
const basic = JSON.parse(source);
const cfg = parse(source);
const test = cfg.tests[0]!;
afterEach(() => vi.unstubAllEnvs());
describe("manifest", () => {
  it("normalizes YAML and JSON with conservative defaults", () => {
    expect(parse(stringify(basic))).toEqual(cfg);
    expect(cfg.failOn).toBe("low");
    expect(cfg.target.timeoutMs).toBe(3000);
  });
  it.each([
    "version: 1\nversion: 1",
    "x: &abc 1",
    "x: !!js/function bad",
    "constructor: a",
    "x: " + "[".repeat(40) + "]".repeat(40),
    "a".repeat(262145),
    "x: [",
  ])("rejects unsafe input %#", (v) => expect(() => parse(v)).toThrow());
  it.each([
    { version: 2 },
    { authorizedSyntheticTarget: false },
    { tests: [] },
    { secret: "leak" },
    { identities: [] },
    { tests: [test, test] },
    { tests: [{ ...test, expect: "allow" }] },
    { tests: [{ ...test, effect: "write" }, basic.tests[1]] },
    { tests: [{ ...test, identity: "absent" }] },
    { tests: [{ ...test, result: {} }] },
    { tests: [{ ...test, tool: "bad\nname" }] },
  ])("rejects invalid manifest %#", (change) =>
    expect(() => parse(JSON.stringify({ ...basic, ...change }))).toThrow(),
  );
  it.each([
    "http://localhost/mcp",
    "file:///tmp",
    "https://u:p@example.org/",
    "http://127.1/",
    "https://example.org/?token=a",
    "invalid",
  ])("rejects unsafe URL %s", (url) =>
    expect(() =>
      parse(JSON.stringify({ ...basic, target: { url } })),
    ).toThrow(),
  );
  it("blocks accidental network use and edits", () => {
    const c = parse(source);
    c.target.url = "https://example.org/mcp";
    vi.stubEnv("AF_VIEWER", "demo");
    expect(() => preflight(c, {})).toThrow(/origin/);
    c.tests[0]!.effect = "destructive";
    const remote = "https://example.org";
    expect(() => preflight(c, { remote })).toThrow(/write/);
    expect(() => preflight(c, { remote, write: true })).toThrow(/destructive/);
    expect(preflight(c, { remote, write: true, destructive: true }).size).toBe(
      1,
    );
  });
  it("rejects malformed, missing or shared credentials", () => {
    for (const token of ["", "bad\nvalue", undefined]) {
      vi.stubEnv("AF_VIEWER", token);
      expect(() => preflight(cfg, {})).toThrow(/credential/);
    }
    vi.stubEnv("AF_VIEWER", "synthetic");
    vi.stubEnv("AF_ADMIN", "synthetic");
    expect(() =>
      preflight(parse(read("examples/basic/write.json")), { write: true }),
    ).toThrow(/Distinct/);
  });
  it("rejects unsafe files", () => {
    const file = "results." + crypto.randomUUID();
    save(file, "original");
    try {
      expect(() => read("examples")).toThrow();
      for (const path of ["../test", "CON", "a:b", file])
        expect(() => save(path, "bad")).toThrow();
      expect(read(file)).toEqual("original\n");
    } finally {
      unlinkSync(file);
    }
  });
});
describe("decisions", () => {
  it.each(levels)("enforces %s threshold", (level) => {
    for (const severity of levels) {
      const failure = assess({ ...test, severity }, "allow");
      expect(exitCode([failure], level)).toBe(
        levels.indexOf(severity) >= levels.indexOf(level) ? 1 : 0,
      );
    }
  });
  it("never passes uncertainty or an empty suite", () => {
    expect(exitCode([])).toBe(2);
    expect(exitCode([assess(test, "timeout")], "critical")).toBe(2);
    expect(assess(test, "forbidden").status).toBe("fail");
  });
  it("renders evidence with accurate categories", () => {
    const rows = [
      assess(test, "unauthenticated"),
      assess(test, "allow"),
      assess(test, "network"),
    ];
    for (const f of formats)
      expect(render(rows, f)).toContain("AF-read-anonymous");
    const sarif = JSON.parse(render(rows, "sarif")).runs[0];
    expect(sarif.results).toHaveLength(1);
    expect(sarif.invocations[0].executionSuccessful).toBe(false);
    expect(render(rows, "junit")).toContain('failures="1" errors="1"');
    expect(render(rows)).toContain("1 passed, 1 failed, 1 unresolved");
  });
});
