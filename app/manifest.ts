import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Escola de Anúbis",
    short_name: "Anúbis",
    description: "Uma escola digital onde Anúbis é o professor: oráculo, biblioteca, mapa astral, igreja e a tribo dos despertos.",
    lang: "pt-BR",
    start_url: "/templo",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b0707",
    theme_color: "#0b0707",
    icons: [
      { src: "/icones/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icones/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icones/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
