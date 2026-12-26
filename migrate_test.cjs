const initSqlJs = require('sql.js');
const fs = require('fs');
(async () => {
  const SQL = await initSqlJs({ locateFile: f => 'node_modules/sql.js/dist/' + f });
  const buf = fs.readFileSync('merchant.db');
  const db = new SQL.Database(buf);
  db.exec('PRAGMA foreign_keys = ON');
  const tables = ['products'];
  for (const table of tables) {
    const cols = db.exec('PRAGMA table_info(' + table + ')');
    const names = cols.length ? cols[0].values.map(v => v[1]) : [];
    console.log(table, names);
    if (!names.includes('tenant_id')) {
      try {
        db.exec('ALTER TABLE ' + table + ' ADD COLUMN tenant_id TEXT NOT NULL DEFAULT "default"');
        console.log('ALTER ok');
      } catch (e) {
        console.log('ALTER failed:', e.message);
        db.exec('ALTER TABLE ' + table + ' ADD COLUMN tenant_id TEXT DEFAULT "default"');
        console.log('ALTER2 ok');
      }
      db.exec('UPDATE ' + table + " SET tenant_id = 'default' WHERE tenant_id IS NULL");
      console.log('update ok');
    }
  }
  const newCols = db.exec('PRAGMA table_info(products)');
  console.log('new products cols:', newCols[0].values.map(v=>v[1]).join(', '));
  const data = Buffer.from(db.export());
  fs.writeFileSync('merchant.db', data);
  console.log('persisted', data.length);
})();
