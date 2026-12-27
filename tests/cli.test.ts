import { vi, it, expect } from "vitest";
import { read, save, parse } from "../src/config.js";
import { unlinkSync } from "node:fs";
import { assess } from "../src/engine.js";
import { render } from "../src/report.js";

const path = "examples/basic/config.json";
async function cli(...args: string[]) {
  const argv = process.argv;
  const code = process.exitCode;
  const out = vi.spyOn(console, "log").mockImplementation(() => {});
  const err = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    process.argv = [process.execPath, "agentfence", ...args, "--config", path];
    process.exitCode = 0;
    vi.resetModules();
    await import("../src/cli.js");
    return {
      code: process.exitCode,
      out: out.mock.calls.flat().join(""),
      err: err.mock.calls.flat().join(""),
    };
  } finally {
    process.argv = argv;
    process.exitCode = code;
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  }
}
it("validates offline and diagnoses missing credentials", async () => {
  expect((await cli("validate")).out).toContain("2 cases");
  vi.stubEnv("AF_VIEWER", undefined);
  expect((await cli("doctor")).code).toBe(2);
  vi.stubEnv("AF_VIEWER", "test");
  expect((await cli("doctor")).out).toContain("Preflight passed");
});
it("suppresses rejected option values", async () => {
  const result = await cli("test", "--format", "privateValue");
  expect(result.code).toBe(2);
  expect(result.err).not.toContain("privateValue");
});
it.each(["ok", "tamper", "invalid", "short"])(
  "revalidates offline report %s",
  async (mode) => {
    const file = "results." + crypto.randomUUID();
    const rows = parse(read(path)).tests.map((t) => assess(t, "allow"));
    const data = render(rows, "json");
    save(
      file,
      mode === "short"
        ? "{}"
        : mode === "invalid"
          ? data.replace('"observed": "allow"', '"observed": "privateValue"')
          : mode === "tamper"
            ? data.replace("HTTP", "X").replace("Successful", "privateValue")
            : data,
    );
    try {
      const result = await cli("report", file, "--format", "markdown");
      expect(result.code).toBe(mode === "ok" ? 1 : 2);
      expect(result.out + result.err).not.toContain("privateValue");
    } finally {
      unlinkSync(file);
    }
  },
);
it("checks existing output before credentials and network", async () => {
  vi.stubEnv("AF_VIEWER", undefined);
  const r = await cli("test", "-o", "README.md");
  expect(r.code).toBe(2);
  expect(r.err).toContain("Output already exists");
});
