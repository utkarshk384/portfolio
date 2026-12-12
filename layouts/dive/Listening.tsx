"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";

import type { NowPlaying } from "@/app/api/now-playing/route";
import styles from "./listening.module.css";

export function Listening() {
  const [playback, setPlayback] = useState<NowPlaying>({ isPlaying: false });
  const track = playback.isPlaying ? playback : null;

  useEffect(() => {
    let request: AbortController | undefined;

    async function update() {
      request?.abort();
      if (document.hidden) return;
      request = new AbortController();
      const { signal } = request;
      try {
        const response = await fetch("/api/now-playing", { signal });
        const data: NowPlaying = response.ok
          ? await response.json()
          : { isPlaying: false };
        if (!signal.aborted) setPlayback(data);
      } catch {
        if (!signal.aborted) setPlayback({ isPlaying: false });
      }
    }

    update();
    const timer = window.setInterval(update, 30_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      request?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <div className={styles.listening}>
      <h2 className={styles.heading}>On my headphones</h2>
      <div className={styles.brand}>
        <svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32">
          <circle cx="16" cy="16" r="16" fill="#1ed760" />
          <g stroke="#03212d" strokeLinecap="round" fill="none">
            <path d="M6 11Q16 8 26 13" strokeWidth="3" />
            <path d="M7 16Q16 13.5 24 18" strokeWidth="2.5" />
            <path d="M8 21Q15 19 22 22.5" strokeWidth="2" />
          </g>
        </svg>
        Spotify
      </div>
      <div role="status">
        {track ? (
          <a
            className={styles.row}
            href={track.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {track.artwork ? (
              <Image
                className={styles.cover}
                src={track.artwork}
                alt=""
                width={160}
                height={160}
              />
            ) : (
              <Jellyfish />
            )}
            <span>
              <strong>{track.title}</strong>
              <span className={styles.artist}>{track.artist}</span>
            </span>
          </a>
        ) : (
          <div className={styles.row}>
            <Jellyfish />
            <span>Nothing playing right now</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Jellyfish() {
  const id = useId();
  return (
    <svg className={styles.cover} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <radialGradient id={id} cx=".7" cy="0" r="1.1">
          <stop stopColor="#42b5cf" />
          <stop offset=".5" stopColor="#125784" />
          <stop offset="1" stopColor="#081736" />
        </radialGradient>
        <linearGradient id={`${id}-bell`} x2="0" y2="1">
          <stop stopColor="#ffe5a1" />
          <stop offset=".5" stopColor="#fa8a87" />
          <stop offset="1" stopColor="#a55ad6" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill={`url(#${id})`} />
      <g fill="none" strokeLinecap="round">
        <path
          stroke="#65d9e1"
          strokeWidth="2"
          d="M0 21Q24 27 43 3M18 10Q31 9 40 0M89 8l18-6M8 55l6-3M98 79l3-3"
        />
        <path
          stroke="#db79ad"
          strokeWidth="4"
          d="M4 93l20 26M15 107l3-19M16 98l-9-11M93 120q16-16 12-41M103 103l15-15M105 95L94 85M82 119l4-18"
        />
        <g transform="rotate(25 76 36)" stroke="#ffd393">
          <path
            strokeWidth="1.6"
            d="M56 42C63 65 35 64 43 84S29 106 26 110M70 42C77 69 51 73 62 89S48 116 53 121M87 42C98 64 75 66 84 87T76 118M95 39Q109 60 94 72T99 99"
          />
          <path
            stroke="#ff9795"
            strokeWidth="5"
            d="M65 42C74 59 51 62 60 75S54 96 49 101M80 42C91 54 67 68 75 76S69 99 65 105"
          />
          <path
            fill={`url(#${id}-bell)`}
            strokeWidth="2"
            d="M49 42a27 27 0 0 1 54 0q-4 9-11 1-5 10-11 1-6 10-11 0-7 9-11-1-7 7-10-1Z"
          />
          <path d="M58 42Q58 22 75 16Q66 26 70 43M81 43Q86 27 76 16Q94 24 92 42" />
        </g>
      </g>
    </svg>
  );
}
