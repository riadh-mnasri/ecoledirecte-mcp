import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "dotenv";

export interface Credentials {
  username: string;
  password: string;
}

const ACCOUNT_PATTERN = /^[\w.-]+$/;

/**
 * Fichiers lus, du plus prioritaire au moins prioritaire.
 * Avec un compte nommé (ECOLEDIRECTE_ACCOUNT), seul `<compte>.env.local` est lu :
 * on ne retombe jamais sur les identifiants d'un autre établissement.
 */
export function credentialFiles(configDir: string, account?: string): string[] {
  if (account) {
    if (!ACCOUNT_PATTERN.test(account)) {
      throw new Error(`ECOLEDIRECTE_ACCOUNT invalide : "${account}" (lettres, chiffres, point, tiret, souligné).`);
    }
    return [join(configDir, `${account}.env.local`)];
  }
  return [join(configDir, ".env.local"), join(configDir, ".env")];
}

/**
 * Les variables d'environnement explicites priment, puis les fichiers dans l'ordre de credentialFiles.
 * Retourne undefined si l'identifiant ou le mot de passe manque.
 */
export function loadCredentials(
  configDir: string,
  env: NodeJS.ProcessEnv = process.env,
): Credentials | undefined {
  const fromFiles: Record<string, string> = {};
  for (const file of credentialFiles(configDir, env.ECOLEDIRECTE_ACCOUNT).reverse()) {
    if (existsSync(file)) Object.assign(fromFiles, parse(readFileSync(file)));
  }
  const username = env.ECOLEDIRECTE_USERNAME || fromFiles.ECOLEDIRECTE_USERNAME;
  const password = env.ECOLEDIRECTE_PASSWORD || fromFiles.ECOLEDIRECTE_PASSWORD;
  return username && password ? { username, password } : undefined;
}
