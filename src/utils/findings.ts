import data from "@/data/findings.json";
import { scenarios } from "@/data/scenarios";

export type Severity = "Critical" | "High" | "Medium" | "Low";

export interface Finding {
  /** CVE ID, or the GHSA ID while no CVE is assigned */
  id: string;
  title: string;
  /** Product and affected versions */
  affected: string;
  /** CVSS 3.1 base score */
  score: number;
  cwe: string;
  /** Day the advisory became public, YYYY-MM-DD */
  date: string;
  /** Credit is shared with other reporters */
  joint: boolean;
  /** Missing when a CVE record links no advisory */
  advisory: string | null;
  /** File name of the write-up in src/content/posts, without .md */
  post?: string;
}

export const SEVERITIES: Severity[] = ["Critical", "High", "Medium", "Low"];

export const findings = (data as Finding[]).toSorted(
  (a, b) => b.date.localeCompare(a.date) || b.score - a.score
);

export const hasCve = ({ id }: Finding) => id.startsWith("CVE-");

export function severityOf({ score }: Finding): Severity {
  if (score >= 9) return "Critical";
  if (score >= 7) return "High";
  if (score >= 4) return "Medium";
  return "Low";
}

/** The CVE record when there is one, otherwise the advisory */
export const recordUrl = (finding: Finding) =>
  hasCve(finding)
    ? `https://www.cve.org/CVERecord?id=${finding.id}`
    : (finding.advisory ?? undefined);

export interface Project {
  name: string;
  /** Address of the project's first row on the CVE page */
  anchor: string;
  /** Highest score first */
  findings: Finding[];
}

/** "MQTT.js" from "MQTT.js 5.6.0 to 5.17.0" */
export const projectOf = ({ affected }: Finding) =>
  affected.split(/ (?=[<>=]|v?\d)/)[0];

export const anchorOf = (project: string) =>
  project.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** The key of a post's attack scene, and the project the post is about */
export function subjectOf(post: string) {
  const key = findings.find(finding => finding.post === post)?.id ?? post;
  return { key, project: scenarios[key]?.project };
}

/** Every project with a finding, the most severe first */
export const projects: Project[] = [...Map.groupBy(findings, projectOf)]
  .map(([name, items]) => ({
    name,
    anchor: anchorOf(name),
    findings: items.toSorted((a, b) => b.score - a.score),
  }))
  .toSorted((a, b) => b.findings[0].score - a.findings[0].score);
