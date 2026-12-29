import assert from "node:assert/strict";
import { test } from "node:test";
import {
  describe,
  merge,
  rangesFromAdvisory,
  rangesFromCve,
} from "./sync-findings.mjs";

const link = "https://github.com/a/b/security/advisories/";
const entry = (over = {}) => ({
  cve: "CVE-2026-10001",
  project: "Thing",
  issue: "A bug",
  score: 7.5,
  cwe: "CWE-22",
  joint: false,
  advisory: `${link}GHSA-aaaa-bbbb-cccc`,
  date: "2026-12-01",
  ...over,
});
const row = (over = {}) => ({
  id: "CVE-2026-10001",
  title: "A bug",
  affected: "Thing < 2, on Linux",
  score: 7.5,
  cwe: "CWE-22",
  date: "2026-12-01",
  joint: false,
  advisory: `${link}GHSA-aaaa-bbbb-cccc`,
  ...over,
});

test("an unchanged list changes nothing", () => {
  const rows = [row({ post: "my-post" })];
  const result = merge(rows, [entry()]);
  assert.equal(JSON.stringify(result.rows), JSON.stringify(rows));
  assert.deepEqual(result.log, []);
});

test("a new finding is added in date order", () => {
  const newer = entry({
    cve: "CVE-2026-10002",
    advisory: null,
    date: "2026-12-05",
  });
  const { rows, log } = merge([row()], [entry(), newer]);
  assert.deepEqual(
    rows.map(r => r.id),
    ["CVE-2026-10002", "CVE-2026-10001"]
  );
  assert.equal(rows[0].affected, "Thing");
  assert.equal(rows[0].advisory, null);
  assert.deepEqual(log, ["new: CVE-2026-10002"]);
});

test("an advisory that gets a CVE keeps its versions and write-up", () => {
  const old = row({ id: "GHSA-aaaa-bbbb-cccc", post: "my-post" });
  const { rows } = merge([old], [entry({ score: 9.8 })]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, "CVE-2026-10001");
  assert.equal(rows[0].score, 9.8);
  assert.equal(rows[0].affected, "Thing < 2, on Linux");
  assert.equal(rows[0].post, "my-post");
});

test("a withdrawn finding is removed", () => {
  const other = row({ id: "CVE-2026-10009", advisory: null });
  const { rows, log } = merge([row(), other], [entry()]);
  assert.equal(rows.length, 1);
  assert.deepEqual(log, ["removed: CVE-2026-10009"]);
});

test("a broken source stops the run", () => {
  const many = Array.from({ length: 13 }, (_, i) =>
    entry({ cve: `CVE-2026-2000${i}`, advisory: null })
  );
  const three = [1, 2, 3].map(i =>
    row({ id: `CVE-2026-3000${i}`, advisory: null })
  );
  assert.throws(() => merge([row()], []), /empty/);
  assert.throws(() => merge([row()], { message: "Not Found" }), /empty/);
  assert.throws(() => merge([row()], [entry(), ...many]), /looks wrong/);
  assert.throws(() => merge([row(), ...three], [entry()]), /looks wrong/);
});

test("bad entries are refused", () => {
  const bad = [
    { cve: null, advisory: null },
    { cve: "CVE-1-1" },
    { score: "9.8<b>" },
    { score: null },
    { date: "yesterday" },
    { issue: "" },
    { advisory: "javascript:alert(1)" },
    { advisory: 'https://example.com/"onclick=' },
  ];
  for (const over of bad) assert.throws(() => merge([row()], [entry(over)]));
});

test("versions from a CVE record", () => {
  const record = versions => ({
    containers: { cna: { affected: [{ versions }] } },
  });
  const read = (...versions) =>
    describe(
      "X",
      rangesFromCve(record(versions.map(v => ({ status: "affected", ...v }))))
    );
  assert.equal(read({ version: "0", lessThan: "24.5.10" }), "X < 24.5.10");
  assert.equal(
    read({ version: "5.6.0", lessThan: "5.18.0" }),
    "X >= 5.6.0 < 5.18.0"
  );
  assert.equal(
    read({ version: "1.0", lessThanOrEqual: "1.4" }),
    "X 1.0 to 1.4"
  );
  assert.equal(read({ version: "< 4.3.0" }), "X < 4.3.0");
  assert.equal(read({ version: "all <script>" }), "X");
  assert.equal(read({ version: "9", status: "unaffected" }), "X");
  assert.equal(describe("X", rangesFromCve({})), "X");
});

test("versions from an advisory", () => {
  const advisory = {
    vulnerabilities: [
      { vulnerable_version_range: "< 2.9.2" },
      { vulnerable_version_range: ">= 3.0.0, < 3.5.3" },
    ],
  };
  assert.equal(
    describe("needle", rangesFromAdvisory(advisory)),
    "needle < 2.9.2, >= 3.0.0 < 3.5.3"
  );
});
