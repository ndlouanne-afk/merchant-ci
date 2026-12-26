const initSqlJs = require('sql.js');
const fs = require('fs');
(async () => {
  const SQL = await initSqlJs({ locateFile: f => 'node_modules/sql.js/dist/' + f });
  const buf = fs.readFileSync('merchant.db');
  const db = new SQL.Database(buf);
  const cols = db.exec('PRAGMA table_info(products)');
  console.log('products cols:', cols[0].values.map(v=>v[1]).join(', '));
  try { const r = db.exec('SELECT tenant_id FROM products LIMIT 1'); console.log('tenant_id sample:', r); } catch(e){ console.log('err:', e.message); }
})();
