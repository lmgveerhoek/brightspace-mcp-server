import { describe, it, expect } from "vitest";
import { createSSOFlow } from "../../src/auth/sso-flow.js";
import { PurdueSSOFlow } from "../../src/auth/purdue-sso.js";
import { TudelftSSOFlow } from "../../src/auth/tudelft-sso.js";

describe("createSSOFlow", () => {
  it("selects TU Delft by Brightspace host", () => {
    const flow = createSSOFlow({
      baseUrl: "https://brightspace.tudelft.nl",
      username: "jdoe",
      password: "secret",
      headless: true,
    } as any);
    expect(flow).toBeInstanceOf(TudelftSSOFlow);
    expect(flow.hasCredentials()).toBe(true);
    // TU Delft Brightspace does not require MFA for student login.
    expect(flow.requiresBrowserInteraction()).toBe(false);
  });

  it("returns the Purdue flow for Purdue", () => {
    const flow = createSSOFlow({ baseUrl: "https://purdue.brightspace.com" } as any);
    expect(flow).toBeInstanceOf(PurdueSSOFlow);
  });

  it("reports no credentials when username/password are omitted", () => {
    const flow = createSSOFlow({ baseUrl: "https://brightspace.tudelft.nl" } as any);
    expect(flow.hasCredentials()).toBe(false);
    expect(flow).toBeInstanceOf(TudelftSSOFlow);
  });
});
