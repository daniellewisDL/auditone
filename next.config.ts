import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Native/binary packages must not be bundled by the server compiler.
  serverExternalPackages: [
    "@duckdb/node-api",
    "@duckdb/node-bindings",
    "puppeteer",
  ],
};

export default nextConfig;
