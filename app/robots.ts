import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/login",
        "/dashboard",
        "/calendar",
        "/tasks",
        "/habits",
        "/goals",
        "/finance",
        "/career",
        "/learning",
        "/health",
        "/journal",
        "/weekly-review",
        "/settings",
      ],
    },
  };
}
