// Validates every Frontier Drift record, hashes the exact bytes of each record file, verifies frozen
// releases, and writes the compiled index the app bundles plus public/data/releases/latest.json.
//
//   node scripts/build-manifests.ts                 validate, verify releases, write outputs
//   node scripts/build-manifests.ts --check         same, but fail instead of writing if outputs are stale
//   node scripts/build-manifests.ts --freeze 2026-Q4 --notes "..."   freeze a new quarterly release
//
// Runs on Node's built-in TypeScript support (Node 22.18+), so imports carry .ts extensions.
import {existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync} from "node:fs";
import {join, relative} from "node:path";
import {digestFile} from "../src/lib/frontier/digest.ts";
import {TAXONOMY_VERSIONS, eraSlug, type TaxonomyKind} from "../src/lib/frontier/taxonomy.ts";
import {SCHEMA_VERSION, latestSchema, recordSchema, releaseManifestSchema, type FrontierRecord, type ReleaseManifest} from "../src/lib/schema.ts";

const ROOT = join(import.meta.dirname, "..");
const PUBLIC = join(ROOT, "public");
const RECORDS_DIR = join(PUBLIC, "data", "records");
const RELEASES_DIR = join(PUBLIC, "data", "releases");
const GENERATED = join(ROOT, "src", "lib", "frontier", "generated", "index.json");
const LATEST = join(RELEASES_DIR, "latest.json");

const args = process.argv.slice(2);
const check = args.includes("--check");
const freezeIndex = args.indexOf("--freeze");
const freezeQuarter = freezeIndex >= 0 ? args[freezeIndex + 1] : undefined;
const notesIndex = args.indexOf("--notes");
const freezeNotes = notesIndex >= 0 ? args[notesIndex + 1] : undefined;

const problems: string[] = [];
const fail = (message: string) => problems.push(message);
const publicPath = (absolute: string) => relative(PUBLIC, absolute).split("\\").join("/");
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

// ---- 1. Load and validate records ----------------------------------------------------------
interface Loaded {record: FrontierRecord; file: string; bytes: Uint8Array}
const loaded: Loaded[] = [];
for (const name of readdirSync(RECORDS_DIR).filter((file) => file.endsWith(".json")).sort()) {
  const file = join(RECORDS_DIR, name);
  const bytes = readFileSync(file);
  let raw: unknown;
  try { raw = JSON.parse(bytes.toString("utf8")); } catch (error) { fail(`${name}: invalid JSON (${(error as Error).message})`); continue; }
  const parsed = recordSchema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) fail(`${name}: ${issue.path.join(".") || "(root)"} ${issue.message}`);
    continue;
  }
  const record = parsed.data;
  if (name !== `${record.id}.v${record.revisions.version}.json`) fail(`${name}: file name must be ${record.id}.v${record.revisions.version}.json`);
  loaded.push({record, file, bytes: new Uint8Array(bytes)});
}

// Taxonomy codes must exist in the version the record declares.
for (const {record} of loaded) {
  const taxonomy = TAXONOMY_VERSIONS.find((item) => item.version === record.taxonomy.version);
  if (!taxonomy) { fail(`${record.id}: unknown taxonomy version ${record.taxonomy.version}`); continue; }
  const has = (kind: TaxonomyKind, slug: string) => taxonomy.entries.some((entry) => entry.kind === kind && entry.slug === slug);
  for (const mode of record.taxonomy.modes) if (!has("mode", mode)) fail(`${record.id}: unknown mode ${mode}`);
  for (const domain of record.taxonomy.domains) if (!has("domain", domain)) fail(`${record.id}: unknown domain ${domain}`);
  if (!has("tier", record.taxonomy.severity_tier)) fail(`${record.id}: unknown tier ${record.taxonomy.severity_tier}`);
  if (!has("era", eraSlug(record.taxonomy.era_tag))) fail(`${record.id}: unknown era ${record.taxonomy.era_tag}`);
  if (!has("class", record.system.class)) fail(`${record.id}: unknown system class ${record.system.class}`);
}

// Version chains: unique, contiguous from v1, and superseded_by agrees with the next version.
const byId = new Map<string, Loaded[]>();
for (const item of loaded) byId.set(item.record.id, [...(byId.get(item.record.id) ?? []), item]);
for (const [id, versions] of byId) {
  versions.sort((a, b) => a.record.revisions.version - b.record.revisions.version);
  versions.forEach((item, index) => {
    if (item.record.revisions.version !== index + 1) fail(`${id}: versions must run 1, 2, 3… without gaps`);
    const next = versions[index + 1];
    const expected = next ? `${id}/v${next.record.revisions.version}` : null;
    if ((item.record.revisions.superseded_by ?? null) !== expected) fail(`${id}/v${item.record.revisions.version}: superseded_by should be ${expected ?? "null"}`);
  });
}

// ---- 2. Digests and compiled index ---------------------------------------------------------
const compiled = loaded
  .sort((a, b) => a.record.id.localeCompare(b.record.id) || a.record.revisions.version - b.record.revisions.version)
  .map(({record, file, bytes}) => ({record, digests: {path: publicPath(file), ...digestFile(bytes)}}));
const digestByPath = new Map(compiled.map((item) => [item.digests.path, item.digests.sha256]));
const latestVersions = [...byId.values()].map((versions) => versions[versions.length - 1]).sort((a, b) => a.record.id.localeCompare(b.record.id));

// ---- 3. Freeze a new release (explicit, one-time) ------------------------------------------
if (freezeQuarter) {
  if (problems.length) finish();
  if (!/^\d{4}-Q[1-4]$/.test(freezeQuarter)) { fail(`--freeze expects a quarter like 2026-Q4, got ${freezeQuarter}`); finish(); }
  const manifestFile = join(RELEASES_DIR, `${freezeQuarter}-manifest.json`);
  if (existsSync(manifestFile)) { fail(`${freezeQuarter} is already frozen; releases are immutable`); finish(); }
  if (!freezeNotes) { fail("--freeze needs --notes describing the release"); finish(); }
  const dir = join(RELEASES_DIR, freezeQuarter);
  mkdirSync(dir, {recursive: true});
  const jsonl = latestVersions.map(({bytes}) => JSON.stringify(JSON.parse(Buffer.from(bytes).toString("utf8")))).join("\n") + "\n";
  writeFileSync(join(dir, "records.jsonl"), jsonl);
  writeFileSync(join(dir, "NOTES.md"), `# Frontier Drift release ${freezeQuarter}\n\n${freezeNotes}\n`);
  const releaseFiles = [join(dir, "records.jsonl"), join(dir, "NOTES.md"), ...latestVersions.map(({file}) => file)];
  const files = releaseFiles.map((file) => ({path: publicPath(file), ...pick(digestFile(new Uint8Array(readFileSync(file))))}));
  writeFileSync(join(dir, "manifest.sha256"), files.map((file) => `${file.sha256}  ${file.path}`).join("\n") + "\n");
  const manifest: ReleaseManifest = {
    quarter: freezeQuarter, status: "frozen", frozen_at: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
    schema_version: SCHEMA_VERSION, methodology_release: latestVersions[0]?.record.methodology_release ?? "v2026.1",
    record_count: latestVersions.length,
    records: latestVersions.map(({record, file}) => ({id: record.id, version: record.revisions.version, status: record.status, sha256: digestByPath.get(publicPath(file)) ?? ""})),
    files, notes: freezeNotes,
  };
  writeFileSync(manifestFile, json(releaseManifestSchema.parse(manifest)));
  console.log(`Froze ${freezeQuarter}: ${latestVersions.length} records, ${files.length} files.`);
}

function pick(digest: {bytes: number; sha256: string; cid: string}) {
  return {bytes: digest.bytes, sha256: digest.sha256, cid: digest.cid};
}

// ---- 4. Verify every frozen release ---------------------------------------------------------
const releases: ReleaseManifest[] = [];
if (existsSync(RELEASES_DIR)) {
  for (const name of readdirSync(RELEASES_DIR).filter((file) => /^\d{4}-Q[1-4]-manifest\.json$/.test(file)).sort()) {
    const parsed = releaseManifestSchema.safeParse(JSON.parse(readFileSync(join(RELEASES_DIR, name), "utf8")));
    if (!parsed.success) { fail(`${name}: ${parsed.error.issues.map((issue) => `${issue.path.join(".")} ${issue.message}`).join("; ")}`); continue; }
    const manifest = parsed.data;
    for (const file of manifest.files) {
      const absolute = join(PUBLIC, file.path);
      if (!existsSync(absolute)) { fail(`${manifest.quarter}: missing frozen file ${file.path}`); continue; }
      const actual = digestFile(new Uint8Array(readFileSync(absolute)));
      if (actual.sha256 !== file.sha256) fail(`${manifest.quarter}: ${file.path} changed after the release was frozen`);
    }
    const sumFile = join(RELEASES_DIR, manifest.quarter, "manifest.sha256");
    const expectedSums = manifest.files.map((file) => `${file.sha256}  ${file.path}`).join("\n") + "\n";
    if (!existsSync(sumFile) || readFileSync(sumFile, "utf8") !== expectedSums) fail(`${manifest.quarter}: manifest.sha256 does not match the release manifest`);
    releases.push(manifest);
  }
}
releases.sort((a, b) => b.quarter.localeCompare(a.quarter));

// ---- 5. Outputs ----------------------------------------------------------------------------
const newest = releases[0];
const latest = newest ? latestSchema.parse({
  schema_version: SCHEMA_VERSION, generated_at: newest.frozen_at, latest_release: newest.quarter,
  manifest_path: publicPath(join(RELEASES_DIR, `${newest.quarter}-manifest.json`)),
  manifest_sha256: digestFile(new Uint8Array(readFileSync(join(RELEASES_DIR, `${newest.quarter}-manifest.json`)))).sha256,
  record_count: newest.record_count,
}) : null;
const index = {schema_version: SCHEMA_VERSION, records: compiled, releases, latest};
const outputs: Array<[string, string]> = [[GENERATED, json(index)]];
if (latest) outputs.push([LATEST, json(latest)]);

for (const [file, content] of outputs) {
  const current = existsSync(file) ? readFileSync(file, "utf8") : null;
  if (current === content) continue;
  if (check) fail(`${relative(ROOT, file)} is stale; run: node scripts/build-manifests.ts`);
  else { mkdirSync(join(file, ".."), {recursive: true}); writeFileSync(file, content); }
}

finish();

function finish(): never {
  if (problems.length) {
    console.error(`Frontier Drift manifest check failed (${problems.length}):\n${problems.map((problem) => `  • ${problem}`).join("\n")}`);
    process.exit(1);
  }
  console.log(`OK: ${compiled.length} record versions across ${byId.size} records, ${releases.length} frozen release(s) verified.`);
  process.exit(0);
}
