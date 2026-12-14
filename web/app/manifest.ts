import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Halo",
    short_name: "Halo",
    description: "Local shops, delivered.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3eee6",
    theme_color: "#1b1814",
  };
}
