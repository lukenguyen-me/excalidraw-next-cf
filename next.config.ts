import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
};

export default async function config() {
  await initOpenNextCloudflareForDev();

  return nextConfig;
}
