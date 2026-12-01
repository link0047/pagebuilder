import adapter from "@sveltejs/adapter-vercel";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    sveltekit({
      // Consult https://svelte.dev/docs/kit/integrations
      // for more information about preprocessors
      preprocess: vitePreprocess(),
      compilerOptions: { experimental: { async: true } },
      // adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
      // If your environment is not supported, or you settled on a specific environment, switch out the adapter.
      // See https://svelte.dev/docs/kit/adapters for more information about adapters.
      adapter: adapter(),
      experimental: { remoteFunctions: true },
      csp: {
        directives: {
          "frame-ancestors": ["self"],
          "worker-src": ["self", "blob:"],
          "img-src": ["self", "data:", "https:"]
        },
        reportOnly: {
          "default-src": ["self"],
          "script-src": ["self"],
          "style-src": ["self", "unsafe-inline"],
          "img-src": ["self", "data:", "https:"],
          "font-src": ["self"],
          "worker-src": ["self", "blob:"],
          "connect-src": ["self"],
          "frame-ancestors": ["self"],
          "base-uri": ["self"],
          "form-action": ["self"],
          "report-uri": ["/csp-report"]
        }
      }
    })
  ],
  server: { hmr: { protocol: "ws", host: "localhost" } },
  optimizeDeps: { exclude: ["@sveltejs/kit/vite"] }
});
