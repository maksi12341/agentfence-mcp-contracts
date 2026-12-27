# Security-focused implementation review

This is a maintainer-side review of the initial implementation. An independent assessment is still required.

| Review finding                                                    | Change and evidence                                                                                                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Commander subcommands could echo rejected arguments and exit 1    | Install the override before command creation. CLI tests reject a private marker without printing it                                                     |
| Existing report files could cause late failures after writes      | Check the output path before preflight and retain exclusive creation on save. CLI and file tests cover both checks. A later disk error remains possible |
| Mixed or incomplete RPC responses could be mistaken for decisions | Check envelope, request ID, error flag and structured output. Integration fixtures include pending input, conflicting fields and malformed replies      |
| Identity aliases could make cross-tenant cases meaningless        | Reject repeated credential values for distinct referenced identities and check all credentials before any request                                       |
| Credentials or object data could flow into artifacts              | Only manifest labels and enumerated observations enter findings. Tests inject echoed secrets across all formats                                         |
| Build dependencies do not need release authority                  | Separate build and publish jobs, pin action commits and restrict OIDC to the environment-gated job. Hosted verification pending                         |

Review residual risks in [limitations](limitations.md). Always check server-side effects before repeating a failed invocation.
