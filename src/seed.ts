import { openReadWrite } from "./db.js";
const db = openReadWrite();

db.exec(`
  DROP TABLE IF EXISTS orders;
  DROP TABLE IF EXISTS products;
  DROP TABLE IF EXISTS customers;
  CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, email TEXT UNIQUE, city TEXT);
  CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT, category TEXT, price REAL, stock INTEGER);
  CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, product_id INTEGER,
    quantity INTEGER, status TEXT, order_date TEXT);
`);

const insert = (table: string, rows: (string | number)[][]) => {
  const stmt = db.prepare(
    `INSERT INTO ${table} VALUES (${rows[0].map(() => "?").join(",")})`,
  );
  db.transaction(() => rows.forEach((r) => stmt.run(...r)))();
};

insert("customers", [
  [1, "Rahim Uddin", "rahim@example.com", "Pabna"],
  [2, "Nusrat Jahan", "nusrat@example.com", "Dhaka"],
  [3, "Karim Hossain", "karim@example.com", "Rajshahi"],
]);
insert("products", [
  [1, "Wireless Mouse", "Accessories", 12.5, 120],
  [2, "Mechanical Keyboard", "Accessories", 45.0, 60],
  [3, "27-inch Monitor", "Displays", 210.0, 25],
]);
insert("orders", [
  [1, 1, 1, 2, "delivered", "2026-09-03"],
  [2, 2, 3, 1, "delivered", "2026-09-10"],
  [3, 3, 2, 1, "pending", "2026-10-02"],
]);

console.log("Seeded");
db.close();
