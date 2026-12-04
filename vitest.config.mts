import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig } from "vitest/config";

/** Variables de .env.local solo para los tests de integración (nunca se imprimen). */
const localEnv = existsSync(".env.local") ? (parseEnv(readFileSync(".env.local", "utf8")) as Record<string, string>) : {};

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // tsconfig usa jsx: "preserve" (Next): en tests hay que transformar el JSX de los emails
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    environment: "node",
    alias: { "server-only": new URL("./tests/unit/server-only-stub.ts", import.meta.url).pathname },
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      {
        extends: true,
        test: {
          // Contra la BD real (.env.local). Se saltan si no hay DATABASE_URL.
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          env: localEnv,
          testTimeout: 60_000,
          hookTimeout: 60_000,
          fileParallelism: false,
        },
      },
    ],
  },
});
