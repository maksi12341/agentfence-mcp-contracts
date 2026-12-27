<img src="docs/shield.svg" width="74" alt="AgentFence shield">

# AgentFence

**Verify trust before you deploy.**

A tool can stay visible in MCP discovery while its authorization changes. AgentFence calls explicitly declared tools as synthetic identities and compares the decision and returned object with a reviewed contract. Use it in CI after changes to permissions, dependencies or identity providers.

**0.1.0 release candidate · not yet on npm.** The npm package named `agentfence` belongs to another project. Install from this checkout.

## Run the demo

With Node 24.14+ and npm, start the loopback fixture in a terminal at the repository root.

```sh
npm ci --ignore-scripts
npm run build
npm run demo
```

In a second terminal at the same location, run the following commands.

```sh
node dist/cli.js init
node dist/cli.js validate
node --env-file=examples/demo-mcp-server/demo.env dist/cli.js doctor
node --env-file=examples/demo-mcp-server/demo.env dist/cli.js test
```

The last line should read `2 passed, 0 failed, 0 unresolved`. For a failing example, stop the demo and use `npm run demo -- tenant`. Run the following in the second terminal.

```sh
node --env-file=examples/demo-mcp-server/demo.env dist/cli.js test -c examples/multi-tenant/config.json --fail-on high
```

Expect `10 passed, 2 failed, 0 unresolved` and exit 1. Both failures are cross-tenant reads. Stop the fixture with Ctrl+C. [Installation, troubleshooting and public API](docs/getting-started.md)

## A permission contract

```yaml
version: 1
authorizedSyntheticTarget: true
target:
  url: http://127.0.0.1:38381/mcp
identities:
  - { id: visitor, role: anonymous, anonymous: true }
  - { id: reader, role: readonly, tenant: red, tokenEnv: AF_VIEWER }
tests:
  - id: private
    name: Reject anonymous read
    identity: visitor
    effect: read
    tool: read_document
    arguments: { document: red-1 }
    expect: unauthenticated
  - id: own
    name: Read own object
    identity: reader
    effect: read
    tool: read_document
    arguments: { document: red-1 }
    expect: allow
    result: { document: red-1, tenant: red }
```

Use [configuration v1](docs/configuration.md) to add scope, revocation, tenant and [write cases](examples/basic/write.json). Write and destructive cases require separate approvals. Reports omit raw credentials, tool arguments, response content and hostnames. Keep all labels public and synthetic.

## CI and evidence

The [GitHub Actions example](examples/github-actions/ci.yml) runs `npm run verify` and audits dependencies. It includes a clean package installation and runs both secure and misconfigured fixtures. For an existing server see [integration](docs/integration.md).

After installing the local tarball and setting the synthetic environment variables, use the installed binary.

```sh
npm exec --offline -- agentfence test --format json --output results.json
npm exec --offline -- agentfence report results.json --format junit --output results.xml
```

Terminal, JSON, Markdown, JUnit and SARIF share the same decisions. Exit 0 means no failure reached the threshold. Exit 1 indicates an assertion failure at or above it. Exit 2 blocks uncertain runs, invalid configuration and operational errors. Use the default threshold to block every failure.

## How it works

The [runner](docs/architecture.md) validates YAML or JSON, checks all credentials and approvals, sends serial HTTP calls using official MCP core schemas, then compares each structured result locally. The supported [profile](docs/compatibility.md) covers a subset of MCP 2026-07-28. It does not negotiate legacy sessions or consume SSE.

A matching response cannot establish the reason for a denial or rule out hidden writes. Keep server-side authorization in place. Use only disposable, explicitly authorized test environments. Read the [threat model](docs/threat-model.md), [checks](docs/security-checks.md), [limitations](docs/limitations.md) and [disclosure policy](SECURITY.md).

## Development

Start with [contributing](CONTRIBUTING.md), the [research review](docs/research.md), [roadmap](docs/roadmap.md) and [release checklist](docs/release.md). Licensed under [MIT](LICENSE).
