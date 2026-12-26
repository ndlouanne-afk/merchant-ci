const init = require("sql.js");
const fs = require("fs");
init().then((db) => {
  const d = new db.Database(fs.readFileSync("merchant.db"));
  const tables = d.exec("SELECT name FROM sqlite_master WHERE type='table'").map((r) => r.values.map((v) => v[0]));
  console.log("tables:", tables[0].join(" | "));
  const count = (t) => {
    try {
      d.each(`SELECT COUNT(*) c FROM ${t}`, (r) => console.log(t + ":", r.c));
    } catch (e) { console.log(t, "err"); }
  };
  count("orders");
  count("products");
  count("stock_movements");
  d.close();
});