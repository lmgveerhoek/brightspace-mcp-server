import type { AppConfig } from "../types/index.js";

/** The public npm package does not include this fork's TU Delft SSO flow. */
export function registryUpdatesEnabled(config: Pick<AppConfig, "baseUrl" | "authProvider">): boolean {
  return config.authProvider !== "tudelft" &&
    new URL(config.baseUrl).hostname.toLowerCase() !== "brightspace.tudelft.nl";
}
