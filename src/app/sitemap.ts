import type { MetadataRoute } from "next";
import { site } from "@/config/site";

const paths = ["/", "/compare", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: new URL(path, site.url).href }));
}
