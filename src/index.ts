#!/usr/bin/env node
import { join } from "node:path";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { EcoleDirecteHttpClient } from "./infrastructure/ecoledirecte-client.js";
import { FileCache } from "./infrastructure/file-cache.js";
import { createServer } from "./mcp/server.js";
import { CONFIG_DIR } from "./config-dir.js";
import { credentialFiles, loadCredentials } from "./credentials.js";

const account = process.env.ECOLEDIRECTE_ACCOUNT;
const credentials = loadCredentials(CONFIG_DIR);

if (!credentials) {
  const files = credentialFiles(CONFIG_DIR, account).join(" ou ");
  console.error(
    `Identifiants EcoleDirecte introuvables (cherchés dans ${files}). ` +
      `Lance "npx ecoledirecte-mcp-init${account ? ` ${account}` : ""}" pour les configurer.`,
  );
  process.exit(1);
}

const { username, password } = credentials;
const client = new EcoleDirecteHttpClient({ username, password });
// Un dossier de cache par compte : plusieurs instances du serveur (un compte par établissement)
// ne doivent jamais se renvoyer les données en cache l'une de l'autre.
const cacheDir = process.env.ECOLEDIRECTE_CACHE_DIR ?? join(CONFIG_DIR, "cache", username.replace(/[^\w.-]/g, "_"));
const cache = new FileCache(cacheDir);
const server = createServer(client, cache);

const transport = new StdioServerTransport();
await server.connect(transport);
