import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
let packageJsonPath;
try {
  packageJsonPath = require.resolve("@shopify/mini-oxygen/package.json");
} catch (error) {
  if (error?.code === "MODULE_NOT_FOUND") {
    // Production-only installs may omit this development dependency.
    process.exit(0);
  }
  throw error;
}
const packageRoot = path.dirname(packageJsonPath);
const packageJson = JSON.parse(await readFile(packageJsonPath, "utf8"));

if (packageJson.version !== "4.4.0") {
  throw new Error(
    `The MiniOxygen security patch supports 4.4.0, but ${packageJson.version} is installed. Review the upstream implementation before updating the pinned version.`,
  );
}

async function patchFile(relativePath, replacements) {
  const filePath = path.join(packageRoot, relativePath);
  let source = await readFile(filePath, "utf8");
  let changed = false;

  for (const { vulnerable, patched } of replacements) {
    if (source.includes(patched)) {
      continue;
    }
    if (!source.includes(vulnerable)) {
      throw new Error(
        `MiniOxygen ${packageJson.version} no longer matches the expected source in ${relativePath}. Review the upstream change instead of applying a partial patch.`,
      );
    }
    source = source.replace(vulnerable, patched);
    changed = true;
  }

  if (changed) {
    await writeFile(filePath, source);
  }
}

await patchFile("dist/worker/assets.js", [
  {
    vulnerable: `      res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
      res.setHeader("Access-Control-Allow-Credentials", "true");`,
    patched: `      // Public development assets do not need credentialed CORS. A wildcard
      // origin prevents an untrusted website from reading credentialed responses.
      res.setHeader("Access-Control-Allow-Origin", "*");`,
  },
  {
    vulnerable: `      const filePath = path.join(assetsDirectory, relativeAssetPath);
      const file = await fs.open(filePath).catch(() => {
      });`,
    patched: `      const filePath = path.join(assetsDirectory, relativeAssetPath);
      // Resolve both paths before opening the file so a symlink cannot escape the
      // public asset directory. Keep filePath for MIME lookup so an in-root
      // symlink such as bundle.js still receives the requested JavaScript type.
      const realAssetsDirectory = await fs.realpath(assetsDirectory).catch(
        () => path.resolve(assetsDirectory)
      );
      const realFilePath = await fs.realpath(filePath).catch(() => void 0);
      const relativeRealPath = realFilePath
        ? path.relative(realAssetsDirectory, realFilePath)
        : void 0;
      const staysWithinAssetsDirectory =
        relativeRealPath !== void 0 &&
        relativeRealPath !== ".." &&
        !relativeRealPath.startsWith(\`..\${path.sep}\`) &&
        !path.isAbsolute(relativeRealPath);
      const file = staysWithinAssetsDirectory
        ? await fs.open(realFilePath).catch(() => void 0)
        : void 0;`,
  },
]);

await patchFile("dist/node/server.js", [
  {
    vulnerable: `      onResponseError?.(request, err);
      res.writeHead(status || 500, {
        "Content-Type": "text/plain; charset=UTF-8"
      });
      res.end(err.stack, "utf8");`,
    patched: `      if (onResponseError) {
        onResponseError(request, err);
      } else {
        console.error(err);
      }
      res.writeHead(status || 500, {
        "Content-Type": "text/plain; charset=UTF-8"
      });
      res.end("Internal server error", "utf8");`,
  },
  {
    vulnerable: `  proxyRequest.catch((err) => {
    res.writeHead(500, { "Content-Type": "text/plain; charset=UTF-8" });
    res.end(err.stack, "utf8");
    return res;
  });`,
    patched: `  proxyRequest.catch((err) => {
    console.error(err);
    res.writeHead(500, { "Content-Type": "text/plain; charset=UTF-8" });
    res.end("Internal server error", "utf8");
    return res;
  });`,
  },
]);
