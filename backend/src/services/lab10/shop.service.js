export function clientError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

export async function getCategories(db) {
  const { rows } = await db.query("SELECT * FROM lab10.categories ORDER BY name, id");
  return rows;
}

export async function getProducts(db, { page, limit, categoryId, search }) {
  const offset = (page - 1) * limit;
  const values = [];
  const conditions = [];
  if (categoryId) {
    values.push(categoryId);
    conditions.push("p.category_id = $" + values.length + "::bigint");
  }
  if (search) {
    values.push("%" + search.replace(/[\\%_]/g, "\\$&") + "%");
    conditions.push("p.title ILIKE $" + values.length);
  }
  const where = conditions.length ? "WHERE " + conditions.join(" AND ") : "";
  const { rows } = await db.query(
    "SELECT p.*, c.name AS category_title FROM lab10.products p " +
    "LEFT JOIN lab10.categories c ON c.id = p.category_id " + where +
    " ORDER BY p.id LIMIT $" + (values.length + 1) + " OFFSET $" + (values.length + 2),
    [...values, limit, offset],
  );
  const { rows: [count] } = await db.query("SELECT COUNT(*) FROM lab10.products p " + where, values);
  return { data: rows, total: Number(count.count), page, limit };
}

export async function getProduct(db, id) {
  const { rows: [product] } = await db.query(
    "SELECT p.*, c.name AS category_title FROM lab10.products p " +
    "LEFT JOIN lab10.categories c ON c.id = p.category_id WHERE p.id = $1::bigint", [id],
  );
  if (!product) throw clientError(404, "Товар не найден");
  return product;
}

export async function createCategory(db, { name }) {
  const { rows: [category] } = await db.query("INSERT INTO lab10.categories (name) VALUES ($1) RETURNING *", [name.trim()]);
  return category;
}

export async function createProduct(db, { title, description, price, amount, category_id }) {
  const { rows: [product] } = await db.query(
    "INSERT INTO lab10.products (title, description, price, amount, category_id) VALUES ($1, $2, $3, $4, $5) RETURNING *",
    [title.trim(), description.trim(), price, amount, category_id ?? null],
  );
  return product;
}

export async function buy(db, items, singleProduct = false) {
  if (new Set(items.map(item => Number(item.id))).size !== items.length) {
    throw clientError(400, "Товар указан несколько раз.");
  }
  return db.transact(async client => {
    const positions = [];
    for (const { id, quantity } of [...items].sort((a, b) => a.id - b.id)) {
      const { rows: [product] } = await client.query(
        "SELECT title, amount, price FROM lab10.products WHERE id = $1::bigint FOR UPDATE", [id],
      );
      if (!product) throw clientError(404, "Товар не найден");
      if (product.amount < quantity) {
        throw clientError(409, singleProduct ? "Товар закончился" :
          product.title + ": нужно " + quantity + ", на складе " + product.amount + ".");
      }
      await client.query("UPDATE lab10.products SET amount = amount - $1 WHERE id = $2::bigint", [quantity, id]);
      positions.push({ id, quantity, ...product });
    }
    const { rows: [order] } = await client.query(
      "INSERT INTO lab10.orders (product_id) VALUES ($1) RETURNING id",
      [singleProduct ? items[0].id : null],
    );
    for (const item of positions) {
      await client.query(
        "INSERT INTO lab10.order_items (order_id, product_id, title, quantity, price) VALUES ($1, $2, $3, $4, $5)",
        [order.id, item.id, item.title, item.quantity, item.price],
      );
    }
    return { orderId: order.id };
  });
}

export async function getOrders(db) {
  const { rows } = await db.query(
    "SELECT o.id, o.created_at, COALESCE(SUM(i.quantity::bigint * i.price), 0) AS total " +
    "FROM lab10.orders o LEFT JOIN lab10.order_items i ON i.order_id = o.id " +
    "GROUP BY o.id ORDER BY o.created_at DESC, o.id DESC",
  );
  return rows.map(row => ({ ...row, total: Number(row.total) }));
}

export async function getOrder(db, id) {
  const { rows: [order] } = await db.query(
    "SELECT id, created_at FROM lab10.orders WHERE id = $1::bigint", [id],
  );
  if (!order) throw clientError(404, "Заказ не найден");
  const { rows } = await db.query(
    "SELECT product_id, title, quantity, price FROM lab10.order_items WHERE order_id = $1 ORDER BY product_id", [id],
  );
  const items = rows.map(item => ({ ...item, subtotal: item.quantity * item.price }));
  return { ...order, items, total: items.reduce((sum, item) => sum + item.subtotal, 0) };
}
