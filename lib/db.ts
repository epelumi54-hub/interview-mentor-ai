import fs from "fs";
import path from "path";
import crypto from "crypto";
import { DBShape } from "./types";

const DB_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DB_DIR, "db.json");

const EMPTY_DB: DBShape = { users: [], interviews: [], feedback: [] };

// A simple in-process write queue so concurrent requests don't clobber
// each other's writes to the JSON file. Good enough for local/small-scale
// use; swap this module out for a real database before scaling up.
let writeChain: Promise<void> = Promise.resolve();

function ensureDb(): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(EMPTY_DB, null, 2), "utf-8");
  }
}

export function readDb(): DBShape {
  ensureDb();
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  try {
    const parsed = JSON.parse(raw) as Partial<DBShape>;
    return {
      users: parsed.users ?? [],
      interviews: parsed.interviews ?? [],
      feedback: parsed.feedback ?? [],
    };
  } catch {
    return { ...EMPTY_DB };
  }
}

function writeDbSync(db: DBShape): void {
  ensureDb();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmpPath, DB_PATH);
}

// Queue mutations so two near-simultaneous requests can't interleave reads
// and writes and silently drop data.
export function mutateDb<T>(mutator: (db: DBShape) => T): Promise<T> {
  const run = writeChain.then(() => {
    const db = readDb();
    const result = mutator(db);
    writeDbSync(db);
    return result;
  });
  // Keep the chain alive even if this mutation throws, so later writes
  // still happen in order.
  writeChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

export function newId(prefix: string): string {
  // Uses cryptographically strong randomness -- interview IDs double as the
  // unguessable token in shareable report links, so predictability here
  // would be a real access-control weakness, not just a cosmetic one.
  return `${prefix}_${crypto.randomBytes(16).toString("hex")}`;
}
