# First run and library use

Follow the [two-terminal demo](../README.md) from a clean checkout. Node 24.14.1 and npm 11.11.0 were used locally. Run `npm run verify` with the demo stopped to test the package on port 38381.

To install into a different project, run `npm run build` then `npm pack` in the checkout. In the consumer, run `npm install --save-dev /path/to/agentfence-mcp-contracts-0.1.0.tgz`. Use `npm exec --offline -- agentfence --help` or add an npm script that runs `agentfence test`. The package contains examples in node_modules/agentfence-mcp-contracts/examples. The consumer must set AF_VIEWER to synthetic-viewer for the default demo. Never reuse fixture values as real credentials.

## Public ESM API

```js
import { readFile } from "node:fs/promises";
import { parse, run, render, exitCode } from "agentfence-mcp-contracts";

const source = await readFile("agentfence.yaml", "utf8");
const config = parse(source);
console.log(config.tests.length);
const { findings, failOn } = await run(source);
console.log(render(findings, "markdown"));
process.exitCode = exitCode(findings, failOn);
```

parse validates text offline. run validates again and resolves process.env at call time. Its optional second argument is an Approval object with remote (exact HTTPS origin), write and destructive. All permissions default off. Handle thrown errors as exit 2 without logging raw inputs. render accepts only trusted Finding arrays produced by run. exitCode defaults to low. Types Config, Approval, Level, Finding and Format are exported. No transport internals are public.

## Troubleshooting

| Symptom                          | Action                                                                                              |
| -------------------------------- | --------------------------------------------------------------------------------------------------- |
| Missing credential               | Check the environment of the process that runs the CLI. doctor never contacts the target            |
| Network, timeout or unavailable  | Check loopback port, service logs and rate limits. Retry only after checking for writes             |
| Unsupported                      | Configure an uncompressed JSON endpoint. Event streams require a different client                   |
| Inconclusive                     | Check response ID, structuredContent and actual HTTP status. A tool error is ambiguous              |
| Output unavailable               | Use a fresh simple filename in the current directory. Existing files are protected                  |
| Port in use                      | Stop your own demo before package verification. Do not send credentials to an unidentified listener |
| Windows script execution blocked | Use npm.cmd and node directly                                                                       |
