import { NextResponse } from "next/server";

import type {
  SpotifyNowPlayingResponse,
  SpotifyTokenResponse,
} from "@api/handlers/spotify/types";

export const dynamic = "force-dynamic";

export type NowPlaying =
  | { isPlaying: false }
  | {
      isPlaying: true;
      title: string;
      artist: string;
      artwork: string | null;
      url: string;
    };

const idle: NowPlaying = { isPlaying: false };
const cacheSeconds = 20;
let token: { value: string; expiresAt: number } | undefined;
let playback: { result: Promise<NowPlaying>; expiresAt: number } | undefined;

async function getToken() {
  if (token && token.expiresAt > Date.now()) return token.value;

  const env = process.env;
  const id = env.SPOTIFY_CLIENT_ID || env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
  const secret =
    env.SPOTIFY_CLIENT_SECRET || env.NEXT_PUBLIC_SPOTIFY_CLIENT_SECRET;
  const refresh =
    env.SPOTIFY_REFRESH_TOKEN || env.NEXT_PUBLIC_SPOTIFY_REFRESH_TOKEN;
  if (!id || !secret || !refresh) return;

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(4000),
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString(
        "base64"
      )}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refresh,
    }),
  });
  if (!response.ok) return;

  const data: SpotifyTokenResponse = await response.json();
  if (typeof data.access_token !== "string" || !data.access_token) return;
  token = {
    value: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  };
  return token.value;
}

async function readPlayback(): Promise<NowPlaying> {
  const accessToken = await getToken();
  if (!accessToken) return idle;

  const response = await fetch(
    "https://api.spotify.com/v1/me/player/currently-playing",
    {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4000),
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (response.status === 401) token = undefined;
  if (response.status !== 200) return idle;

  const { is_playing, item }: SpotifyNowPlayingResponse = await response.json();
  if (
    is_playing !== true ||
    item?.type !== "track" ||
    item.is_local ||
    typeof item.id !== "string" ||
    !/^[a-zA-Z0-9]{22}$/.test(item.id) ||
    typeof item.name !== "string" ||
    !item.name.trim() ||
    !Array.isArray(item.artists)
  )
    return idle;

  const artist = item.artists
    .map((artist) => typeof artist?.name === "string" && artist.name.trim())
    .filter(Boolean)
    .join(", ");
  if (!artist) return idle;

  const images = item.album?.images;
  const cover = images?.[1]?.url || images?.[0]?.url;
  return {
    isPlaying: true,
    title: item.name.trim(),
    artist,
    artwork:
      typeof cover === "string" &&
      /^https:\/\/i\.scdn\.co\/image\/[a-zA-Z0-9]+$/.test(cover)
        ? cover
        : null,
    url: `https://open.spotify.com/track/${item.id}`,
  };
}

export async function GET() {
  // Share one in-flight request per server instance, including during outages.
  if (!playback || playback.expiresAt <= Date.now()) {
    playback = {
      result: readPlayback().catch(() => idle),
      expiresAt: Date.now() + cacheSeconds * 1000,
    };
  }

  return NextResponse.json(await playback.result, {
    headers: { "Cache-Control": `public, max-age=0, s-maxage=${cacheSeconds}` },
  });
}
