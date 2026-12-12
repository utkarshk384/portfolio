"use client";

import Image from "next/image";
import { Fragment, useState } from "react";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloudIcon,
  CodeBracketIcon,
  CpuChipIcon,
  MinusIcon,
  PlusIcon,
  Square3Stack3DIcon,
  WindowIcon,
} from "@heroicons/react/24/outline";

import { TechIcon } from "@/components/Icons/technology";
import type { TechIconType } from "@/components/Icons/technology";
import { data } from "@/src/data";
import { Marker } from "./Marker";
import styles from "./content.module.css";

const labels: Partial<Record<TechIconType, string>> = {
  CPP: "C++",
  Javascript: "JavaScript",
  Mysql: "MySQL",
  NextJS: "Next.js",
  NodeJS: "Node.js",
  Typescript: "TypeScript",
};

function Stack({ items }: { items: TechIconType[] }) {
  return (
    <ul className={styles.stack} aria-label="Technologies">
      {items.map((item) => (
        <li key={item}>{labels[item] ?? item}</li>
      ))}
    </ul>
  );
}

export function About() {
  return (
    <div className={styles.about}>
      <h3>I’m Utkarsh, a full-stack developer from Bhutan.</h3>
      <p>
        In 2013, I pressed <kbd>F12</kbd> on a gaming website and started
        changing the HTML. That’s how I got into programming.
      </p>
      <p>Outside of work, I’m usually playing games or listening to music.</p>
      <details className={styles.inspect}>
        <summary className={styles.action}>
          Inspect this scene <ArrowUpRightIcon aria-hidden="true" />
        </summary>
        <dl>
          <dt>
            <Square3Stack3DIcon aria-hidden="true" />
            Artwork
          </dt>
          <dd>The painted reef sits behind the text and controls.</dd>
          <dt>
            <CodeBracketIcon aria-hidden="true" />
            HTML
          </dt>
          <dd>This inspector uses the browser’s built-in details element.</dd>
          <dt>
            <WindowIcon aria-hidden="true" />
            CSS
          </dt>
          <dd>On narrow screens, the work previews move below their titles.</dd>
        </dl>
      </details>
    </div>
  );
}

// Closing an earlier inline panel can move the newly selected row offscreen.
function keepRowVisible(button: HTMLButtonElement) {
  requestAnimationFrame(() => {
    if (button.getBoundingClientRect().top < 0) {
      button.scrollIntoView({ block: "start" });
    }
  });
}

export function Experience() {
  const [selected, setSelected] = useState<number | null>(0);

  return (
    <div className={styles.experience}>
      {data.experience.map((job, index) => {
        const open = selected === index;
        const id = `role-details-${index}`;
        const ToggleIcon = open ? MinusIcon : PlusIcon;
        return (
          <Fragment key={job.companyName}>
            <div className={styles.job}>
              <div className={styles.role}>
                <Marker depth={125 + index * 100} active={open} />
                <h3>
                  <Image src={job.logoUrl} width={44} height={44} alt="" />
                  {job.companyName}
                </h3>
                <p>{job.position.replace("DevOPS", "DevOps")}</p>
              </div>
              <p>
                {job.duration
                  .replace(" - ", " – ")
                  .replace("Current", "Present")}
              </p>
              <button
                type="button"
                className={styles.action}
                aria-expanded={open}
                aria-controls={id}
                onClick={(event) => {
                  setSelected(open ? null : index);
                  if (!open) keepRowVisible(event.currentTarget);
                }}
              >
                {open ? "Hide details" : "Explore my work"}
                <span className="sr-only"> at {job.companyName}</span>
                <ToggleIcon aria-hidden="true" />
              </button>
            </div>
            <div id={id} className={styles.work} hidden={!open}>
              <h3>My work at {job.companyName}</h3>
              <dl>
                {job.highlights.map(([title, description]) => (
                  <Fragment key={title}>
                    <dt>{title}</dt>
                    <dd>{description}</dd>
                  </Fragment>
                ))}
              </dl>
              <Stack items={job.technologies} />
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

type Project = (typeof data.projects)[number];

const projectSummaries: Record<string, string> = {
  "Ideal Travel Creations":
    "A travel guide to Bhutan with destinations and trip ideas.",
  "Moss Tech": "Courses and articles on DevOps and data science.",
};

function ProjectPreview({ project }: { project: Project }) {
  const [slide, setSlide] = useState(0);
  const count = project.images.length;
  const view = project.images[slide]
    .split("/")
    .pop()
    ?.replace(".webp", "")
    .replace(/-/g, " ");
  const links = [
    { title: "Live site", url: project.projectUrl },
    { title: "GitHub", url: project.githubUrl },
    { title: "Figma", url: project.figmaUrl },
  ];

  return (
    <>
      <div className={styles.gallery}>
        <div className={styles.screenshot}>
          <Image
            fill
            sizes="(min-width: 960px) 48vw, 90vw"
            src={project.images[slide]}
            alt={`${project.title} ${view} screenshot`}
          />
        </div>
        {count > 1 && (
          <div className={styles.controls}>
            <button
              type="button"
              aria-label="Previous screenshot"
              onClick={() => setSlide((slide + count - 1) % count)}
            >
              <ChevronLeftIcon aria-hidden="true" />
            </button>
            <span aria-live="polite">
              {slide + 1} / {count}
            </span>
            <button
              type="button"
              aria-label="Next screenshot"
              onClick={() => setSlide((slide + 1) % count)}
            >
              <ChevronRightIcon aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <h3>{project.title}</h3>
      <p>{projectSummaries[project.title] ?? project.description.join(". ")}</p>
      <Stack items={project.technologies} />
      <div className={styles.links}>
        {links.map(
          ({ title, url }) =>
            url && (
              <a
                key={title}
                href={url}
                className={styles.action}
                target="_blank"
                rel="noopener noreferrer"
              >
                {title}
                <span className="sr-only">
                  {" "}
                  for {project.title} (opens in a new tab)
                </span>
                <ArrowUpRightIcon aria-hidden="true" />
              </a>
            )
        )}
      </div>
    </>
  );
}

export function Projects() {
  const [selected, setSelected] = useState(0);

  return (
    <div className={styles.projects}>
      {data.projects.map((project, index) => {
        const open = selected === index;
        const id = `project-preview-${index}`;
        return (
          <Fragment key={project.title}>
            <div className={styles.projectRow}>
              <Marker depth={340 + index * 30} active={open} />
              <button
                type="button"
                aria-expanded={open}
                aria-controls={id}
                onClick={(event) => {
                  setSelected(index);
                  keepRowVisible(event.currentTarget);
                }}
              >
                {project.title}
                {open && <ArrowRightIcon aria-hidden="true" />}
              </button>
            </div>
            <div id={id} className={styles.preview} hidden={!open}>
              {open && <ProjectPreview project={project} />}
            </div>
          </Fragment>
        );
      })}
    </div>
  );
}

const credentials = [
  { title: "Solutions Architect", issuer: "AWS", Icon: CloudIcon },
  { title: "AI Practitioner", issuer: "AWS", Icon: CpuChipIcon },
];

export function Certifications() {
  const [active, setActive] = useState<number | null>(null);

  return (
    <div className={styles.certifications}>
      <ul>
        {credentials.map(({ title, issuer, Icon }, index) => (
          <li
            className={styles.credential}
            key={title}
            onMouseEnter={() => setActive(index)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
            tabIndex={0}
          >
            <Marker depth={530 + index * 20} active={active === index} />
            <span className={styles.badge}>
              <Icon aria-hidden="true" />
            </span>
            <h3>{title}</h3>
            <span>{issuer}</span>
            <em title="Verification link coming soon" aria-disabled="true">
              Verify ↗
            </em>
          </li>
        ))}
      </ul>
    </div>
  );
}

const disciplines: Record<string, TechIconType[]> = {
  Languages: ["Typescript", "Go", "Javascript", "Python", "CPP", "Bash"],
  Frameworks: ["React", "NextJS", "Django", "Express", "Tailwind", "Strapi"],
  Infrastructure: [
    "Docker",
    "Kubernetes",
    "Terraform",
    "AWS",
    "Azure",
    "Helm",
    "Jenkins",
  ],
};

function ToolList({ items }: { items: TechIconType[] }) {
  return (
    <ul>
      {items.map((item) => {
        const Icon = TechIcon[item];
        return (
          <li key={item}>
            <div aria-hidden="true" data-tool={item}>
              <Icon width={56} height={56} />
            </div>
            {labels[item] ?? item}
          </li>
        );
      })}
    </ul>
  );
}

export function Tools() {
  return (
    <div className={styles.tools}>
      {Object.entries(disciplines).map(([name, items]) => (
        <div key={name} className={styles.group}>
          <h3>{name}</h3>
          <ToolList items={items.slice(0, 4)} />
          <details>
            <summary className={styles.action}>
              <span>Show more</span>
              <span>Show less</span>
              <span className="sr-only">{name.toLowerCase()} tools</span>
              <PlusIcon aria-hidden="true" />
            </summary>
            <ToolList items={items.slice(4)} />
          </details>
        </div>
      ))}
    </div>
  );
}
