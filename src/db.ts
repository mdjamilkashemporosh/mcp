import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const DB_PATH = path.resolve(here, "../data.db");

export const openReadOnly = () =>
  new Database(DB_PATH, { readonly: true, fileMustExist: true });
export const openReadWrite = () => new Database(DB_PATH);
