# Compatibility

| Surface                                 | Local verification                                                                      | Boundary                                                                 |
| --------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Node 24.14.1, npm 11.11.0, Windows      | Build, tests, installation                                                              | Linux CI configured, hosted run pending                                  |
| 2026-07-28 Streamable HTTP, JSON POST   | Loopback demo checks routing headers and metadata with @modelcontextprotocol/core 2.6.0 | Stateless tools/call only. No full protocol certification                |
| HTTPS remote                            | Origin guard unit tests                                                                 | No remote interoperability test                                          |
| 2025-11-25 and earlier                  | Unsupported                                                                             | No initialize or session fallback                                        |
| SSE, stdio, tasks, interactive requests | Unsupported                                                                             | No server-directed operations                                            |
| Bearer and anonymous                    | Synthetic opaque strings                                                                | No OAuth discovery, signing, refresh, claim validation or JWT generation |

See the [protocol lifecycle](https://modelcontextprotocol.io/specification/2026-07-28/basic/lifecycle) and [transport definitions](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports). Do not infer support for other SDK versions or implementations from shared schema tests.
