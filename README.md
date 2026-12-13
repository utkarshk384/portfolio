# Ocean portfolio

Use the Node version in `.nvmrc` and Yarn Classic.

```sh
nvm use
yarn install --frozen-lockfile
yarn dev
```

Open [localhost:3000](http://localhost:3000). Edit `src/portfolio.json` to update the page and [portfolio API](http://localhost:3000/api/portfolio). Add tool icons under `public/technologies` and register their filenames in `src/technologies.ts`.

Spotify is optional. Set the server-only variables listed in `.env.example` in your local environment. The player displays its idle state without them.

See [AGENTS.md](AGENTS.md) for layout conventions and verification steps.
