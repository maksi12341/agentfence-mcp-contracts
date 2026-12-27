# Ecosystem impact

MCP authorization can change when a provider, proxy or handler changes. A tenant boundary regression can expose data even when the tool schema stays stable. AgentFence compares intended permission outcomes with synthetic responses and provides a repeatable build gate.

## Current evidence

The repository includes executable examples, local regression tests, an explicit protocol profile and reporting formats. These demonstrate behavior against our fixtures only. There are no claims of independent adoption, production findings, endorsements or program eligibility.

## Maintenance and goals

Maintainers need to track protocol revisions, monitor SDK and parser advisories, triage reports privately, refine ambiguity handling and verify compatibility. AI assistance could help review specification changes, draft fixture tests and summarize sanitized feedback. Human maintainers must review decisions and exclude sensitive data.

Invite maintainers of compatible demonstration servers to run the [trial](pilot.md). Obtain consent before referencing any integration or regression. Count distinct merged integrations with public links, repeat runs confirmed by maintainers, resolved issues and independently reproduced fixes. Record date, version and collection method. Distinguish trials from ongoing usage. Avoid artificial traffic or inferred dependents. Consider a future Claude for Open Source application only if documented impact and then-current criteria justify it. No application was made.
