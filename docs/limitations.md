# Limits and review notes

A passing run describes only the calls made. The trusted configuration determines which calls are safe, which identities to use and which objects are expected. Pair negative cases with positive controls. A blanket proxy denial could satisfy isolated negative cases. A status does not establish the underlying authorization reason.

The comparison covers structuredContent. It does not inspect arbitrary content, metadata, headers, error bodies or logs for leaks. Denials inside HTTP 200, text-only output, generic business errors and 404 masking need separate application-specific assertions. JSON parsing uses Node semantics including last-key-wins. Validate canonical responses upstream. Neither the demo nor the client implements a full MCP stack.

There is no active revocation step, token introspection, clock simulation against remote providers, role inference, resource URI protocol, fuzzing, teardown or automated rollback. Synthetic credential states must be provided by the environment. Timeouts cannot undo a write. Cases continue after failures. A 100-case suite with 15 second timeouts can take about 25 minutes. Apply an external job limit.

The SDK validates messages and does not attest server honesty. HTTPS interoperability, other SDKs, hosted workflows, registry permissions and independent security review remain unverified. SARIF reports contract failures without code locations. GitHub code scanning may require source mappings. Report files contain public case metadata and must be kept in trusted storage.
