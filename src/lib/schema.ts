// Frontier Drift record schema. This file is imported by the app and by scripts/build-manifests.ts
// (run directly by Node), so it must stay self-contained: no path aliases, no local imports.
import {z} from "zod";

export const SCHEMA_VERSION = "1.0.0";
export const CURRENT_METHODOLOGY = "v2026.1";

/** REC-YYYY-NNNN. For 2045 scenarios the year is the scenario horizon, not a date something happened. */
export const RECORD_ID = /^REC-\d{4}-\d{4}$/;
/** ISO-8601 calendar date at year, month or day precision: 2025, 2025-07, 2025-07-08. */
const ISO_REDUCED_DATE = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/;
const SHA256_HEX = /^[0-9a-f]{64}$/;

export const RECORD_STATUSES = ["verified", "disputed", "retracted", "scenario-2045"] as const;
export const SEVERITY_TIERS = ["T0-anecdote", "T1-incident", "T2-cascade", "T3-systemic-shock"] as const;
export const ERA_TAGS = ["era:pre-2024", "era:2024-2026-frontier", "era:2045-horizon"] as const;
export const HARM_LEVELS = ["none", "limited", "material", "severe", "unknown"] as const;
export const EVIDENCE_TYPES = ["primary-report", "official-bulletin", "press", "court-or-legal", "signpost"] as const;

const harmLevel = z.enum(HARM_LEVELS);

export const evidenceSchema = z.object({
  type: z.enum(EVIDENCE_TYPES),
  title: z.string().min(3),
  publisher: z.string().min(2),
  uri: z.url({protocol: /^https$/}),
  published_at: z.string().regex(ISO_REDUCED_DATE).nullable(),
  /** When Frontier Drift fetched the source. */
  retrieved_at: z.iso.datetime(),
  /** SHA-256 of the HTTP response body as retrieved, or null when the source could not be captured. */
  content_hash: z.string().regex(SHA256_HEX).nullable(),
});

export const recordSchema = z.object({
  id: z.string().regex(RECORD_ID),
  schema_version: z.literal(SCHEMA_VERSION),
  methodology_release: z.string().regex(/^v20\d{2}\.\d+$/),
  status: z.enum(RECORD_STATUSES),
  title: z.string().min(8).max(160),
  summary: z.string().min(40).max(900),
  occurred_at: z.string().regex(ISO_REDUCED_DATE),
  occurred_at_note: z.string().max(200).optional(),
  system: z.object({
    class: z.string().regex(/^[a-z0-9-]+$/),
    identifier_type: z.enum(["product", "model", "category", "actor"]),
    identifier: z.string().min(2),
  }),
  taxonomy: z.object({
    version: z.string().regex(/^v20\d{2}\.\d+$/),
    modes: z.array(z.string().regex(/^[a-z0-9-]+$/)).min(1),
    domains: z.array(z.string().regex(/^[a-z0-9-]+$/)).min(1),
    severity_tier: z.enum(SEVERITY_TIERS),
    era_tag: z.enum(ERA_TAGS),
  }),
  harms: z.object({
    physical: harmLevel,
    economic: harmLevel,
    legal_regulatory: harmLevel,
    provenance_integrity: harmLevel,
    /** Why each level was assigned, in plain language. Required so every rating is explainable. */
    basis: z.string().min(20),
  }),
  evidence: z.array(evidenceSchema).min(1),
  canonicals: z.object({
    primary_http: z.url({protocol: /^https$/}),
    doi: z.string().regex(/^10\.\d{4,9}\/\S+$/).nullable(),
    did_uri: z.string().regex(/^did:web:[a-z0-9.-]+(:[A-Za-z0-9._-]+)*$/).nullable(),
  }),
  revisions: z.object({
    version: z.number().int().positive(),
    supersedes: z.string().nullable(),
    canonical_concept_id: z.string().regex(RECORD_ID),
    superseded_by: z.string().nullable().optional(),
    recorded_at: z.iso.datetime(),
    change_note: z.string().min(3),
  }),
}).superRefine((record, ctx) => {
  const scenario = record.status === "scenario-2045";
  if (scenario !== (record.taxonomy.era_tag === "era:2045-horizon")) {
    ctx.addIssue({code: "custom", path: ["taxonomy", "era_tag"], message: "2045 scenarios, and only scenarios, carry era:2045-horizon"});
  }
  // Observed records sit in the era their date falls in: before 2024, or 2024 to 2026.
  if (!scenario) {
    const early = Number(record.occurred_at.slice(0, 4)) < 2024;
    if (early !== (record.taxonomy.era_tag === "era:pre-2024")) {
      ctx.addIssue({code: "custom", path: ["taxonomy", "era_tag"], message: "Records dated before 2024, and only those, carry era:pre-2024"});
    }
  }
  if (!scenario && record.evidence.every((item) => item.type === "signpost")) {
    ctx.addIssue({code: "custom", path: ["evidence"], message: "A non-scenario record needs at least one direct source, not only signposts"});
  }
  if (record.revisions.version === 1 && record.revisions.supersedes !== null) {
    ctx.addIssue({code: "custom", path: ["revisions", "supersedes"], message: "Version 1 cannot supersede anything"});
  }
  if (record.revisions.version > 1 && record.revisions.supersedes !== `${record.id}/v${record.revisions.version - 1}`) {
    ctx.addIssue({code: "custom", path: ["revisions", "supersedes"], message: "A revision must supersede the previous version of the same record"});
  }
  if (!record.canonicals.primary_http.endsWith(`/records/${record.id}`)) {
    ctx.addIssue({code: "custom", path: ["canonicals", "primary_http"], message: "primary_http must end in /records/<id>"});
  }
});

export type FrontierRecord = z.infer<typeof recordSchema>;
export type Evidence = z.infer<typeof evidenceSchema>;
export type RecordStatus = (typeof RECORD_STATUSES)[number];
export type SeverityTier = (typeof SEVERITY_TIERS)[number];
export type EraTag = (typeof ERA_TAGS)[number];
export type HarmLevel = (typeof HARM_LEVELS)[number];

/** What the build script adds to each record version after hashing the exact file bytes. */
export const digestsSchema = z.object({
  path: z.string(),
  bytes: z.number().int().positive(),
  sha256: z.string().regex(SHA256_HEX),
  /** RFC 6920 named-information URI. */
  ni_uri: z.string().startsWith("ni:///sha-256;"),
  /** CIDv1, raw codec, sha2-256, base32. Identifies these exact bytes; not a promise that they are pinned on IPFS. */
  cid: z.string().startsWith("b"),
});

export const compiledRecordSchema = z.object({record: recordSchema, digests: digestsSchema});
export type CompiledRecord = z.infer<typeof compiledRecordSchema>;
export type Digests = z.infer<typeof digestsSchema>;

export const releaseFileSchema = z.object({path: z.string(), bytes: z.number().int().positive(), sha256: z.string().regex(SHA256_HEX), cid: z.string()});

export const releaseManifestSchema = z.object({
  quarter: z.string().regex(/^\d{4}-Q[1-4]$/),
  status: z.literal("frozen"),
  frozen_at: z.iso.datetime(),
  schema_version: z.literal(SCHEMA_VERSION),
  methodology_release: z.string(),
  record_count: z.number().int().nonnegative(),
  records: z.array(z.object({id: z.string().regex(RECORD_ID), version: z.number().int().positive(), status: z.enum(RECORD_STATUSES), sha256: z.string().regex(SHA256_HEX)})),
  files: z.array(releaseFileSchema),
  notes: z.string(),
});
export type ReleaseManifest = z.infer<typeof releaseManifestSchema>;

export const latestSchema = z.object({
  schema_version: z.literal(SCHEMA_VERSION),
  generated_at: z.iso.datetime(),
  latest_release: z.string().regex(/^\d{4}-Q[1-4]$/),
  manifest_path: z.string(),
  manifest_sha256: z.string().regex(SHA256_HEX),
  record_count: z.number().int().nonnegative(),
});
export type LatestPointer = z.infer<typeof latestSchema>;
