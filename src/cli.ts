#!/usr/bin/env node
import { Command, Option } from "commander";
import { stringify } from "yaml";
import { readFileSync } from "node:fs";
import {
  parse,
  read,
  save,
  InputError,
  preflight,
  checkOutput,
  levels,
  type Approval,
} from "./config.js";
import { run, exitCode, type Level, assess } from "./engine.js";
import { formats, render, type Format } from "./report.js";
import { observations } from "./http.js";

const cli = new Command()
  .name("agentfence")
  .description("Verify trust before you deploy. Run synthetic MCP contracts.")
  .version("0.1.0");
cli.exitOverride().configureOutput({ writeErr: () => {} });
cli
  .command("init")
  .description("Create agentfence.yaml for the loopback demo")
  .action(() => {
    save(
      "agentfence.yaml",
      stringify(
        JSON.parse(
          readFileSync(
            new URL("../examples/basic/config.json", import.meta.url),
            "utf8",
          ),
        ),
      ),
    );
    console.log(
      "Created agentfence.yaml. Review before running. Set AF_VIEWER for the fixture.",
    );
  });
type Options = Approval & {
  config: string;
  format: Format;
  output?: string;
  failOn?: Level;
};
function manifest(name: string, description: string) {
  return cli
    .command(name)
    .description(description)
    .option("-c, --config <path>", "reviewed manifest", "agentfence.yaml");
}
function approve(command: Command) {
  return command
    .option("--remote <origin>", "approve exact HTTPS origin")
    .option("--write", "allow writes")
    .option("--destructive", "allow destructive operations with --write");
}
function output(command: Command) {
  return command
    .addOption(
      new Option("--format <format>").choices(formats).default("terminal"),
    )
    .option("-o, --output <filename>", "create a new file")
    .addOption(new Option("--fail-on <level>").choices(levels));
}
function emit(rows: ReturnType<typeof assess>[], opts: Options, level: Level) {
  const data = render(rows, opts.format);
  if (opts.output) save(opts.output, data);
  else console.log(data);
  process.exitCode = exitCode(rows, opts.failOn ?? level);
}
manifest(
  "validate",
  "Check configuration without credentials or network",
).action((o: Options) => {
  console.log(
    "Valid manifest with " + parse(read(o.config)).tests.length + " cases",
  );
});
approve(manifest("doctor", "Check approvals and credentials offline")).action(
  (o: Options) => {
    preflight(parse(read(o.config)), o);
    console.log("Preflight passed. Connectivity unchecked.");
  },
);
output(approve(manifest("test", "Run declared calls in order"))).action(
  async (o: Options) => {
    if (o.output !== undefined) checkOutput(o.output);
    const result = await run(read(o.config), o);
    emit(result.findings, o, result.failOn);
  },
);
output(
  manifest(
    "report <input>",
    "Reformat saved JSON against the same manifest offline",
  ),
).action((input: string, o: Options) => {
  const cfg = parse(read(o.config));
  const data = JSON.parse(read(input));
  if (
    data.version !== 1 ||
    !Array.isArray(data.findings) ||
    data.findings.length !== cfg.tests.length
  )
    throw new InputError("Invalid report size or version");
  const rows = cfg.tests.map((t, i) => {
    const row = data.findings[i];
    if (!observations.includes(row?.observed))
      throw new InputError("Invalid observation");
    const reconstructed = assess(t, row.observed);
    if (JSON.stringify(row) !== JSON.stringify(reconstructed))
      throw new InputError("Report mismatch");
    return reconstructed;
  });
  emit(rows, o, cfg.failOn);
});

try {
  await cli.parseAsync();
} catch (e) {
  if (e instanceof Error && "exitCode" in e && e.exitCode === 0)
    process.exitCode = 0;
  else {
    console.error(
      e instanceof InputError
        ? e.message
        : "Check options, input files and output availability. Use --help. Existing files are never replaced.",
    );
    process.exitCode = 2;
  }
}
