import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => ({
  loadConfig: vi.fn(), authenticate: vi.fn(), spawn: vi.fn(), updateCheck: vi.fn(),
}));
vi.mock("dotenv", () => ({ default: { config: vi.fn() } }));
vi.mock("node:child_process", () => ({ spawn: fake.spawn }));
vi.mock("../../src/utils/config.js", () => ({ loadConfig: fake.loadConfig }));
vi.mock("../../src/auth/index.js", () => ({
  BrowserAuth: class { authenticate(options: unknown) { return fake.authenticate(options); } },
  TokenManager: class { async setToken() {} },
}));
vi.mock("../../src/auth/legacy-profile.js", () => ({ retireLegacyProfile: vi.fn() }));
vi.mock("../../src/utils/install-sites.js", () => ({ detectSkew: vi.fn(async () => null) }));
vi.mock("../../src/utils/update-checker.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/utils/update-checker.js")>();
  return { ...actual, initUpdateChecker: fake.updateCheck, peekUpdateNotice: () => null };
});

describe("auth CLI keeps the supported school handler", () => {
  const originalArgv = process.argv;
  const originalExitCode = process.exitCode;
  let registry: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.argv = ["node", "auth-cli.js"];
    process.exitCode = undefined;
    vi.stubEnv("D2L_NO_UPDATE_CHECK", undefined);
    vi.stubEnv("D2L_REEXECED", undefined);
    registry = vi.fn(async () => new Response(JSON.stringify({ version: "99.0.0" }), {
      headers: { "content-type": "application/json" },
    }));
    vi.stubGlobal("fetch", registry);
    vi.spyOn(console, "error").mockImplementation(() => {});
    fake.updateCheck.mockResolvedValue(undefined);
    fake.authenticate.mockResolvedValue(undefined);
  });

  afterEach(() => {
    process.argv = originalArgv;
    process.exitCode = originalExitCode;
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    { baseUrl: "https://brightspace.tudelft.nl" },
    { baseUrl: "https://custom.school.example", authProvider: "tudelft" },
  ])("uses the installed TU Delft flow for explicit auth: %j", async (school) => {
    fake.loadConfig.mockResolvedValue({ ...school, headless: true, sessionDir: "/fixture", tokenTtl: 3600 });
    await import("../../src/auth-cli.js");
    expect(fake.authenticate).toHaveBeenCalledWith(expect.objectContaining({ automatic: false }));
    expect(fake.spawn).not.toHaveBeenCalled();
    expect(registry).not.toHaveBeenCalled();
    expect(fake.updateCheck).toHaveBeenCalledWith(expect.objectContaining({ enabled: false }));
    expect(process.exitCode).toBeUndefined();
  });

  it("keeps AuthRunner on the installed build even for an upstream-supported school", async () => {
    process.argv.push("--automatic");
    fake.loadConfig.mockResolvedValue({ baseUrl: "https://purdue.brightspace.com", headless: true, sessionDir: "/fixture", tokenTtl: 3600 });
    await import("../../src/auth-cli.js");
    expect(fake.authenticate).toHaveBeenCalledWith(expect.objectContaining({ automatic: true }));
    expect(fake.spawn).not.toHaveBeenCalled();
    expect(registry).not.toHaveBeenCalled();
  });
});
