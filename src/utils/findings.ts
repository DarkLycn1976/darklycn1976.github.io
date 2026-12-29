import data from "@/data/findings.json";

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
