import { rmSync } from "node:fs";
import { resolve } from "node:path";

const buildDir = resolve(".next");

rmSync(buildDir, { recursive: true, force: true });
