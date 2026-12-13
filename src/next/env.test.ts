import { describe, it, expect } from "vitest";
import { readPublicEnv } from "./env";

describe("readPublicEnv", () => {
  it("returns both values under friendly names", () => {
    expect(
      readPublicEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://x.supabase.co",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_1",
      }),
    ).toEqual({ supabaseUrl: "https://x.supabase.co", supabasePublishableKey: "sb_publishable_1" });
  });

  it("names the missing URL variable", () => {
    expect(() => readPublicEnv({ NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k" })).toThrow(
      "Missing required environment variable: NEXT_PUBLIC_SUPABASE_URL",
    );
  });

  it("names the missing key variable", () => {
    expect(() => readPublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "u" })).toThrow(
      "Missing required environment variable: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    );
  });

  it("treats an empty string as missing", () => {
    expect(() =>
      readPublicEnv({ NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k" }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });
});
