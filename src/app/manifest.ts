import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Yoshon Tracker",
    short_name: "Yoshon",
    description: "Check if a product is yoshon.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4efe6",
    theme_color: "#1c1612",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
