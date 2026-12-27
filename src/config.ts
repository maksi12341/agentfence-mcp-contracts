import { z } from "zod";
import { parseDocument, visit, isScalar } from "yaml";
import {
  openSync,
  closeSync,
  fstatSync,
  readSync,
  lstatSync,
  writeFileSync,
} from "node:fs";
import { basename } from "node:path";

export class InputError extends Error {}
export const levels = ["low", "medium", "high", "critical"] as const;
const label = z
  .string()
  .regex(/^[A-Za-z][A-Za-z0-9_-]{0,62}$/)
  .refine((v) => !(v in Object.prototype));
const object = z.record(z.string(), z.json());
const test = z.strictObject({
  id: label,
  name: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,99}$/),
  identity: label,
  tool: label,
  effect: z.enum(["read", "write", "destructive"]),
  arguments: object.default({}),
  severity: z.enum(levels).default("high"),
  expect: z.enum(["allow", "unauthenticated", "forbidden"]),
  result: object.optional(),
});
const identity = z
  .strictObject({
    id: label,
    role: label,
    tenant: label.optional(),
    tokenEnv: z
      .string()
      .regex(/^[A-Z][A-Z0-9_]{2,80}$/)
      .optional(),
    anonymous: z.literal(true).optional(),
  })
  .refine((i) => Boolean(i.tokenEnv) !== Boolean(i.anonymous));
const schema = z.strictObject({
  version: z.literal(1),
  authorizedSyntheticTarget: z.literal(true),
  target: z.strictObject({
    url: z.string().max(2048),
    timeoutMs: z.number().int().min(100).max(15000).default(3000),
  }),
  identities: z.array(identity).min(1).max(50),
  tests: z.array(test).min(1).max(100),
  failOn: z.enum(levels).default("low"),
});
export type Config = z.infer<typeof schema>;
export type Case = Config["tests"][number];
export type Approval = {
  remote?: string;
  write?: boolean;
  destructive?: boolean;
};

export function read(path: string) {
  const limit = 262144;
  if (!lstatSync(path).isFile()) throw new InputError("Expected regular file");
  const fd = openSync(path, "r");
  try {
    if (fstatSync(fd).size > limit)
      throw new InputError("File exceeds 256 KiB");
    const bytes = Buffer.alloc(limit + 1);
    let n = 0;
    while (n < bytes.length) {
      const count = readSync(fd, bytes, n, bytes.length - n, null);
      if (!count) break;
      n += count;
    }
    if (n > limit) throw new InputError("File exceeds 256 KiB");
    return new TextDecoder("utf8", { fatal: true }).decode(
      bytes.subarray(0, n),
    );
  } finally {
    closeSync(fd);
  }
}
export function checkOutput(path: string) {
  if (
    basename(path) !== path ||
    !/^[_a-zA-Z0-9][a-zA-Z0-9_.-]{0,119}$/.test(path) ||
    /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(path)
  )
    throw new InputError("Use a new simple filename in this directory");
  if (lstatSync(path, { throwIfNoEntry: false }))
    throw new InputError("Output already exists. Choose a new filename.");
}
export function save(path: string, data: string) {
  checkOutput(path);
  writeFileSync(path, data + "\n", { flag: "wx", mode: 0o600 });
}

export function parse(source: string): Config {
  try {
    return decode(source);
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError("Invalid manifest data");
  }
}
function decode(source: string): Config {
  if (Buffer.byteLength(source) > 262144)
    throw new InputError("Manifest exceeds 256 KiB");
  const doc = parseDocument(source, { schema: "core", strict: true });
  if (doc.errors.length || doc.warnings.length)
    throw new InputError("Invalid YAML/JSON or duplicate key");
  visit(doc, (_, node, path) => {
    if (
      isScalar(node) &&
      ["__proto__", "constructor", "prototype"].includes(String(node.value))
    )
      throw new InputError("Reserved key");
    if (
      path.length > 32 ||
      (node &&
        typeof node === "object" &&
        (("anchor" in node && node.anchor) || ("tag" in node && node.tag)))
    )
      throw new InputError("Excessive nesting, tag or anchor");
  });
  const parsed = schema.safeParse(doc.toJS({ maxAliasCount: 0 }));
  if (!parsed.success) {
    const issue = parsed.error.issues[0]!;
    throw new InputError(
      "Invalid v1 configuration at " +
        issue.path
          .map((k) =>
            typeof k === "number" ||
            /^(identities|tests|target|tool|identity|effect|expect|role|id|name|tokenEnv|url|timeoutMs|failOn|authorizedSyntheticTarget|version|severity|arguments|result)$/.test(
              String(k),
            )
              ? k
              : "field",
          )
          .join(".") +
        " (" +
        issue.code +
        ")",
    );
  }
  const cfg = parsed.data;
  const url = URL.parse(cfg.target.url);
  if (
    !url ||
    url.username ||
    url.password ||
    cfg.target.url.includes("?") ||
    cfg.target.url.includes("#") ||
    url.href !== cfg.target.url ||
    !["https:", "http:"].includes(url.protocol) ||
    (url.protocol === "http:" && !local(url))
  )
    throw new InputError(
      "Use canonical HTTPS or literal loopback URL without credentials, query or fragment",
    );
  for (const items of [cfg.tests, cfg.identities]) {
    if (new Set(items.map((i) => i.id)).size !== items.length)
      throw new InputError("Duplicate ID");
  }
  for (const t of cfg.tests) {
    if (!cfg.identities.some((i) => i.id === t.identity))
      throw new InputError("Unknown identity in " + t.id);
    if ((t.expect === "allow") !== Boolean(t.result))
      throw new InputError("Only allow cases require exact result: " + t.id);
    if (cfg.tests.some((c) => c.tool === t.tool && c.effect !== t.effect))
      throw new InputError("Inconsistent tool effect");
  }
  return cfg;
}
function local(url: URL) {
  return ["127.0.0.1", "[::1]"].includes(url.hostname);
}
export function preflight(cfg: Config, approval: Approval) {
  const url = new URL(cfg.target.url);
  if (!local(url) && approval.remote !== url.origin)
    throw new InputError("Approve exact HTTPS origin with --remote");
  const tokens = new Map<string, string>();
  for (const t of cfg.tests) {
    if (t.effect !== "read" && !approval.write)
      throw new InputError("State changes require --write");
    if (t.effect === "destructive" && !approval.destructive)
      throw new InputError("Destructive calls also require --destructive");
    const key = cfg.identities.find((i) => i.id === t.identity)!.tokenEnv;
    if (key) {
      const value = process.env[key];
      if (
        !value ||
        value.length > 4096 ||
        !/^[a-zA-Z0-9._~+/-]+=*$/.test(value)
      )
        throw new InputError("Missing or invalid credential for " + t.identity);
      tokens.set(t.identity, value);
    }
  }
  if (new Set(tokens.values()).size !== tokens.size)
    throw new InputError("Distinct identities require distinct credentials");
  return tokens;
}
