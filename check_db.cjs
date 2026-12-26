const initSqlJs = require("sql.js");
const path = require("node:path");
const fs = require("node:fs");

(async () => {
  const SQL = await initSqlJs({
    locateFile: (file) => `file:///${path.join(process.cwd(), "node_modules", "sql.js", "dist", file)}`,
  });
  const db = new SQL.Database(new Uint8Array(fs.readFileSync(path.join(process.cwd(), "merchant.db"))));

  const raw = db.exec("SELECT name FROM sqlite_master WHERE type='table'");
  console.log("RAW:", JSON.stringify(raw));
  const rows = raw[0].values.map((v) => v[0]);
  console.log("Tables:", rows.length);
  for (const t of rows) {
    const count = db.exec(`SELECT COUNT(*) AS n FROM "${t}"`)[0].values[0][0];
    console.log(`  ${t}: ${count}`);
  }

  const products = db.exec("SELECT name, category, stock, min_stock, sale_price FROM products ORDER BY name")[0].values;
  console.log("\n--- Produits ---");
  for (const p of products) console.log(`${p[0]} | ${p[1]} | stock=${p[2]}/${p[3]} | ${p[4]} FCFA`);

  const orders = db.exec("SELECT id, customer_name, total, payment_status, status, created_at FROM orders ORDER BY created_at DESC LIMIT 5")[0].values;
  console.log("\n--- Dernieres commandes ---");
  for (const o of orders) console.log(`${o[0]} | ${o[1]} | ${o[2]} FCFA | ${o[3]} | ${o[4]} | ${o[5]}`);

  const config = db.exec("SELECT key, value FROM settings")[0].values;
  console.log("\n--- Parametres ---");
  for (const c of config) console.log(`${c[0]}: ${String(c[1]).slice(0, 120)}`);

  db.close();
})().catch((e) => { console.error("Erreur:", e.message); process.exit(1); });