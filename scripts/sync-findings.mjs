/* eslint-disable no-console */
// Copies published findings from the profile repository into the ledger.
//
//   node scripts/sync-findings.mjs [source file or URL]
//
// The profile's list decides which findings exist, and their ID, title, score,
// weakness, date and credit. Two fields belong to this site and are never
// overwritten: `affected` (looked up once for a new finding) and `post`.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const SOURCE =
  "https://raw.githubusercontent.com/DarkLycn1976/DarkLycn1976/main/src/findings.json";
const LEDGER = new URL("../src/data/findings.json", import.meta.url);
const STATE = new URL("../src/data/sync.json", import.meta.url);

// More than this in one day means the source is broken, not that I was busy.
const MAX_NEW = 12;
const MAX_REMOVED = 2;

const CVE = /^CVE-\d{4}-\d{4,7}$/;
const GHSA = /GHSA(?:-[a-z0-9]{4}){3}/;
const REPO_ADVISORY =
  /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)\/security\/advisories\/(GHSA(?:-[a-z0-9]{4}){3})$/;

const ghsaOf = text => text?.match(GHSA)?.[0];

/** Turns one entry of the profile's list into ledger fields, or throws. */
export function readEntry(entry) {
  const id = entry.cve ?? ghsaOf(entry.advisory);
  const problem =
    (!CVE.test(id) && !GHSA.test(id) && "no CVE or GHSA ID") ||
    (typeof entry.issue !== "string" && "no title") ||
    (!entry.issue.trim() && "no title") ||
    (typeof entry.project !== "string" && "no project") ||
    ((typeof entry.score !== "number" ||
      !(entry.score >= 0 && entry.score <= 10)) &&
      "bad score") ||
    (!/^\d{4}-\d\d-\d\d$/.test(entry.date) && "bad date") ||
    (entry.advisory &&
      !/^https:\/\/[^\s"'<>]+$/.test(entry.advisory) &&
      "bad advisory link");
  if (problem) throw new Error(`${id ?? "unnamed entry"}: ${problem}`);
  return {
    id,
    title: entry.issue.trim(),
    score: entry.score,
    cwe: entry.cwe ?? "",
    date: entry.date,
    joint: Boolean(entry.joint),
    advisory: entry.advisory ?? null,
  };
}

/** Applies the profile's list to the ledger. Pure, so it can be tested. */
export function merge(rows, source) {
  if (!Array.isArray(source) || source.length === 0)
    throw new Error("The profile's list is empty or not a list.");

  const left = new Set(rows);
  const take = test => {
    const row = [...left].find(test);
    left.delete(row);
    return row;
  };
  const log = [];
  const added = [];
  const updated = new Map();

  const entries = source.map(entry => [readEntry(entry), entry.project]);
  for (const [next, project] of entries) {
    const ghsa = ghsaOf(next.advisory);
    const row =
      take(({ id }) => id === next.id) ??
      // An advisory that has been given its CVE ID since the last run
      (ghsa && take(({ id }) => id === ghsa));

    if (!row) {
      const { id, title, ...rest } = next;
      added.push({ id, title, affected: project, ...rest });
      log.push(`new: ${id}`);
      continue;
    }
    if (row.id !== next.id) log.push(`${row.id} is now ${next.id}`);
    const { id, title, score, cwe, date, joint, advisory } = next;
    const { affected, post } = row;
    updated.set(row, {
      ...{ id, title, affected, score, cwe, date, joint, advisory },
      ...(post && { post }),
    });
  }

  for (const { id } of left) log.push(`removed: ${id}`);
  if (added.length > MAX_NEW)
    throw new Error(`${added.length} new findings at once looks wrong.`);
  if (left.size > MAX_REMOVED)
    throw new Error(`${left.size} findings removed at once looks wrong.`);

  const kept = rows.filter(row => updated.has(row)).map(r => updated.get(r));
  const merged = [...kept, ...added].sort(
    (a, b) => b.date.localeCompare(a.date) || b.score - a.score
  );
  const projects = new Map(entries.map(([{ id }, project]) => [id, project]));
  return { rows: merged, projects, log };
}

const version = text =>
  /^v?\d[\w.+-]{0,29}$/.test(text ?? "") ? String(text) : undefined;

/** "Magic < 24.5.10" from the version ranges of a public record */
export function describe(project, ranges) {
  const list = [...new Set(ranges.filter(Boolean))];
  if (list.length === 0) return project;
  const shown = list.slice(0, 3).join(", ");
  return `${project} ${shown}${list.length > 3 ? " and others" : ""}`;
}

export function rangesFromCve(record) {
  return (record.containers?.cna?.affected ?? [])
    .flatMap(({ versions }) => versions ?? [])
    .filter(({ status }) => status === "affected")
    .map(v => {
      const from = version(v.version);
      const start = from && !/^v?0(\.0)*$/.test(from) ? from : undefined;
      const before = version(v.lessThan);
      const until = version(v.lessThanOrEqual);
      if (before) return start ? `>= ${start} < ${before}` : `< ${before}`;
      if (until) return start ? `${start} to ${until}` : `<= ${until}`;
      return start ?? rangeText(v.version);
    });
}

export const rangesFromAdvisory = advisory =>
  (advisory.vulnerabilities ?? []).map(v =>
    rangeText(v.vulnerable_version_range)
  );

/** Accepts only text such as "< 4.3.0" or ">= 3.0.0, < 3.5.3" */
function rangeText(text) {
  const parts = String(text ?? "")
    .split(",")
    .map(part => part.trim().match(/^([<>]=?|=)\s*(v?\d[\w.+-]{0,29})$/));
  return parts.every(Boolean)
    ? parts.map(([, sign, v]) => `${sign} ${v}`).join(" ")
    : undefined;
}

async function getJson(url) {
  const headers = { "User-Agent": "ledger-sync" };
  const token = process.env.GH_TOKEN;
  if (token && url.startsWith("https://api.github.com/"))
    headers.Authorization = `Bearer ${token}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error(`${response.status} from ${url}`);
      return await response.json();
    } catch (error) {
      if (attempt === 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
    }
  }
}

/** Looks in the CVE record first, then in the advisory. Never fails the run. */
async function lookUpAffected({ id, advisory }, project) {
  const [, owner, repo, ghsa] = advisory?.match(REPO_ADVISORY) ?? [];
  const lookups = [
    CVE.test(id) && [`https://cveawg.mitre.org/api/cve/${id}`, rangesFromCve],
    ghsa && [
      `https://api.github.com/repos/${owner}/${repo}/security-advisories/${ghsa}`,
      rangesFromAdvisory,
    ],
  ].filter(Boolean);
  for (const [url, read] of lookups) {
    try {
      const text = describe(project, read(await getJson(url)));
      if (text !== project) return text;
    } catch (error) {
      console.log(`no versions for ${id} yet: ${error.message}`);
    }
  }
  return project;
}

async function main(from = SOURCE) {
  const before = await readFile(LEDGER, "utf8");
  const source = from.startsWith("https://")
    ? await getJson(from)
    : JSON.parse(await readFile(from, "utf8"));

  const { rows, projects, log } = merge(JSON.parse(before), source);
  for (const row of rows) {
    // Only the project name so far: a new finding, or an earlier lookup failed
    const project = projects.get(row.id);
    if (row.affected === project)
      row.affected = await lookUpAffected(row, project);
  }

  const after = JSON.stringify(rows, null, 2) + "\n";
  if (after !== before) await writeFile(LEDGER, after);

  // GitHub switches off scheduled jobs after 60 quiet days, so this file
  // changes once a month to keep the repository active.
  const month = new Date().toISOString().slice(0, 7);
  await writeFile(STATE, `{ "month": "${month}" }\n`);

  for (const line of log) console.log(line);
  console.log(
    `${rows.length} findings, ledger ${after === before ? "unchanged" : "updated"}`
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  await main(process.argv[2]);
