import { technologyIcons } from "@/src/technologies";
import type { Technology } from "@/src/technologies";
import type { Routes } from "@/src/stores/navigation";
import portfolio from "./portfolio.json";

type Pair = [string, string];
type PortfolioSource = {
  resumeUrl: string;
  navigationText: Record<Routes, string[]>;
  sections: Record<Routes, string>;
  profile: {
    name: string;
    role: string;
    greeting: string;
    description: string;
  };
  about: { title: string; intro: string; paragraphs: string[] };
  experience: {
    companyName: string;
    position: string;
    duration: string;
    logoUrl: string;
    highlights: string[][];
    technologies: string[];
  }[];
  projects: {
    title: string;
    summary: string;
    images: string[];
    technologies: string[];
    githubUrl: string;
    projectUrl: string;
    figmaUrl: string;
  }[];
  certifications: {
    title: string;
    issuer: string;
    issuedAt: string;
    expiresAt: string | null;
    badge: string;
    verificationUrl: string;
  }[];
  tools: Record<string, string[]>;
  contact: {
    title: string;
    message: string;
    links: { label: string; url: string }[];
  };
};

// The JSON import is checked structurally by TypeScript. Validate the
// remaining constraints before either the page or the API can serve it.
function pair(items: string[], field: string): Pair {
  if (items.length !== 2 || items.some((item) => !item.trim())) {
    throw new Error(`Expected two non-empty strings in ${field}`);
  }
  return [items[0], items[1]];
}

function technologies(items: string[]): Technology[] {
  return items.map((name) => {
    if (!Object.prototype.propertyIsEnumerable.call(technologyIcons, name)) {
      throw new Error(`Unknown portfolio technology: ${name}`);
    }
    return name as Technology;
  });
}

function validateDate(value: string, field: string) {
  // Date.parse can roll invalid days into the next month. Require an exact
  // round trip to the date-only format used by the certificate's <time>.
  const timestamp = Date.parse(value);
  if (
    !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value) ||
    !Number.isFinite(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== value
  ) {
    throw new Error(`Expected a valid YYYY-MM-DD date in ${field}`);
  }
}

function parsePortfolio(source: PortfolioSource) {
  const navigationText = {} as Record<Routes, Pair>;
  for (const route of Object.keys(source.sections) as Routes[]) {
    navigationText[route] = pair(source.navigationText[route], route);
  }
  source.certifications.forEach(({ issuedAt, expiresAt }, index) => {
    validateDate(issuedAt, `certifications[${index}].issuedAt`);
    if (expiresAt !== null) {
      validateDate(expiresAt, `certifications[${index}].expiresAt`);
    }
  });
  // resumeUrl is country-restricted and must not reach the public data.
  const { resumeUrl: _, ...publicSource } = source;
  return {
    ...publicSource,
    navigationText,
    experience: source.experience.map((job) => ({
      ...job,
      highlights: job.highlights.map((entry) => pair(entry, job.companyName)),
      technologies: technologies(job.technologies),
    })),
    projects: source.projects.map((project) => ({
      ...project,
      technologies: technologies(project.technologies),
    })),
    tools: Object.fromEntries(
      Object.entries(source.tools).map(([name, items]) => [
        name,
        technologies(items),
      ])
    ),
  };
}

export const data = parsePortfolio(portfolio);
export type Portfolio = typeof data;
