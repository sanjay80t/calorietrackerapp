import { mkdirSync, rmSync } from "node:fs";

mkdirSync(".e2e", { recursive: true });
rmSync(`.e2e/${process.argv[2]}.db`, { force: true });
