import { describe, expect, it } from "vitest";
import { createEnvCredentialBackend, envCredentialStoreEnabled, NativeCredentialStoreError } from "../../src/auth/credential-store.js";

const KEY = "a".repeat(64);

describe("environment credential store", () => {
  it("is enabled only by D2L_CREDENTIAL_STORE=env", () => {
    expect(envCredentialStoreEnabled({ D2L_CREDENTIAL_STORE: "env" })).toBe(true);
    expect(envCredentialStoreEnabled({})).toBe(false);
    expect(envCredentialStoreEnabled({ D2L_CREDENTIAL_STORE: "native" })).toBe(false);
  });

  it("reads the password and session key from the environment", async () => {
    const backend = createEnvCredentialBackend({ D2L_PASSWORD: "pw", D2L_SESSION_KEY: KEY });
    expect(await backend.getPassword("svc", "password:abc")).toBe("pw");
    expect(await backend.getPassword("svc", "session-key:abc")).toBe(KEY);
    expect(await backend.getPassword("svc", "other")).toBeNull();
  });

  it("keeps writes in memory and verifies them", async () => {
    const backend = createEnvCredentialBackend({ D2L_PASSWORD: "pw", D2L_SESSION_KEY: KEY });
    await backend.setPassword("svc", "password:abc", "pw");
    expect(await backend.getPassword("svc", "password:abc")).toBe("pw");
    await backend.deletePassword("svc", "password:abc");
    expect(await backend.getPassword("svc", "password:abc")).toBe("pw");
  });

  it("refuses to invent a session key that would not survive a restart", async () => {
    const backend = createEnvCredentialBackend({ D2L_PASSWORD: "pw" });
    await expect(backend.setPassword("svc", "session-key:abc", KEY)).rejects.toBeInstanceOf(NativeCredentialStoreError);
  });
});
