# Architecture

Trusted manifest → strict schema and policy expansion → serial execution → bounded HTTP → official SDK schemas → decision comparison → sanitized findings → formatters.

Every test identifies one synthetic fixture and a policy decision. No discovery, enumeration, token generation, identity reuse across sessions or server-directed follow-up. The process resolves all credentials before sending a request. Each call has independent headers. Preserve configuration order for predictable fixtures. Keep expected results local. Only a fixed vocabulary of observations crosses into reports.
