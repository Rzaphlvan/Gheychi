/** Copies the supplied Tiyma seal into platform-specific asset locations unchanged. */
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const source = resolve(root, "public/brand/tiyma-logo.png");
const destinations = [
  "android/app/src/main/res/drawable-nodpi/tiyma_logo.png"
];

for (const destination of destinations) {
  const target = resolve(root, destination);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(source, target);
  console.log(`  ${destination} (source copied unchanged)`);
}
