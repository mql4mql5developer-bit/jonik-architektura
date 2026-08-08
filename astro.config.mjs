// @ts-check
import { defineConfig } from 'astro/config';
import tailwind from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// On GitHub Actions the repository is exposed as "owner/repo". A project page is
// served from https://owner.github.io/repo/, a user page from https://owner.github.io/.
// Deriving both here means nothing has to be hand-edited when the repo is renamed.
const repository = process.env.GITHUB_REPOSITORY ?? '';
const [owner, repo] = repository.split('/');
const isUserPage = repo ? repo.toLowerCase() === `${owner.toLowerCase()}.github.io` : false;

// Set CUSTOM_DOMAIN (repo variable or .env) once the domain is pointed at Pages.
const customDomain = process.env.CUSTOM_DOMAIN;

const site = customDomain
  ? `https://${customDomain.replace(/^https?:\/\//, '').replace(/\/$/, '')}`
  : owner
    ? `https://${owner.toLowerCase()}.github.io`
    : 'http://localhost:4321';

const base = customDomain || !repo || isUserPage ? '/' : `/${repo}`;

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/admin'),
    }),
  ],
  image: {
    responsiveStyles: true,
    layout: 'constrained',
  },
  vite: {
    plugins: [tailwind()],
  },
});
