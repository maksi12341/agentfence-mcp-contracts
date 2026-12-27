import {
  writeFileSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  existsSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir, platform } from "node:os";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { parseEnv } from "node:util";
import assert from "node:assert/strict";

const dir = mkdtempSync(join(tmpdir(), "agentfence-"));
const env = {
  ...process.env,
  ...parseEnv(readFileSync("examples/demo-mcp-server/demo.env", "utf8")),
};
function npm(args, cwd) {
  const result = spawnSync(
    process.execPath,
    [process.env.npm_execpath, ...args],
    { cwd, encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

try {
  const file = JSON.parse(
    npm(["pack", "--json", "--pack-destination", dir], process.cwd()),
  )[0].filename;
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify({ name: "local-smoke", private: true }),
  );
  npm(
    [
      "install",
      "--prefix",
      dir,
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      join(dir, file),
    ],
    dir,
  );
  const pkg = join(dir, "node_modules", "agentfence-mcp-contracts");
  assert(
    existsSync(
      join(
        dir,
        "node_modules",
        ".bin",
        platform() === "win32" ? "agentfence.cmd" : "agentfence",
      ),
    ),
  );
  function cli(code, ...args) {
    const r = spawnSync(process.execPath, [join(pkg, "dist/cli.js"), ...args], {
      env,
      cwd: dir,
      encoding: "utf8",
      timeout: 15000,
    });
    assert.equal(r.status, code, r.stderr + " " + r.stdout);
    return r.stdout;
  }
  assert.match(
    npm(
      ["exec", "--offline", "--prefix", dir, "--", "agentfence", "--version"],
      dir,
    ),
    /0\.1\.0/,
  );
  cli(0, "--help");
  assert.match(cli(0, "--version"), /0.1.0/);
  cli(0, "init");
  cli(2, "init");
  cli(0, "validate");
  cli(0, "doctor");
  cli(2, "test", "--format", "bad");
  // A child process serves the packaged fixture while synchronous CLI calls run.
  const { spawn } = await import("node:child_process");
  const fixture = join(pkg, "examples/demo-mcp-server/server.mjs");
  for (const mode of ["secure", "tenant"]) {
    const child = spawn(process.execPath, [fixture, mode], {
      cwd: dir,
      stdio: ["ignore", "pipe", "inherit"],
    });
    try {
      await Promise.race([
        once(child.stdout, "data"),
        once(child, "exit").then(() => {
          throw Error("Demo port unavailable");
        }),
      ]);
      if (mode === "secure") {
        assert.match(cli(0, "test"), /2 passed/);
        cli(0, "test", "--format", "json", "-o", "results.json");
        cli(2, "test", "--format", "json", "-o", "results.json");
        assert.match(
          cli(0, "report", "results.json", "--format", "junit"),
          /testsuite/,
        );
        cli(0, "test", "-c", join(pkg, "examples/basic/write.json"), "--write");
      }
      cli(
        mode === "secure" ? 0 : 1,
        "test",
        "-c",
        join(pkg, "examples/multi-tenant/config.json"),
        "--fail-on",
        "high",
      );
    } finally {
      if (child.exitCode === null) {
        child.kill();
        await once(child, "exit");
      }
    }
  }
  console.log("Clean package install and CLI checks passed");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
