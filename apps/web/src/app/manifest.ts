import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
	return {
		name: "Evolut Fit",
		short_name: "Evolut Fit",
		description:
			"Acompanhe sua alimentação, seus treinos e sua evolução.",
		start_url: "/",
		display: "standalone",
		background_color: "#101810",
		theme_color: "#101810",
		icons: [
			{
				src: "/favicon/web-app-manifest-192x192.png",
				sizes: "192x192",
				type: "image/png",
			},
			{
				src: "/favicon/web-app-manifest-512x512.png",
				sizes: "512x512",
				type: "image/png",
			},
		],
	};
}
