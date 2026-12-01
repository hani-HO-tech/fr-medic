import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));
const imageRemotePatterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
  { protocol: "https", hostname: "images.unsplash.com" },
];

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (supabaseUrl) {
  try {
    const url = new URL(supabaseUrl);
    if (url.protocol === "https:") {
      imageRemotePatterns.push({
        protocol: "https",
        hostname: url.hostname,
        pathname: "/storage/v1/object/sign/fr-medic-catalog/**",
      });
    } else if (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)) {
      imageRemotePatterns.push({
        protocol: "http",
        hostname: url.hostname,
        port: url.port,
        pathname: "/storage/v1/object/sign/fr-medic-catalog/**",
      });
    }
  } catch {
    // Invalid Supabase URLs are reported as unconfigured by the server client.
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: projectRoot,
  },
  images: { remotePatterns: imageRemotePatterns },
};

export default nextConfig;
