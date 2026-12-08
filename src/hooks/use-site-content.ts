import { useLoaderData } from "@tanstack/react-router";

// Public content loaded once by the root route (services, team, contact, opening hours).
export function useSiteContent() {
  return useLoaderData({ from: "__root__" });
}
