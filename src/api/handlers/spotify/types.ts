export type SpotifyTokenResponse = {
  access_token: string;
  expires_in: number;
};

export type SpotifyNowPlayingResponse = {
  is_playing: boolean;
  item: {
    type: string;
    is_local: boolean;
    id: string;
    name: string;
    artists: { name: string }[];
    album?: { images?: { url: string }[] };
  } | null;
};
