import { afterEach, describe, expect, it, vi } from "vitest";
import { EcoleDirecteHttpClient } from "../src/infrastructure/ecoledirecte-client.js";
import { SecurityChallengeError } from "../src/domain/types.js";

describe("login EcoleDirecte", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reconnaît la question de sécurité (code 250) même sans liste de comptes", async () => {
    const gtkResponse = new Response(null, { headers: [["Set-Cookie", "GTK=abc"]] });
    const loginResponse = new Response(JSON.stringify({ code: 250, token: "t", message: "", data: {} }));
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(gtkResponse).mockResolvedValueOnce(loginResponse));

    const client = new EcoleDirecteHttpClient({ username: "u", password: "p" });

    await expect(client.listStudents()).rejects.toBeInstanceOf(SecurityChallengeError);
  });
});
