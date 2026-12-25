import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // Lets the tests stand in for next/headers inside the sign-in library.
  // Some tests read the whole catalogue, which takes a busy machine more than the usual five seconds.
  test: { testTimeout: 60_000, hookTimeout: 60_000, server: { deps: { inline: ["@neon/auth"] } } },
});
