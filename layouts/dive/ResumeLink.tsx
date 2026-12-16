"use client";

import { useEffect, useState } from "react";
import { ArrowUpRightIcon } from "@heroicons/react/24/solid";

import styles from "./dive.module.css";

// The resume is only offered to visitors in Europe. The server decides, so
// the URL is never sent to anyone else.
export function ResumeLink() {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/resume", { signal: controller.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { url?: string | null } | null) => setUrl(body?.url ?? null))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!url) return null;
  return (
    <div className={styles.social}>
      <a href={url} target="_blank" rel="noopener noreferrer">
        Resume <ArrowUpRightIcon />
      </a>
    </div>
  );
}
