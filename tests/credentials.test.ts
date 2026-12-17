import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { credentialFiles, loadCredentials } from "../src/credentials.js";

describe("loadCredentials", () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "ed-creds-"));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  const write = (name: string, user: string, pass: string) =>
    writeFileSync(join(dir, name), `ECOLEDIRECTE_USERNAME=${user}\nECOLEDIRECTE_PASSWORD=${pass}\n`);

  it("lit le fichier du compte nommé", () => {
    write("ecole2.env.local", "u2", "p2");
    write(".env.local", "u1", "p1");

    expect(loadCredentials(dir, { ECOLEDIRECTE_ACCOUNT: "ecole2" })).toEqual({ username: "u2", password: "p2" });
  });

  it("ne retombe pas sur un autre compte quand le fichier du compte nommé manque", () => {
    write(".env.local", "u1", "p1");

    expect(loadCredentials(dir, { ECOLEDIRECTE_ACCOUNT: "absent" })).toBeUndefined();
  });

  it("sans compte nommé, préfère .env.local à .env", () => {
    write(".env", "ancien", "ancien");
    write(".env.local", "u1", "p1");

    expect(loadCredentials(dir, {})).toEqual({ username: "u1", password: "p1" });
  });

  it("garde .env comme repli pour les installations existantes", () => {
    write(".env", "u0", "p0");

    expect(loadCredentials(dir, {})).toEqual({ username: "u0", password: "p0" });
  });

  it("les variables d'environnement explicites priment sur les fichiers", () => {
    write(".env.local", "u1", "p1");

    expect(loadCredentials(dir, { ECOLEDIRECTE_USERNAME: "env", ECOLEDIRECTE_PASSWORD: "envp" })).toEqual({
      username: "env",
      password: "envp",
    });
  });

  it("refuse un nom de compte qui sortirait du dossier de config", () => {
    expect(() => credentialFiles(dir, "../secret")).toThrow(/invalide/);
  });
});
