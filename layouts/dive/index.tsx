"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowUpRightIcon,
  Bars3Icon,
  XMarkIcon,
  PauseIcon,
  PlayIcon,
} from "@heroicons/react/24/solid";
import { useNavigationStore, useThemeStore } from "@/src/stores";
import type { Routes } from "@/src/stores/navigation";
import type { Portfolio } from "@/src/data";
import { About, Experience, Projects, Certifications, Tools } from "./Content";
import { Listening } from "./Listening";
import { ResumeLink } from "./ResumeLink";
import { Horizon } from "./Horizon";
import styles from "./dive.module.css";

const Wildlife = dynamic(
  () => import("../ocean/Wildlife").then((mod) => mod.Wildlife),
  { ssr: false }
);

function Contact({ data }: { data: Portfolio }) {
  return (
    <>
      <div className={styles.contact}>
        <div>
          <h2>{data.contact.title}</h2>
          <p>{data.contact.message}</p>
          <div className={styles.social}>
            {data.contact.links.map(({ label, url }) =>
              url ? (
                <a key={label} href={url}>
                  {label} <ArrowUpRightIcon />
                </a>
              ) : (
                <span
                  key={label}
                  aria-disabled="true"
                  title="Profile link coming soon"
                >
                  {label} (coming soon)
                </span>
              )
            )}
          </div>
          <ResumeLink />
        </div>
        <Listening />
      </div>
      <div className={styles.end}>
        <span>Made by {data.profile.name}</span>
        <a href="#home">
          Return to surface <ArrowUpIcon />
        </a>
      </div>
    </>
  );
}

const zones = [
  { id: "about", start: 0, end: 100, art: "shelf", Body: About },
  {
    id: "experience",
    start: 100,
    end: 300,
    art: "ravine",
    Body: Experience,
  },
  {
    id: "projects",
    start: 300,
    end: 500,
    art: "wreck",
    Body: Projects,
  },
  {
    id: "certifications",
    start: 500,
    end: 600,
    art: "temple",
    Body: Certifications,
  },
  {
    id: "tools",
    start: 600,
    end: 900,
    art: "cavern",
    Body: Tools,
  },
  {
    id: "footer",
    start: 900,
    end: 1000,
    art: "trench",
    Body: Contact,
  },
] as const;
const links = [{ id: "home" as const }, ...zones];

function Navigation({
  data,
  paused,
  toggle,
}: {
  data: Portfolio;
  paused: boolean;
  toggle: () => void;
}) {
  const { route } = useNavigationStore();
  const { toggleTheme, isDark } = useThemeStore();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const label = isDark ? "Switch to day" : "Switch to night";
  return (
    <header
      className={styles.header}
      data-home={route === "home"}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          setOpen(false);
          menu.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        className={styles.bulb}
        onClick={toggleTheme}
        title={label}
        aria-label={label}
      >
        <svg viewBox="0 0 40 74" fill="none" aria-hidden>
          <path stroke="currentColor" strokeWidth="2" d="M20 0v27" />
          <path
            fill="currentColor"
            d="M13 34q0-8 7-8t7 8zm0 3h14c0 6 9 9 9 19a16 16 0 1 1-32 0c0-10 9-13 9-19Z"
          />
          <path
            stroke="#e19727"
            strokeWidth="2"
            d="M18 37q0 14-5 19a7 7 0 1 0 14 0q-5-5-5-19M18 54l2 5 2-5"
          />
        </svg>
      </button>
      <a
        className={styles.logo}
        href="#home"
        onClick={() => setOpen(false)}
        aria-label={data.navigationText[route].join(" ") + " – Home"}
      >
        {data.navigationText[route][0]}
        <span>{data.navigationText[route][1]}</span>
      </a>
      <output
        className={styles.reading}
        aria-hidden="true"
        id="depth-reading"
      />
      <button
        className={styles.menu}
        aria-label="Menu"
        aria-controls="sections"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        ref={menu}
      >
        {open ? <XMarkIcon /> : <Bars3Icon />}
      </button>
      <nav id="sections" data-open={open} aria-label="Sections">
        {links.map((l) => (
          <a
            key={l.id}
            href={"#" + l.id}
            aria-current={l.id === route ? "location" : undefined}
            onClick={() => setOpen(false)}
          >
            {data.sections[l.id]}
          </a>
        ))}
      </nav>
      <button
        className={styles.motion}
        onClick={toggle}
        aria-label={paused ? "Play motion" : "Pause motion"}
        title={paused ? "Play motion" : "Pause motion"}
      >
        {paused ? <PlayIcon /> : <PauseIcon />}
      </button>
    </header>
  );
}

function Surface({ data }: { data: Portfolio }) {
  return (
    <section id="home" className={styles.hero}>
      <div className={styles.sky} aria-hidden="true">
        <div className={styles.stars}>
          {Array.from({ length: 85 }, (_, i) => (
            <i
              key={i}
              style={{
                left: ((i * 61.813) % 100) + "%",
                top: ((i * i * 7.13) % 98) + "%",
                animationDelay: (-i % 11) + "s",
                width: 1 + (i % 3),
              }}
            />
          ))}
        </div>
        <div className={styles.flock}>
          {Array.from({ length: 9 }, (_, i) => (
            <svg
              viewBox="0 0 44 16"
              key={i}
              style={{
                top: 18 + (i % 4) * 5 + "%",
                animationDelay: -i * 3.4 + "s",
                animationDirection: i % 2 ? "reverse" : "normal",
              }}
            >
              <path d="M0 2Q12 -2 22 9Q33 -2 44 2Q32 3 22 15Q11 3 0 2" />
            </svg>
          ))}
        </div>
      </div>
      <Horizon />
      <div className={styles.intro}>
        <p>{data.profile.greeting}</p>
        <h1>I’m {data.profile.name}</h1>
        <p>{data.profile.role}</p>
        <a href="#about">
          Dive in <ArrowDownIcon />
        </a>
      </div>
    </section>
  );
}

function useDescent(data: Portfolio) {
  const { route: section, setRoute } = useNavigationStore();
  useEffect(() => {
    const panels = zones.map((zone) => ({
      ...zone,
      element: document.getElementById(zone.id)!,
    }));
    const reading = document.getElementById("depth-reading");
    const marks = Array.from(
      document.querySelectorAll<HTMLElement>("[data-depth]")
    );
    // Each sticky gallery has its own scroll distance and depth stops.
    const galleries = panels
      .filter(({ id }) => id === "experience" || id === "projects")
      .map(({ element, id }) => ({
        id,
        element,
        runway: element.querySelector<HTMLElement>("[data-runway]")!,
        stops: Array.from(
          element.querySelectorAll<HTMLElement>("[data-slide-stop]")
        ),
      }));
    let frame = 0;
    let active: Routes | undefined;
    function update() {
      frame = 0;
      let current: Routes = "home";
      const height = window.innerHeight;
      for (const { element, id } of panels) {
        const rect = element.getBoundingClientRect();
        if (rect.top <= height * 0.35) current = id;
      }
      if (current !== "home" && reading) {
        // Interpolate against the actual anchor positions, including expanded rows.
        const remaining =
          document.documentElement.scrollHeight - window.scrollY - height;
        const scan =
          height * (0.35 + 0.6 * Math.max(0, 1 - remaining / (height * 0.35)));
        const positions = new Map<HTMLElement, number>();
        for (const { element, runway, stops } of galleries) {
          const travel = runway.offsetHeight;
          if (!travel) continue;
          const origin = element.getBoundingClientRect().top + height * 0.35;
          stops.forEach((stop, index) =>
            positions.set(stop, origin + (travel * index) / (stops.length - 1))
          );
        }
        let value = 0,
          previousY = -Infinity;
        for (const mark of marks) {
          const bounds = mark.getBoundingClientRect();
          const y = positions.get(mark) ?? bounds.top + bounds.height / 2;
          const next = Number(mark.dataset.depth);
          if (y > scan) {
            if (Number.isFinite(previousY))
              value += ((next - value) * (scan - previousY)) / (y - previousY);
            break;
          }
          previousY = y;
          value = next;
        }
        // A compact or paused stage has no scroll distance between slides.
        // Its selected button is the depth anchor, even when it is offscreen.
        const gallery = galleries.find(({ id }) => id === current);
        if (gallery && !gallery.runway.offsetHeight) {
          const selected = gallery.stops.find(
            (stop) => stop.dataset.active === "true"
          );
          if (selected) value = Number(selected.dataset.depth);
        }
        const bottom =
          window.scrollY + height >= document.documentElement.scrollHeight - 1;
        reading.textContent = (bottom ? 1000 : Math.round(value)) + " m";
      }
      if (current !== active) {
        active = current;
        setRoute(current);
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    panels.forEach((p) => observer.observe(p.element));

    const selection = new MutationObserver(schedule);
    galleries
      .flatMap(({ stops }) => stops)
      .forEach((stop) =>
        selection.observe(stop, { attributeFilter: ["data-active"] })
      );
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      selection.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [setRoute, data]);
  useEffect(() => {
    document.title =
      section === "home"
        ? data.profile.name + " | " + data.profile.role
        : data.navigationText[section].join(" ") + " | " + data.profile.name;
  }, [section, data]);
}

export function Dive({ data }: { data: Portfolio }) {
  const [paused, setPaused] = useState(true);

  useDescent(data);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPaused(preference.matches);
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);

  return (
    <div className={styles.page} data-paused={paused}>
      <Navigation
        data={data}
        paused={paused}
        toggle={() => setPaused(!paused)}
      />
      <main>
        <Surface data={data} />
        <div className={styles.ocean}>
          {zones.map(({ id, art, start, end, Body }) => (
            <section
              key={id}
              id={id}
              aria-label={data.sections[id]}
              className={styles.zone}
              data-art={art}
            >
              <div aria-hidden="true" className={styles.scenery}>
                <div
                  className={styles.seascape}
                  style={{ backgroundImage: `url(/dive/${art}.webp)` }}
                />
              </div>
              <div className={styles.layer}>
                <div className={styles.ruler} aria-hidden="true">
                  <span data-depth={start}>{start} m</span>
                  {(id === "about" || id === "tools" || id === "footer") &&
                    [1, 2, 3].map((i) => (
                      <span
                        key={i}
                        data-depth={start + ((end - start) * i) / 4}
                        style={{ top: i * 25 + "%" }}
                      >
                        {start + ((end - start) * i) / 4} m
                      </span>
                    ))}
                  {id === "footer" && (
                    <span data-depth={1000} style={{ top: "100%" }}>
                      1,000 m
                    </span>
                  )}
                </div>
                {id !== "footer" && (
                  <h2 className={styles.heading}>
                    {id === "about" ? data.about.title : data.sections[id]}
                  </h2>
                )}
                <Body data={data} paused={paused} />
              </div>
              {(id === "projects" || id === "experience") && (
                <div
                  aria-hidden="true"
                  data-runway=""
                  style={{
                    height: Math.max(0, data[id].length - 1) * 115 + "vh",
                  }}
                />
              )}
            </section>
          ))}
        </div>
      </main>
      <Wildlife paused={paused} />
    </div>
  );
}
