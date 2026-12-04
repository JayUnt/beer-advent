import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// `base` must match the GitHub repo name so assets resolve on GitHub Pages
// (https://<user>.github.io/beer-advent/).
export default defineConfig({
  base: '/beer-advent/',
  plugins: [react()],
  test: {
    environment: 'node',
  },
});
