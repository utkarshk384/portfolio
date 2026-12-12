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
import { data } from "@/src/data";
import { About, Experience, Projects, Certifications, Tools } from "./Content";
import { Listening } from "./Listening";
import styles from "./dive.module.css";

const Wildlife = dynamic(
  () => import("../ocean/Wildlife").then((mod) => mod.Wildlife),
  { ssr: false }
);

function Contact() {
  return (
    <>
      <div className={styles.contact}>
        <div>
          <h2>Let’s talk</h2>
          <p>
            Have a project in mind or a question about my work? I’d love to hear
            from you.
          </p>
          <div className={styles.social}>
            <a href="mailto:utkarshk384@gmail.com">
              Email <ArrowUpRightIcon />
            </a>
            <a href="https://github.com/utkarshk384">
              GitHub <ArrowUpRightIcon />
            </a>
            <span aria-disabled="true" title="Profile link coming soon">
              LinkedIn <ArrowUpRightIcon />
            </span>
          </div>
        </div>
        <Listening />
      </div>
      <div className={styles.end}>
        <span>Made by Utkarsh Kumar</span>
        <a href="#home">
          Return to surface <ArrowUpIcon />
        </a>
      </div>
    </>
  );
}

const zones = [
  { id: "about", name: "About", start: 0, end: 100, art: "reef", Body: About },
  {
    id: "experience",
    name: "Experience",
    start: 100,
    end: 300,
    art: "canyon",
    Body: Experience,
  },
  {
    id: "projects",
    name: "Projects",
    start: 300,
    end: 500,
    art: "ruins",
    Body: Projects,
  },
  {
    id: "certifications",
    name: "Certifications",
    start: 500,
    end: 600,
    art: "arches",
    Body: Certifications,
  },
  {
    id: "tools",
    name: "Tools",
    start: 600,
    end: 900,
    art: "jelly",
    Body: Tools,
  },
  {
    id: "footer",
    name: "Contact",
    start: 900,
    end: 1000,
    art: "floor",
    Body: Contact,
  },
] as const;
type Section = Routes | "footer";
const links = [
  { id: "home", name: "Home" },
  ...zones.filter((z) => z.id !== "footer"),
];

function Navigation({
  paused,
  toggle,
}: {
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
        if (e.key === "Escape") {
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
        aria-label="Utkarsh Kumar home"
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
            {l.name}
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

function Surface() {
  return (
    <section id="home" className={styles.hero}>
      <div className={styles.sky} aria-hidden="true">
        <div className={styles.stars}>
          {Array.from({ length: 175 }, (_, i) => (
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
      <div className={styles.reflection} aria-hidden="true" />
      <div className={styles.intro}>
        <p>Hey there 👋</p>
        <h1>I’m Utkarsh Kumar</h1>
        <p>DevOps &amp; Full-stack Engineer</p>
        <a href="#about">
          Dive in <ArrowDownIcon />
        </a>
      </div>
    </section>
  );
}

function useDescent(paused: boolean) {
  const [section, setSection] = useState<Section>("home");
  const { setRoute } = useNavigationStore();
  useEffect(() => {
    const panels = zones.map((zone) => ({
      ...zone,
      element: document.getElementById(zone.id)!,
    }));
    const surface = document.getElementById("home");
    const reading = document.getElementById("depth-reading");
    let frame = 0;
    let active: Section | undefined;
    function update() {
      frame = 0;
      let current: Section = "home";
      const height = window.innerHeight;
      if (surface && window.scrollY <= height)
        surface.style.setProperty(
          "--sink",
          paused ? "0" : String(Math.min(1, window.scrollY / height))
        );
      for (const { element, id, start, end } of panels) {
        const rect = element.getBoundingClientRect();
        if (rect.top <= height * 0.35) current = id;
        if (rect.top > height || rect.bottom < 0) continue;
        element.style.setProperty(
          "--drift",
          paused
            ? "0px"
            : Math.round(Math.max(-32, Math.min(32, -rect.top * 0.05))) + "px"
        );
        if (current === id && reading) {
          const travel =
            id === "footer" ? rect.height - height * 0.65 : rect.height;
          const progress = Math.min(
            1,
            Math.max(0, (height * 0.35 - rect.top) / travel)
          );
          const bottom =
            window.scrollY + height >=
            document.documentElement.scrollHeight - 1;
          reading.textContent =
            (bottom ? 1000 : Math.round(start + (end - start) * progress)) +
            " m";
        }
      }
      if (current !== active) {
        active = current;
        setSection(current);
        setRoute(current === "footer" ? "tools" : current);
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    panels.forEach((p) => observer.observe(p.element));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [paused, setRoute]);
  useEffect(() => {
    document.title =
      section === "home"
        ? "Utkarsh Kumar | DevOps & Full-stack Engineer"
        : (section === "footer"
            ? "Contact"
            : data.navigationText[section].join(" ")) + " | Utkarsh Kumar";
  }, [section]);
  return section;
}

export function Dive() {
  const [paused, setPaused] = useState(true);
  const [submerged, setSubmerged] = useState(false);
  const section = useDescent(paused);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPaused(preference.matches);
    sync();
    preference.addEventListener("change", sync);
    return () => preference.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (section !== "home") setSubmerged(true);
  }, [section]);
  return (
    <div className={styles.page} data-paused={paused}>
      <Navigation paused={paused} toggle={() => setPaused(!paused)} />
      <main>
        <Surface />
        {zones.map(({ id, name, art, start, end, Body }) => (
          <section
            key={id}
            id={id}
            aria-label={name}
            className={styles.zone}
            data-art={art}
          >
            <div
              className={styles.paint}
              style={{ backgroundImage: "url(/dive/" + art + ".webp)" }}
            />
            <div className={styles.layer}>
              <div className={styles.ruler} aria-hidden="true">
                <span>{start} m</span>
                {(id === "about" || id === "tools" || id === "footer") &&
                  [1, 2, 3].map((i) => (
                    <span key={i} style={{ top: i * 25 + "%" }}>
                      {start + ((end - start) * i) / 4} m
                    </span>
                  ))}
                <span>{end.toLocaleString("en-US")} m</span>
              </div>
              {id !== "footer" && (
                <h2 className={styles.heading}>
                  {id === "about" ? "About me" : name}
                </h2>
              )}
              <Body />
            </div>
          </section>
        ))}
      </main>
      {submerged && <Wildlife section={section} paused={paused} />}
    </div>
  );
}
