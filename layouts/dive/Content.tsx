"use client";

import Image from "next/image";
import gsap from "gsap";
import ScrollTrigger from "gsap/dist/ScrollTrigger";
import { Fragment, useEffect, useRef, useState } from "react";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
} from "@heroicons/react/24/outline";

import { technologyIcons } from "@/src/technologies";
import type { Technology } from "@/src/technologies";
import type { Portfolio } from "@/src/data";
import { Marker } from "./Marker";
import styles from "./content.module.css";

const labels: Partial<Record<Technology, string>> = {
  "Fast API": "FastAPI",
  "Github Action": "GitHub Actions",
  Langgraph: "LangGraph",
  CPP: "C++",
  Javascript: "JavaScript",
  Mysql: "MySQL",
  NextJS: "Next.js",
  NodeJS: "Node.js",
  Typescript: "TypeScript",
};

function Stack({ items }: { items: Technology[] }) {
  return (
    <ul className={styles.stack} aria-label="Technologies">
      {items.map((item) => (
        <li key={item}>
          <Image
            src={`/technologies/${technologyIcons[item]}`}
            width={28}
            height={28}
            alt=""
          />
          {labels[item] ?? item}
        </li>
      ))}
    </ul>
  );
}

type SectionProps = { data: Portfolio };

export function About({ data }: SectionProps) {
  return (
    <div className={styles.about}>
      <h3>{data.about.intro}</h3>
      {data.about.paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}

type SlideProps = SectionProps & { paused: boolean };

export function Experience({ data, paused }: SlideProps) {
  return (
    <ScrollGallery
      id="experience"
      paused={paused}
      slides={data.experience.map((job) => ({
        title: job.companyName,
        logo: job.logoUrl,
        content: (
          <div className={styles.work}>
            <header>
              <h3>{job.position.replace("DevOPS", "DevOps")}</h3>
              <p>
                {job.duration
                  .replace(" - ", " – ")
                  .replace("Current", "Present")}
              </p>
            </header>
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
        ),
      }))}
    />
  );
}

type Project = Portfolio["projects"][number];

// Use one source for both layers. Only the tinted copy fades, so the
// original colors show through from the first frame of the transition.
function TintedImage(props: React.ComponentProps<typeof Image>) {
  return (
    <>
      <Image {...props} alt={props.alt} />
      <span className={styles.tint} aria-hidden="true">
        <Image {...props} alt="" />
      </span>
    </>
  );
}

function ProjectPreview({ project }: { project: Project }) {
  const [slide, setSlide] = useState(0);
  const count = project.images.length;
  const view = project.images[slide]
    ?.split("/")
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
      {count > 0 && (
        <div className={styles.gallery}>
          <div className={styles.screenshot}>
            <TintedImage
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
      )}
      <h3>{project.title}</h3>
      <p>{project.summary}</p>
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

export function Projects({ data, paused }: SlideProps) {
  return (
    <ScrollGallery
      id="projects"
      paused={paused}
      slides={data.projects.map((project) => ({
        title: project.title,
        content: <ProjectPreview project={project} />,
      }))}
    />
  );
}

type GalleryProps = {
  id: "projects" | "experience";
  paused: boolean;
  slides: { title: string; logo?: string; content: React.ReactNode }[];
};

function ScrollGallery({ id, paused, slides }: GalleryProps) {
  const roles = id === "experience";
  const previewId = id + "-preview";
  const [selected, setSelected] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger>();
  const preview = useRef<HTMLDivElement>(null);
  const last = slides.length - 1;

  useEffect(() => {
    if (last < 1 || paused || !root.current || !preview.current) return;
    gsap.registerPlugin(ScrollTrigger);
    const section = root.current.closest("section")!;
    const stage = root.current.parentElement!;
    const runway = section.querySelector<HTMLElement>("[data-runway]")!;
    const cards = Array.from(preview.current.children) as HTMLElement[];

    function sync({ progress }: ScrollTrigger) {
      const position = progress * last;
      setSelected(Math.round(position));
      cards.forEach((card, index) => {
        // Leave a reading pause at each end of the slide.
        const delta = index - position;
        const offset = gsap.utils.clamp(0, 1, (Math.abs(delta) - 0.1) / 0.8);
        card.style.visibility = offset >= 1 ? "hidden" : "visible";
        card.style.transform = `translateY(${
          Math.sign(delta) * offset * 100
        }%)`;
      });
    }

    // Adding or removing a runway changes every later section's position.
    // Anchor readers below it to the section end, and readers in the sticky
    // stage to the selected slide. This also covers initial hash navigation.
    function setPinned(pinned: boolean) {
      const before = section.getBoundingClientRect();
      const scroll = window.scrollY;
      const travel = runway.offsetHeight;
      if (pinned) section.dataset.pinned = "true";
      else delete section.dataset.pinned;

      const scan = window.innerHeight * 0.35;
      let top = scroll;
      if (before.bottom <= scan) {
        top += section.getBoundingClientRect().height - before.height;
      } else if (before.top <= scan) {
        if (pinned) {
          const index = cards.findIndex(
            (card) => card.getAttribute("aria-hidden") === "false"
          );
          // Keep any distance already scrolled past the final slide.
          if (index === last && before.top < 0) top += runway.offsetHeight;
          else if (index > 0 || before.top < 0) {
            top += before.top + (runway.offsetHeight * index) / last;
          }
        } else {
          top -= gsap.utils.clamp(0, travel, -before.top);
        }
      }
      if (top !== scroll) {
        window.scrollTo({ top, behavior: "instant" as ScrollBehavior });
      }
    }

    function unpin() {
      if (!trigger.current) return;
      trigger.current.kill();
      trigger.current = undefined;
      setPinned(false);
      cards.forEach((card) => {
        card.style.removeProperty("visibility");
        card.style.removeProperty("transform");
      });
    }

    function measure() {
      // When the full stage cannot fit, leave the selection buttons in
      // control and allow the document to scroll through the whole preview.
      const style = getComputedStyle(section);
      const top = parseFloat(style.paddingTop);
      // The zone's 100svh is stable while mobile browser controls slide
      // in and out. Switching modes mid-scroll changes the habitat height.
      const availableHeight = parseFloat(style.minHeight) || window.innerHeight;
      // The gap after each card separates slides. It can extend below
      // the viewport as long as the links and project list both fit.
      const gap = parseFloat(getComputedStyle(cards[0]).paddingBottom);
      const list = stage.querySelector<HTMLElement>(`.${styles.projectList}`)!;
      const stageTop = stage.getBoundingClientRect().top;
      const contentHeight =
        Math.max(
          list.getBoundingClientRect().bottom,
          preview.current!.getBoundingClientRect().bottom - gap
        ) - stageTop;
      if (contentHeight + top > availableHeight) {
        if (trigger.current) unpin();
        return;
      }
      if (trigger.current) return trigger.current.refresh();
      setPinned(true);
      trigger.current = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: () => "+=" + runway.offsetHeight,
        onUpdate: sync,
        onRefresh: sync,
      });
      sync(trigger.current);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    // Pinning an earlier section moves the trigger without resizing the stage.
    const experience = document.getElementById("experience");
    if (experience && !roles) observer.observe(experience);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      unpin();
    };
  }, [last, paused, roles]);

  useEffect(() => {
    // Both images may be visible mid-slide. Only the active controls
    // should accept focus, without disabling hover on the other image.
    preview.current
      ?.querySelectorAll<HTMLElement>("button, a")
      .forEach((control) => {
        control.inert = !!control.closest('[aria-hidden="true"]');
      });
  }, [selected]);

  return (
    <div className={styles[id]} ref={root}>
      <div className={styles.projectList}>
        {slides.map((slide, index) => {
          const open = selected === index;
          return (
            <div key={slide.title} className={styles.projectRow}>
              <Marker
                slide
                depth={
                  roles
                    ? 125 + Math.round((index * 150) / Math.max(1, last))
                    : 340 +
                      Math.round(index * Math.min(30, 140 / Math.max(1, last)))
                }
                active={open}
              />
              <button
                type="button"
                aria-pressed={open}
                aria-controls={previewId}
                onClick={() => {
                  const scroll = trigger.current;
                  if (!scroll) {
                    setSelected(index);
                    const box = preview.current?.getBoundingClientRect();
                    if (box && box.bottom > window.innerHeight) {
                      preview.current?.scrollIntoView({ block: "start" });
                    }
                    return;
                  }
                  window.scrollTo({
                    top:
                      scroll.start +
                      ((scroll.end - scroll.start) * index) / last,
                    behavior: "smooth",
                  });
                }}
              >
                {slide.logo && (
                  <Image src={slide.logo} width={44} height={44} alt="" />
                )}
                {slide.title}
                {open && <ArrowRightIcon aria-hidden="true" />}
              </button>
            </div>
          );
        })}
      </div>
      <div id={previewId} ref={preview} className={styles.preview}>
        {slides.map((slide, index) => (
          <article
            className={styles.card}
            key={slide.title}
            aria-label={slide.title}
            aria-hidden={selected !== index}
          >
            {slide.content}
          </article>
        ))}
      </div>
    </div>
  );
}

const certificateDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function CertificateDate({ date }: { date: string }) {
  return <time dateTime={date}>{certificateDate.format(new Date(date))}</time>;
}

export function Certifications({ data }: SectionProps) {
  const [active, setActive] = useState<number | null>(null);

  return (
    <div className={styles.certifications}>
      <ul>
        {data.certifications.map(
          (
            { title, badge, issuer, issuedAt, expiresAt, verificationUrl },
            index
          ) => (
            <li
              className={styles.credential}
              key={title}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setActive(null);
              }}
            >
              <Marker depth={530 + index * 20} active={active === index} />
              <span className={styles.badge}>
                <TintedImage
                  src={badge}
                  alt=""
                  width={500}
                  height={500}
                  unoptimized
                />
              </span>
              <div>
                <h3>{title}</h3>
                <p className={styles.dates}>
                  <span>
                    Issued <CertificateDate date={issuedAt} />
                  </span>
                  <span>
                    {expiresAt ? (
                      <>
                        Expires <CertificateDate date={expiresAt} />
                      </>
                    ) : (
                      "Does not expire"
                    )}
                  </span>
                </p>
              </div>
              <span>{issuer}</span>
              {verificationUrl ? (
                <a
                  className={styles.action}
                  href={verificationUrl}
                  aria-label={`Verify ${title}`}
                >
                  Verify ↗
                </a>
              ) : (
                <em>Link coming soon</em>
              )}
            </li>
          )
        )}
      </ul>
    </div>
  );
}

function ToolList({ items }: { items: Technology[] }) {
  return (
    <ul>
      {items.map((item) => {
        const icon = technologyIcons[item];
        return (
          <li key={item}>
            {icon && (
              <div data-tool={item}>
                <Image
                  src={`/technologies/${icon}`}
                  alt=""
                  width={56}
                  height={56}
                />
              </div>
            )}
            {labels[item] ?? item}
          </li>
        );
      })}
    </ul>
  );
}

export function Tools({ data }: SectionProps) {
  return (
    <div className={styles.tools}>
      {Object.entries(data.tools).map(([name, items]) => (
        <div key={name} className={styles.group}>
          <h3>{name}</h3>
          <ToolList items={items.slice(0, 4)} />
          {items.length > 4 && (
            <details>
              <summary className={styles.action}>
                <span>Show more</span>
                <span>Show less</span>
                <span className="sr-only">{name.toLowerCase()} tools</span>
                <PlusIcon aria-hidden="true" />
              </summary>
              <ToolList items={items.slice(4)} />
            </details>
          )}
        </div>
      ))}
    </div>
  );
}
