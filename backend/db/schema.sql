CREATE TABLE IF NOT EXISTS app_users(
 id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','cashier','kitchen')),
 active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS one_admin_only ON app_users((role)) WHERE role='admin';
CREATE TABLE IF NOT EXISTS suppliers(id TEXT PRIMARY KEY,name TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY,name TEXT NOT NULL,category TEXT NOT NULL,area TEXT NOT NULL,sale_price NUMERIC(10,2) NOT NULL,base_cost NUMERIC(10,2) NOT NULL,active BOOLEAN NOT NULL DEFAULT TRUE);
CREATE TABLE IF NOT EXISTS ingredients(id TEXT PRIMARY KEY,name TEXT NOT NULL,unit TEXT NOT NULL,supplier_id TEXT REFERENCES suppliers(id),unit_cost NUMERIC(12,6) NOT NULL,initial_stock NUMERIC(14,3) NOT NULL,minimum_stock NUMERIC(14,3) NOT NULL,stock NUMERIC(14,3) NOT NULL);
CREATE TABLE IF NOT EXISTS recipes(product_id TEXT REFERENCES products(id),ingredient_id TEXT REFERENCES ingredients(id),quantity NUMERIC(14,3) NOT NULL,PRIMARY KEY(product_id,ingredient_id));
CREATE TABLE IF NOT EXISTS price_history(id TEXT PRIMARY KEY,ingredient_id TEXT REFERENCES ingredients(id),supplier_id TEXT REFERENCES suppliers(id),recorded_at DATE NOT NULL,unit_cost NUMERIC(12,6) NOT NULL,note TEXT,created_at TIMESTAMPTZ NOT NULL DEFAULT now());
ALTER TABLE price_history ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS price_history_created_idx ON price_history(created_at DESC);
CREATE TABLE IF NOT EXISTS orders(id BIGSERIAL PRIMARY KEY,mode TEXT NOT NULL CHECK(mode IN ('Mesa','Para llevar')),table_number TEXT,status TEXT NOT NULL DEFAULT 'Pendiente',total NUMERIC(12,2) NOT NULL,created_by BIGINT REFERENCES app_users(id),created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS order_items(id BIGSERIAL PRIMARY KEY,order_id BIGINT REFERENCES orders(id) ON DELETE CASCADE,product_id TEXT REFERENCES products(id),quantity INTEGER NOT NULL CHECK(quantity>0),unit_price NUMERIC(10,2) NOT NULL,unit_cost NUMERIC(10,2) NOT NULL,area TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS inventory_movements(id BIGSERIAL PRIMARY KEY,ingredient_id TEXT REFERENCES ingredients(id),order_id BIGINT REFERENCES orders(id),movement_type TEXT NOT NULL,quantity NUMERIC(14,3) NOT NULL,created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS waste(id TEXT PRIMARY KEY,recorded_at DATE NOT NULL,ingredient_id TEXT REFERENCES ingredients(id),quantity NUMERIC(14,3) NOT NULL,reason TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS saved_recommendations(id BIGSERIAL PRIMARY KEY,created_at TIMESTAMPTZ DEFAULT now(),payload JSONB NOT NULL,status TEXT NOT NULL DEFAULT 'Pendiente',reviewed_by BIGINT REFERENCES app_users(id));
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS movements_ingredient_idx ON inventory_movements(ingredient_id,created_at DESC);

CREATE TABLE IF NOT EXISTS historical_sales(
 id BIGSERIAL PRIMARY KEY, sold_on DATE NOT NULL,
 product_id TEXT NOT NULL REFERENCES products(id),
 quantity INTEGER NOT NULL CHECK(quantity>0)
);
CREATE INDEX IF NOT EXISTS historical_sales_date_idx ON historical_sales(sold_on);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS is_demo BOOLEAN NOT NULL DEFAULT FALSE;
CREATE TABLE IF NOT EXISTS order_area_status (
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  area TEXT NOT NULL CHECK(area IN ('Cocina','Barra')),
  status TEXT NOT NULL DEFAULT 'Pendiente'
    CHECK(status IN ('Pendiente','En preparación','Listo')),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY(order_id, area)
);
CREATE TABLE IF NOT EXISTS recommendation_reviews (
  id BIGSERIAL PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  generated_by BIGINT REFERENCES app_users(id),
  payload JSONB NOT NULL,
  traditional JSONB NOT NULL,
  ai_text TEXT,
  status TEXT NOT NULL DEFAULT 'Pendiente'
    CHECK(status IN ('Pendiente','Aprobada','Descartada')),
  reviewed_by BIGINT REFERENCES app_users(id),
  reviewed_at TIMESTAMPTZ,
  review_note TEXT
);
