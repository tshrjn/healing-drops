import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Lets the tests stand in for next/headers inside the sign-in library.
  test: { server: { deps: { inline: ["@neon/auth"] } } },
});
