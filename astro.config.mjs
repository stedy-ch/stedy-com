import { defineConfig } from 'astro/config';

// Statischer Build für Hostpoint. Märkte und Sprachen kommen aus src/data/markets.json.
export default defineConfig({
  site: 'https://www.stedy.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
