#!/usr/bin/env node
/**
 * Daymark production readiness: security, RLS, and privacy static audit.
 * Run with: npm run check:security
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const ROOT = process.cwd();
const errors = [];
const warnings = [];
let checksPassed = 0;

function pass(label) {
  checksPassed += 1;
  console.log(`  PASS  ${label}`);
}

function warn(label) {
  warnings.push(label);
  console.log(`  WARN  ${label}`);
}

function fail(label) {
  errors.push(label);
  console.log(`  FAIL  ${label}`);
}

function walkFiles(dir, extensions) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, extensions));
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

function rel(filePath) {
  return path.relative(ROOT, filePath).split(path.sep).join("/");
}

function read(filePath) {
  return fs.readFileSync(filePath, "utf8");
}

console.log("\nDaymark Security & Privacy Audit\n");

// 1. Environment & git hygiene
console.log("[1/5] Environment & repository hygiene");
const gitignorePath = path.join(ROOT, ".gitignore");
if (fs.existsSync(gitignorePath) && /^\.env\*$/m.test(read(gitignorePath))) {
  pass(".gitignore excludes .env*");
} else {
  fail(".gitignore does not exclude .env*");
}

try {
  const trackedEnv = execSync("git ls-files '.env*'", {
    cwd: ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  })
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && line !== ".env.example");
  if (trackedEnv.length === 0) {
    pass("No secret .env files are tracked by git");
  } else {
    fail(`Tracked .env file(s) found: ${trackedEnv.join(", ")}`);
  }
} catch {
  warn("Skipped git ls-files check (git unavailable)");
}

// 2. Supabase SQL migrations (RLS, grants, policies, SECURITY DEFINER)
console.log("\n[2/5] Supabase SQL migrations");
const migrationsDir = path.join(ROOT, "supabase", "migrations");
const migrationFiles = walkFiles(migrationsDir, [".sql"]).sort();
const combinedSql = migrationFiles.map((f) => read(f)).join("\n\n");

const tableRegex = /create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)/gi;
const tables = [...new Set([...combinedSql.matchAll(tableRegex)].map((m) => m[1]))];

if (tables.length === 0) {
  fail("No public tables detected in supabase/migrations");
} else {
  const missingRls = [];
  const missingAnonRevoke = [];
  const missingPolicies = [];

  for (const table of tables) {
    const rlsRe = new RegExp(
      `alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security`,
      "i",
    );
    const revokeRe = new RegExp(
      `revoke\\s+all\\s+on\\s+(?:table\\s+)?public\\.${table}\\s+from\\s+anon`,
      "i",
    );
    const policyRe = new RegExp(
      `create\\s+policy\\s+"[^"]+"\\s+on\\s+public\\.${table}\\b`,
      "i",
    );
    if (!rlsRe.test(combinedSql)) missingRls.push(table);
    if (!revokeRe.test(combinedSql)) missingAnonRevoke.push(table);
    if (!policyRe.test(combinedSql)) missingPolicies.push(table);
  }

  if (missingRls.length === 0) {
    pass(`RLS enabled on all ${tables.length} public tables`);
  } else {
    fail(`Tables missing ENABLE ROW LEVEL SECURITY: ${missingRls.join(", ")}`);
  }

  if (missingAnonRevoke.length === 0) {
    pass(`Anon access revoked on all ${tables.length} public tables`);
  } else {
    fail(`Tables missing REVOKE ALL FROM anon: ${missingAnonRevoke.join(", ")}`);
  }

  if (missingPolicies.length === 0) {
    pass(`Every public table (${tables.length}) defines at least one RLS policy`);
  } else {
    fail(`Tables missing RLS policies: ${missingPolicies.join(", ")}`);
  }
}

// Inspect individual CREATE POLICY statements
const policyStatements = [];
for (const file of migrationFiles) {
  const sql = read(file);
  const re = /create\s+policy\s+"([^"]+)"[\s\S]*?;/gi;
  for (const match of sql.matchAll(re)) {
    policyStatements.push({
      file: rel(file),
      name: match[1],
      body: match[0],
    });
  }
}

const badRolePolicies = policyStatements.filter((p) => !/\bto\s+authenticated\b/i.test(p.body));
if (badRolePolicies.length === 0) {
  pass(`All ${policyStatements.length} RLS policies target 'to authenticated'`);
} else {
  fail(
    `Policies missing 'to authenticated': ${badRolePolicies.map((p) => `${p.file}:${p.name}`).join(", ")}`,
  );
}

const updateWithoutWithCheck = policyStatements.filter(
  (p) =>
    /\bfor\s+update\b/i.test(p.body) &&
    (!/\busing\s*\(/i.test(p.body) || !/\bwith\s+check\s*\(/i.test(p.body)),
);
if (updateWithoutWithCheck.length === 0) {
  pass("All FOR UPDATE policies include both USING and WITH CHECK");
} else {
  fail(
    `FOR UPDATE policies missing USING or WITH CHECK: ${updateWithoutWithCheck.map((p) => `${p.file}:${p.name}`).join(", ")}`,
  );
}

const bareAuthUid = policyStatements.filter((p) => {
  const stripped = p.body.replace(/\(\s*select\s+auth\.uid\(\)\s*\)/gi, "");
  return /\bauth\.uid\(\)/i.test(stripped);
});
if (bareAuthUid.length === 0) {
  pass("All RLS policies wrap auth.uid() in (select auth.uid())");
} else {
  fail(
    `Policies with unwrapped auth.uid(): ${bareAuthUid.map((p) => `${p.file}:${p.name}`).join(", ")}`,
  );
}

if (/\bauth\.role\s*\(/i.test(combinedSql)) {
  fail("Deprecated auth.role() found in migrations");
} else {
  pass("No deprecated auth.role() calls in migrations");
}

// Check SECURITY DEFINER functions live strictly in private schema with search_path
const fnRegex = /create\s+(?:or\s+replace\s+)?function\s+([a-z0-9_]+)\.([a-z0-9_]+)[\s\S]*?\$\$\s*;/gi;
const publicSecDef = [];
const secDefNoSearchPath = [];
for (const file of migrationFiles) {
  const sql = read(file);
  for (const match of sql.matchAll(fnRegex)) {
    const [, schema, fnName] = match;
    const body = match[0];
    if (/security\s+definer/i.test(body)) {
      if (schema.toLowerCase() !== "private") {
        publicSecDef.push(`${rel(file)}:${schema}.${fnName}`);
      }
      if (!/set\s+search_path\s*=/i.test(body)) {
        secDefNoSearchPath.push(`${rel(file)}:${schema}.${fnName}`);
      }
    }
  }
}

if (publicSecDef.length === 0) {
  pass("No SECURITY DEFINER functions exposed in public schema");
} else {
  fail(`SECURITY DEFINER outside private schema: ${publicSecDef.join(", ")}`);
}

if (secDefNoSearchPath.length === 0) {
  pass("All SECURITY DEFINER functions explicitly set search_path");
} else {
  fail(`SECURITY DEFINER missing SET search_path: ${secDefNoSearchPath.join(", ")}`);
}

// 3. Application source code security checks
console.log("\n[3/5] Application source security");
const sourceDirs = ["app", "components", "lib"].map((d) => path.join(ROOT, d));
const sourceFiles = [
  ...sourceDirs.flatMap((d) => walkFiles(d, [".ts", ".tsx", ".js", ".jsx", ".mjs"])),
  path.join(ROOT, "proxy.ts"),
].filter((f) => fs.existsSync(f));

const forbiddenCodePatterns = [
  { name: "service_role / secret key", re: /\b(?:service_role|SUPABASE_SERVICE_ROLE_KEY|sb_secret_)\b/ },
  { name: "dangerouslySetInnerHTML", re: /\bdangerouslySetInnerHTML\b/ },
  { name: "eval()", re: /\beval\s*\(/ },
  { name: "new Function()", re: /\bnew\s+Function\s*\(/ },
  { name: "innerHTML assignment", re: /\.innerHTML\s*=/ },
  { name: "auth.getSession() on server", re: /\bauth\.getSession\s*\(/, serverOnly: true },
];

for (const pattern of forbiddenCodePatterns) {
  const hits = [];
  for (const file of sourceFiles) {
    const content = read(file);
    const r = rel(file);
    if (pattern.serverOnly && r.startsWith("components/")) continue;
    if (pattern.re.test(content)) hits.push(r);
  }
  if (hits.length === 0) {
    pass(`No ${pattern.name}`);
  } else {
    fail(`${pattern.name} found in: ${hits.join(", ")}`);
  }
}

// Every Server Action file (except auth.ts signOut) must check user authentication
const actionFiles = walkFiles(path.join(ROOT, "lib", "actions"), [".ts"]);
const unauthedActions = [];
for (const file of actionFiles) {
  const r = rel(file);
  if (r === "lib/actions/auth.ts") continue;
  const content = read(file);
  if (
    !/\bgetAuthenticatedUser\s*\(/.test(content) &&
    !/\bauth\.getUser\s*\(/.test(content)
  ) {
    unauthedActions.push(r);
  }
}
if (unauthedActions.length === 0) {
  pass(`All ${actionFiles.length - 1} data Server Action files verify auth.getUser()`);
} else {
  fail(`Server Action files missing auth check: ${unauthedActions.join(", ")}`);
}

// Every API route must check auth.getUser() and scope queries by user.id
const apiRoutes = walkFiles(path.join(ROOT, "app", "api"), ["route.ts"]);
const unauthedRoutes = [];
const unscopedRoutes = [];
for (const file of apiRoutes) {
  const r = rel(file);
  const content = read(file);
  if (!/\bauth\.getUser\s*\(/.test(content)) unauthedRoutes.push(r);
  if (!/\.eq\(\s*["'](?:user_id|id)["']\s*,\s*user\.id\s*\)/.test(content)) {
    unscopedRoutes.push(r);
  }
}
if (unauthedRoutes.length === 0) {
  pass(`All ${apiRoutes.length} API routes verify auth.getUser()`);
} else {
  fail(`API routes missing auth.getUser(): ${unauthedRoutes.join(", ")}`);
}
if (unscopedRoutes.length === 0) {
  pass(`All ${apiRoutes.length} API routes scope queries to user.id`);
} else {
  fail(`API routes missing explicit user.id filter: ${unscopedRoutes.join(", ")}`);
}

// Check for one-off hex colors outside app/globals.css and standalone metadata/error files
// (ImageResponse, manifest.ts, viewport themeColor, and global-error.tsx cannot read CSS vars)
const hexColorAllowlist = new Set([
  "app/layout.tsx",
  "app/apple-icon.tsx",
  "app/opengraph-image.tsx",
  "app/manifest.ts",
  "app/global-error.tsx",
]);
const hexColorHits = [];
for (const file of sourceFiles) {
  const r = rel(file);
  if (hexColorAllowlist.has(r) || r.endsWith(".test.ts")) continue;
  const content = read(file);
  const matches = content.match(/#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g);
  if (matches) {
    hexColorHits.push(`${r} (${[...new Set(matches)].join(", ")})`);
  }
}
if (hexColorHits.length === 0) {
  pass("No one-off hex color literals outside design tokens & metadata image routes");
} else {
  warn(`Hex color literals found (verify against design tokens): ${hexColorHits.join("; ")}`);
}

// 4. Private journal isolation checks (PRD §5.11 & design.md §1)
console.log("\n[4/5] Private journal isolation");
const privateFnImports = [];
for (const file of sourceFiles) {
  const r = rel(file);
  if (r === "lib/dal/journal.ts" || r === "app/(app)/journal/page.tsx") continue;
  if (/\bgetPrivateJournalEntries\b/.test(read(file))) privateFnImports.push(r);
}
if (privateFnImports.length === 0) {
  pass("getPrivateJournalEntries is strictly scoped to /journal");
} else {
  fail(`getPrivateJournalEntries referenced outside /journal: ${privateFnImports.join(", ")}`);
}

const forbiddenJournalProsePaths = [
  "app/(app)/dashboard",
  "app/(app)/weekly-review",
  "lib/dal/weekly-review.ts",
  "app/api/search/route.ts",
];
const proseColumns = /\b(?:reflection_text|accomplishments|improvement|gratitude)\b/;
const proseLeaks = [];
for (const target of forbiddenJournalProsePaths) {
  const full = path.join(ROOT, target);
  if (!fs.existsSync(full)) continue;
  const stat = fs.statSync(full);
  const files = stat.isDirectory() ? walkFiles(full, [".ts", ".tsx"]) : [full];
  for (const file of files) {
    if (proseColumns.test(read(file))) proseLeaks.push(rel(file));
  }
}
if (proseLeaks.length === 0) {
  pass("No journal prose columns referenced in dashboard, weekly review, or search");
} else {
  fail(`Journal prose columns leaked into: ${proseLeaks.join(", ")}`);
}

const allowedJournalTableRefs = new Set([
  "lib/dal/journal.ts",
  "lib/actions/journal.ts",
  "app/api/export/route.ts",
  "lib/supabase/database.types.ts",
]);
const unexpectedJournalTableRefs = [];
for (const file of sourceFiles) {
  const r = rel(file);
  if (allowedJournalTableRefs.has(r)) continue;
  if (/\.from\(\s*["']journal_entries["']\s*\)/.test(read(file))) {
    unexpectedJournalTableRefs.push(r);
  }
}
if (unexpectedJournalTableRefs.length === 0) {
  pass("Direct journal_entries queries stay within journal DAL/actions and owner backup export");
} else {
  fail(`Unexpected journal_entries queries in: ${unexpectedJournalTableRefs.join(", ")}`);
}

// 5. Next.js security headers & configuration
console.log("\n[5/5] Next.js security headers & configuration");
const nextConfigPath = path.join(ROOT, "next.config.ts");
if (!fs.existsSync(nextConfigPath)) {
  fail("next.config.ts not found");
} else {
  const cfg = read(nextConfigPath);
  const requiredConfigChecks = [
    ["poweredByHeader: false", /poweredByHeader\s*:\s*false/],
    ["Content-Security-Policy header", /Content-Security-Policy/],
    ["X-Content-Type-Options header", /X-Content-Type-Options/],
    ["X-Frame-Options header", /X-Frame-Options/],
    ["Referrer-Policy header", /Referrer-Policy/],
    ["Permissions-Policy header", /Permissions-Policy/],
  ];
  for (const [label, re] of requiredConfigChecks) {
    if (re.test(cfg)) {
      pass(`next.config.ts configures ${label}`);
    } else {
      fail(`next.config.ts missing ${label}`);
    }
  }
}

// Verify full JSON backup export covers every public table in migrations
const exportRoutePath = path.join(ROOT, "app", "api", "export", "route.ts");
if (fs.existsSync(exportRoutePath) && tables.length > 0) {
  const exportSrc = read(exportRoutePath);
  const missingFromExport = tables.filter(
    (table) => !new RegExp(`\\.from\\(\\s*["']${table}["']\\s*\\)`).test(exportSrc),
  );
  if (missingFromExport.length === 0) {
    pass(`JSON backup export (/api/export) covers all ${tables.length} public tables`);
  } else {
    fail(`Tables missing from /api/export JSON backup: ${missingFromExport.join(", ")}`);
  }
}

// Summary
console.log(
  `\nSummary: ${checksPassed} passed, ${warnings.length} warning(s), ${errors.length} failure(s).\n`,
);

if (errors.length > 0) {
  process.exit(1);
}
