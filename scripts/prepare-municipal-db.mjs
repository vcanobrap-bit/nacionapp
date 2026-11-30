import { execFileSync } from "node:child_process";

// Vercel dispone de la conexión de producción durante la compilación.
// La operación SQL es aditiva y puede repetirse sin modificar datos existentes.
if (process.env.VERCEL_ENV === "production") {
  execFileSync("node_modules/.bin/prisma", [
    "db", "execute", "--file", "prisma/municipal_results.sql",
  ], { stdio: "inherit" });
}
