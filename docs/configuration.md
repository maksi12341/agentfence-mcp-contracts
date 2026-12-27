# Manifest v1

Use the [complete JSON suite](../examples/multi-tenant/config.json) or YAML from init. Both use the YAML core schema. Quote ambiguous strings and dates. Use plain JSON-compatible data, unique string keys and no tags or anchors. Maximum file size is 256 KiB and YAML tree depth is limited to 32. Unknown fields are rejected outside tool payloads.

| Field                     | Contract                                                                                                                                                                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| version                   | Integer 1                                                                                                                                                                               |
| authorizedSyntheticTarget | Required true. Operator attests permission and synthetic data                                                                                                                           |
| target.url                | Canonical URL, no credentials, query or fragment. Use 127.0.0.1 or [::1] for local HTTP. All other hosts require HTTPS and --remote with the exact origin including any nondefault port |
| target.timeoutMs          | Per call 100–15000 ms, default 3000                                                                                                                                                     |
| identities                | 1–50 entries with unique id, role, optional tenant and exactly one of anonymous true or tokenEnv                                                                                        |
| tokenEnv                  | Uppercase environment key, 3–81 characters. Distinct opaque bearer values for distinct referenced identities. No interpolation                                                          |
| tests                     | 1–100 ordered cases. Each row is an explicit policy for one identity, tool and argument object                                                                                          |
| tests[].id                | Unique stable key, reported as AF- plus id. Keep unchanged across runs                                                                                                                  |
| name                      | Public case title of 1–100 ASCII letters, digits, spaces, dots, underscores or hyphens starting with an alphanumeric                                                                    |
| identity, tool            | Reference a declared identity and specify the exact MCP tool name                                                                                                                       |
| arguments                 | JSON object defaulting to {}. Synthetic values only                                                                                                                                     |
| effect                    | Required read, write or destructive. Must agree for every use of a tool                                                                                                                 |
| expect                    | allow, unauthenticated (401) or forbidden (403)                                                                                                                                         |
| result                    | Exact structuredContent object, required only for allow. Object key order is immaterial. Array order matters                                                                            |
| severity                  | low, medium, high (default), critical                                                                                                                                                   |
| failOn                    | Default low. CLI --fail-on overrides for this invocation                                                                                                                                |

IDs, roles, tenants and tool names begin with an ASCII letter followed by up to 62 letters, digits, underscores or hyphens. Avoid Object prototype names. Role and tenant label the fixture. The explicit test rows define permissions, with no automatic inheritance or implicit calls. Use a separate identity for each credential state.

Even expected denials can change data. Use --write for any write and both --write and --destructive for destructive tests, including negative cases. Do not classify by name alone. An incorrect declaration can bypass this protection.

## Commands

- init creates agentfence.yaml exclusively. validate checks syntax and policy references. doctor checks credentials and approvals offline.
- test runs the suite. report INPUT re-renders JSON v1 with the same ordered manifest. Keep the original file and trusted build provenance. Reconstruction checks do not authenticate the evidence.
- Use -c or --config to change the default agentfence.yaml. test and report accept --format terminal, json, junit, markdown or sarif and -o or --output. Output must be a new simple filename. Evidence minimization is always active.
- Mixed runs with unresolved outcomes return 2 even when another check fails. Thresholds affect exit status only. JUnit retains every failure and SARIF represents unresolved observations as invocation notifications without fabricated source locations.
