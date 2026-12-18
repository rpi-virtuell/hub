import adapter from '@sveltejs/adapter-static';

/** @type {import('@sveltejs/kit').Config} */
const config = {
  // Routing im Browser: jede unbekannte Adresse bekommt index.html.
  kit: { adapter: adapter({ fallback: 'index.html' }) }
};

export default config;
