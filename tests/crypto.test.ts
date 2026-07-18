import { beforeAll, describe, expect, it } from "vitest";

beforeAll(() => {
  process.env.APP_ENCRYPTION_KEY = "a".repeat(64);
});

describe("secret encryption (AI keys at rest)", () => {
  it("round-trips and never stores plaintext", async () => {
    const { encryptSecret, decryptSecret } = await import("@/server/crypto");
    const secret = "sk-ant-test-1234567890";
    const encrypted = encryptSecret(secret);
    expect(encrypted).not.toContain(secret);
    expect(decryptSecret(encrypted)).toBe(secret);
  });

  it("produces distinct ciphertexts per call (fresh IV)", async () => {
    const { encryptSecret } = await import("@/server/crypto");
    expect(encryptSecret("same")).not.toBe(encryptSecret("same"));
  });

  it("rejects tampered payloads", async () => {
    const { encryptSecret, decryptSecret } = await import("@/server/crypto");
    const encrypted = encryptSecret("secret");
    const [iv, tag, data] = encrypted.split(".");
    const tampered = `${iv}.${tag}.${data.slice(0, -4)}AAAA`;
    expect(() => decryptSecret(tampered)).toThrow();
  });
});
