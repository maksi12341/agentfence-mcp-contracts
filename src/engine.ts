import {
  parse,
  preflight,
  levels,
  type Approval,
  type Case,
} from "./config.js";
import { call, type Observation } from "./http.js";

export function assess(t: Case, observed: Observation) {
  const status =
    observed === t.expect
      ? "pass"
      : observed === "unsupported"
        ? "unsupported"
        : ["network", "timeout", "unavailable"].includes(observed)
          ? "error"
          : ["allow", "wrong-object", "forbidden", "unauthenticated"].includes(
                observed,
              )
            ? "fail"
            : "inconclusive";
  return {
    id: "AF-" + t.id,
    name: t.name,
    component: t.tool,
    severity: t.severity,
    expected: t.expect,
    observed,
    status,
    evidence:
      observed === "unauthenticated"
        ? "HTTP 401"
        : observed === "forbidden"
          ? "HTTP 403"
          : observed === "allow"
            ? "Successful structured tool result"
            : observed === "wrong-object"
              ? "Structured result mismatch"
              : "No decisive response",
    resolution:
      status === "pass"
        ? "Retain this control"
        : status !== "fail"
          ? "Check connectivity and JSON response profile"
          : observed === "wrong-object"
            ? "Verify tenant binding and object selection"
            : observed === "allow"
              ? "Enforce authorization before tool execution"
              : "Check fixture credentials and permission mapping",
    documentation:
      "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html",
  };
}
export type Finding = ReturnType<typeof assess>;
export type Level = (typeof levels)[number];
export function exitCode(rows: Finding[], threshold: Level = "low") {
  if (
    !levels.includes(threshold) ||
    !rows.length ||
    rows.some((r) => !["pass", "fail"].includes(r.status))
  )
    return 2;
  return rows.some(
    (r) =>
      r.status === "fail" &&
      levels.indexOf(r.severity) >= levels.indexOf(threshold),
  )
    ? 1
    : 0;
}
export async function run(source: string, approval: Approval = {}) {
  const config = parse(source);
  const tokens = preflight(config, approval);
  const findings: Finding[] = [];
  for (const t of config.tests)
    findings.push(
      assess(t, await call(config.target, t, tokens.get(t.identity))),
    );
  return { findings, failOn: config.failOn };
}
