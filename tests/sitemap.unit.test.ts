import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(
  new URL("../app/routes/($locale).[sitemap.xml].tsx", import.meta.url),
  "utf8",
);

test("includes products and collections without Online Store URLs", () => {
  assert.doesNotMatch(
    source,
    /\.filter\(\(product\) => product\.onlineStoreUrl\)/,
  );
  assert.doesNotMatch(
    source,
    /\.filter\(\(collection\) => collection\.onlineStoreUrl\)/,
  );
  assert.match(source, /baseUrl}\/products\/\$\{xmlEncode\(product\.handle\)}/);
  assert.match(source, /baseUrl}\/collections\/\$\{collection\.handle}/);
});

test("does not restrict sitemap resources to the Online Store channel", () => {
  assert.doesNotMatch(source, /published_status:'online_store:visible'/);
});
