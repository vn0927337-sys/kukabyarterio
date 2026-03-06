import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import multer from "multer";

const db = new Database("inventory.db", { verbose: console.log });
db.pragma('foreign_keys = ON');

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS stores (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL
  );

  -- New Category Tables
  CREATE TABLE IF NOT EXISTS product_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS leather_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS leather_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS leather_colours (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS item_colours (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    model_no TEXT NOT NULL,
    category_id INTEGER,
    leather_category_id INTEGER,
    leather_type_id INTEGER,
    leather_colour_id INTEGER,
    item_colour_id INTEGER,
    rdp REAL DEFAULT 0,
    image_url TEXT,
    FOREIGN KEY (category_id) REFERENCES product_categories(id),
    FOREIGN KEY (leather_category_id) REFERENCES leather_categories(id),
    FOREIGN KEY (leather_type_id) REFERENCES leather_types(id),
    FOREIGN KEY (leather_colour_id) REFERENCES leather_colours(id),
    FOREIGN KEY (item_colour_id) REFERENCES item_colours(id)
  );

  CREATE TABLE IF NOT EXISTS inventory (
    store_id TEXT,
    product_id INTEGER,
    quantity INTEGER DEFAULT 0,
    PRIMARY KEY (store_id, product_id),
    FOREIGN KEY (store_id) REFERENCES stores(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL, -- IN, OUT
    subtype TEXT NOT NULL, -- PURCHASE, SALE, TRANSFER
    from_store_id TEXT,
    to_store_id TEXT,
    product_id INTEGER,
    quantity INTEGER,
    booking_date TEXT,
    delivery_date TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (from_store_id) REFERENCES stores(id),
    FOREIGN KEY (to_store_id) REFERENCES stores(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    from_store_id TEXT,
    to_store_id TEXT,
    product_id INTEGER,
    quantity INTEGER,
    status TEXT DEFAULT 'PENDING', -- PENDING, ACCEPTED, CANCELLED, COMPLETED
    booking_date TEXT,
    delivery_date TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (from_store_id) REFERENCES stores(id),
    FOREIGN KEY (to_store_id) REFERENCES stores(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );
`);

// Migration: Ensure new columns exist in products table
const columns = [
  { name: 'model_no', type: 'TEXT' },
  { name: 'category_id', type: 'INTEGER' },
  { name: 'leather_category_id', type: 'INTEGER' },
  { name: 'leather_type_id', type: 'INTEGER' },
  { name: 'leather_colour_id', type: 'INTEGER' },
  { name: 'item_colour_id', type: 'INTEGER' },
  { name: 'rdp', type: 'REAL DEFAULT 0' },
  { name: 'image_url', type: 'TEXT' },
  { name: 'spec2', type: 'TEXT' }
];

const transactionColumns = [
  { name: 'remarks', type: 'TEXT' },
  { name: 'client_name', type: 'TEXT' },
  { name: 'salesperson_name', type: 'TEXT' }
];

const bookingColumns = [
  { name: 'client_name', type: 'TEXT' },
  { name: 'salesperson_name', type: 'TEXT' }
];

columns.forEach(col => {
  try {
    db.exec(`ALTER TABLE products ADD COLUMN ${col.name} ${col.type}`);
    console.log(`Added column ${col.name} to products table.`);
  } catch (e: any) {
    if (!e.message.includes("duplicate column name")) {
      console.error(`Error adding column ${col.name}:`, e.message);
    }
  }
});

transactionColumns.forEach(col => {
  try {
    db.exec(`ALTER TABLE transactions ADD COLUMN ${col.name} ${col.type}`);
    console.log(`Added column ${col.name} to transactions table.`);
  } catch (e: any) {
    if (!e.message.includes("duplicate column name")) {
      console.error(`Error adding column ${col.name}:`, e.message);
    }
  }
});

bookingColumns.forEach(col => {
  try {
    db.exec(`ALTER TABLE bookings ADD COLUMN ${col.name} ${col.type}`);
    console.log(`Added column ${col.name} to bookings table.`);
  } catch (e: any) {
    if (!e.message.includes("duplicate column name")) {
      console.error(`Error adding column ${col.name}:`, e.message);
    }
  }
});

// Seed initial data
const seedCategories = (table: string, items: string[]) => {
  const count = db.prepare(`SELECT COUNT(*) as count FROM ${table}`).get() as { count: number };
  if (count.count === 0) {
    const insert = db.prepare(`INSERT INTO ${table} (name) VALUES (?)`);
    items.forEach(item => insert.run(item));
  }
};

const seedStores = () => {
  try {
    const officialStores = [
      { id: 'ART_SR', name: 'Art SR' },
      { id: 'ART_GD', name: 'Art GD' },
      { id: 'AKT_SR', name: 'Akt SR' },
      { id: 'AKT_GD', name: 'Akt GD' },
      { id: 'IND_SR', name: 'Ind SR' },
      { id: 'IND_GD', name: 'Ind GD' },
      { id: 'AMB_SR', name: 'Amb SR' },
      { id: 'AMB_GD', name: 'Amb GD' },
      { id: 'AMB_M12', name: 'Amb M12' },
      { id: 'MNSR_GD', name: 'Mnsr GD' }
    ];

    const currentStores = db.prepare("SELECT id FROM stores").all() as { id: string }[];
    const currentStoreIds = currentStores.map(s => s.id);
    const officialStoreIds = officialStores.map(s => s.id);

    // If the current store list is different from the official list (either count, content, or names)
    const currentStoresMap = new Map(currentStores.map(s => [s.id, (s as any).name]));
    const needsUpdate = currentStoreIds.length !== officialStoreIds.length || 
                       !officialStores.every(s => currentStoresMap.get(s.id) === s.name);

    if (needsUpdate) {
      console.log("System: Store list mismatch detected. Updating to official list...");
      
      // We wrap this in a transaction to be safe
      const transaction = db.transaction(() => {
        // We don't necessarily want to delete all inventory if we can avoid it, 
        // but if the IDs change completely, it's safer to clear it to avoid orphaned data
        // or we can just delete the stores and re-insert.
        // For this specific request, we want to ensure the list is exactly as requested.
        db.prepare("DELETE FROM stores").run();
        
        const insert = db.prepare("INSERT INTO stores (id, name) VALUES (?, ?)");
        officialStores.forEach(s => insert.run(s.id, s.name));
      });
      
      transaction();
      console.log("System: Official store list applied successfully.");
    } else {
      console.log(`System: Store list is already up to date (${currentStoreIds.length} stores).`);
    }
  } catch (e) {
    console.error("Error seeding stores:", e);
  }
};

try {
  seedCategories('product_categories', ['CHAIR', 'BED', '3 SEATER RECLINER SOFA', 'STUDY TABLE', 'SIDE TABLE']);
  seedCategories('leather_categories', ['LEATHER', 'FABRIC', 'NA', 'WOODEN']);
  seedCategories('leather_types', ['FULL LEATHER', 'HALF LEATHER', 'FABRIC', 'NA', 'PU', 'PVC LEATHER']);
  seedCategories('leather_colours', ['M5658', 'M5652', 'M9815', 'M5661/BLUE', 'W767090']);
  seedCategories('item_colours', ['TAN', 'LIGHT GREY', 'BROWN', 'BLUE', 'DARK GREEN']);
  seedStores();
  console.log("Database initialized and seeded.");
} catch (e) {
  console.error("Seeding failed:", e);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Ensure uploads directory exists
  const uploadsDir = path.resolve(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log("Created uploads directory:", uploadsDir);
  }

  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  app.use(express.json());
  app.use("/uploads", express.static(path.resolve("public/uploads")));

  // Image Upload Setup
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.resolve(process.cwd(), "public", "uploads");
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      cb(null, Date.now() + "-" + file.originalname);
    },
  });
  const upload = multer({ storage });

  // Generic Category Endpoints
  const setupCategoryEndpoints = (name: string, table: string) => {
    app.get(`/api/${name}`, (req, res) => {
      try {
        const items = db.prepare(`SELECT * FROM ${table} ORDER BY name ASC`).all();
        res.json(items);
      } catch (e: any) {
        console.error(`Error fetching ${table}:`, e);
        res.status(500).json({ error: e.message });
      }
    });
    app.post(`/api/${name}`, (req, res) => {
      const { name: itemName } = req.body;
      if (!itemName || !itemName.trim()) {
        return res.status(400).json({ error: "Name is required" });
      }
      try {
        const info = db.prepare(`INSERT INTO ${table} (name) VALUES (?)`).run(itemName.trim());
        console.log(`Added to ${table}:`, itemName.trim());
        res.json({ id: info.lastInsertRowid });
      } catch (e: any) {
        console.error(`Error adding to ${table}:`, e);
        if (e.message.includes("UNIQUE constraint failed")) {
          res.status(400).json({ error: "This item already exists" });
        } else {
          res.status(500).json({ error: e.message });
        }
      }
    });
    app.delete(`/api/${name}/:id`, (req, res) => {
      try {
        db.prepare(`DELETE FROM ${table} WHERE id = ?`).run(req.params.id);
        res.json({ success: true });
      } catch (e: any) {
        console.error(`Error deleting from ${table}:`, e);
        res.status(500).json({ error: e.message });
      }
    });
  };

  setupCategoryEndpoints('product-categories', 'product_categories');
  setupCategoryEndpoints('leather-categories', 'leather_categories');
  setupCategoryEndpoints('leather-types', 'leather_types');
  setupCategoryEndpoints('leather-colours', 'leather_colours');
  setupCategoryEndpoints('item-colours', 'item_colours');

  app.get("/api/stores", (req, res) => {
    try {
      const stores = db.prepare("SELECT * FROM stores").all();
      console.log(`Fetched ${stores.length} stores`);
      res.json(stores);
    } catch (e: any) {
      console.error("Error fetching stores:", e);
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/products", (req, res) => {
    try {
      const products = db.prepare(`
        SELECT p.*, 
               pc.name as category_name, 
               lc.name as leather_category_name, 
               lt.name as leather_type_name, 
               lcol.name as leather_colour_name, 
               icol.name as item_colour_name
        FROM products p
        LEFT JOIN product_categories pc ON p.category_id = pc.id
        LEFT JOIN leather_categories lc ON p.leather_category_id = lc.id
        LEFT JOIN leather_types lt ON p.leather_type_id = lt.id
        LEFT JOIN leather_colours lcol ON p.leather_colour_id = lcol.id
        LEFT JOIN item_colours icol ON p.item_colour_id = icol.id
        ORDER BY p.model_no ASC
      `).all();
      res.json(products);
    } catch (e: any) {
      console.error("Error fetching products:", e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/products", upload.single("image"), (req, res) => {
    try {
      console.log("Product POST Body:", req.body);
      console.log("Product POST File:", req.file);

      const { 
        model_no, 
        category_id, 
        leather_category_id, 
        leather_type_id, 
        leather_colour_id, 
        item_colour_id, 
        rdp,
        spec2
      } = req.body;
      
      const image_url = req.file ? `/uploads/${req.file.filename}` : null;
      
      if (!model_no) {
        return res.status(400).json({ error: "Model No. is required" });
      }
      if (!image_url) {
        return res.status(400).json({ error: "Product image is required" });
      }

      const info = db.prepare(`
        INSERT INTO products (
          model_no, category_id, leather_category_id, leather_type_id, 
          leather_colour_id, item_colour_id, rdp, image_url, spec2
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        model_no, 
        category_id ? parseInt(category_id) : null, 
        leather_category_id ? parseInt(leather_category_id) : null, 
        leather_type_id ? parseInt(leather_type_id) : null, 
        leather_colour_id ? parseInt(leather_colour_id) : null, 
        item_colour_id ? parseInt(item_colour_id) : null, 
        rdp ? parseFloat(rdp) : 0, 
        image_url,
        spec2 || null
      );
      console.log("Product added successfully, ID:", info.lastInsertRowid);
      res.json({ id: info.lastInsertRowid });
    } catch (e: any) {
      console.error("Database error adding product:", e);
      res.status(500).json({ error: e.message });
    }
  });

  app.put("/api/products/:id", upload.single("image"), (req, res) => {
    try {
      const { id } = req.params;
      const { 
        model_no, 
        category_id, 
        leather_category_id, 
        leather_type_id, 
        leather_colour_id, 
        item_colour_id, 
        rdp,
        spec2
      } = req.body;
      
      const new_image_url = req.file ? `/uploads/${req.file.filename}` : null;
      
      if (!model_no) {
        return res.status(400).json({ error: "Model No. is required" });
      }

      const currentProduct = db.prepare("SELECT image_url FROM products WHERE id = ?").get(id) as any;
      const image_url = new_image_url || currentProduct?.image_url;

      db.prepare(`
        UPDATE products SET 
          model_no = ?, 
          category_id = ?, 
          leather_category_id = ?, 
          leather_type_id = ?, 
          leather_colour_id = ?, 
          item_colour_id = ?, 
          rdp = ?, 
          image_url = ?,
          spec2 = ?
        WHERE id = ?
      `).run(
        model_no, 
        category_id ? parseInt(category_id) : null, 
        leather_category_id ? parseInt(leather_category_id) : null, 
        leather_type_id ? parseInt(leather_type_id) : null, 
        leather_colour_id ? parseInt(leather_colour_id) : null, 
        item_colour_id ? parseInt(item_colour_id) : null, 
        rdp ? parseFloat(rdp) : 0, 
        image_url,
        spec2 || null,
        id
      );
      
      res.json({ success: true });
    } catch (e: any) {
      console.error("Database error updating product:", e);
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/products/:id", (req, res) => {
    try {
      db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.get("/api/inventory", (req, res) => {
    const inventory = db.prepare(`
      SELECT i.*, p.model_no as product_name, p.image_url, s.name as store_name
      FROM inventory i
      JOIN products p ON i.product_id = p.id
      JOIN stores s ON i.store_id = s.id
    `).all();
    res.json(inventory);
  });

  // Stock In (Purchase)
  app.post("/api/stock-in", (req, res) => {
    const { store_id, product_id, quantity, date, remarks } = req.body;
    
    const transaction = db.transaction(() => {
      // Record transaction
      db.prepare(`
        INSERT INTO transactions (type, subtype, to_store_id, product_id, quantity, booking_date, remarks)
        VALUES ('IN', 'PURCHASE', ?, ?, ?, ?, ?)
      `).run(store_id, product_id, quantity, date, remarks);

      // Update inventory
      const existing = db.prepare("SELECT quantity FROM inventory WHERE store_id = ? AND product_id = ?").get(store_id, product_id) as { quantity: number } | undefined;
      if (existing) {
        db.prepare("UPDATE inventory SET quantity = quantity + ? WHERE store_id = ? AND product_id = ?").run(quantity, store_id, product_id);
      } else {
        db.prepare("INSERT INTO inventory (store_id, product_id, quantity) VALUES (?, ?, ?)").run(store_id, product_id, quantity);
      }
    });

    transaction();
    res.json({ success: true });
  });

  // Stock Out (Sale or Transfer)
  app.post("/api/stock-out", (req, res) => {
    const { type, from_store_id, to_store_id, items, booking_date, delivery_date, client_name, salesperson_name } = req.body;
    // items: [{ product_id, quantity }]

    const transaction = db.transaction(() => {
      for (const item of items) {
        const { product_id, quantity } = item;

        // Check stock
        const stock = db.prepare("SELECT quantity FROM inventory WHERE store_id = ? AND product_id = ?").get(from_store_id, product_id) as { quantity: number } | undefined;
        if (!stock || stock.quantity < quantity) {
          throw new Error(`Insufficient stock for product ID ${product_id} at ${from_store_id}`);
        }

        // Record transaction
        db.prepare(`
          INSERT INTO transactions (type, subtype, from_store_id, to_store_id, product_id, quantity, booking_date, delivery_date, client_name, salesperson_name)
          VALUES ('OUT', ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(type, from_store_id, to_store_id || null, product_id, quantity, booking_date, delivery_date, client_name || null, salesperson_name || null);

        // Deduct from source
        db.prepare("UPDATE inventory SET quantity = quantity - ? WHERE store_id = ? AND product_id = ?").run(quantity, from_store_id, product_id);

        // If transfer, add to destination
        if (type === 'TRANSFER' && to_store_id) {
          const destStock = db.prepare("SELECT quantity FROM inventory WHERE store_id = ? AND product_id = ?").get(to_store_id, product_id) as { quantity: number } | undefined;
          if (destStock) {
            db.prepare("UPDATE inventory SET quantity = quantity + ? WHERE store_id = ? AND product_id = ?").run(quantity, to_store_id, product_id);
          } else {
            db.prepare("INSERT INTO inventory (store_id, product_id, quantity) VALUES (?, ?, ?)").run(to_store_id, product_id, quantity);
          }
        }

        // Auto-complete bookings for this product at this store
        db.prepare("UPDATE bookings SET status = 'COMPLETED' WHERE product_id = ? AND to_store_id = ? AND status = 'ACCEPTED'").run(product_id, from_store_id);
      }
    });

    try {
      transaction();
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Booking Request
  app.post("/api/bookings", (req, res) => {
    const { from_store_id, to_store_id, product_id, quantity, booking_date, delivery_date, client_name, salesperson_name } = req.body;
    
    const transaction = db.transaction(() => {
      // Check stock
      const stock = db.prepare("SELECT quantity FROM inventory WHERE store_id = ? AND product_id = ?").get(from_store_id, product_id) as { quantity: number } | undefined;
      if (!stock || stock.quantity < quantity) {
        throw new Error(`Insufficient stock for product ID ${product_id} at ${from_store_id}`);
      }

      // Deduct from inventory
      db.prepare("UPDATE inventory SET quantity = quantity - ? WHERE store_id = ? AND product_id = ?").run(quantity, from_store_id, product_id);

      // Insert booking
      db.prepare(`
        INSERT INTO bookings (from_store_id, to_store_id, product_id, quantity, booking_date, delivery_date, client_name, salesperson_name, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACCEPTED')
      `).run(from_store_id, to_store_id || null, product_id, quantity, booking_date, delivery_date, client_name || null, salesperson_name || null);
    });

    try {
      transaction();
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.get("/api/bookings", (req, res) => {
    const bookings = db.prepare(`
      SELECT b.*, 
             p.model_no as product_name, 
             p.image_url, 
             s1.name as from_store_name, 
             s2.name as to_store_name,
             pc.name as category_name,
             lc.name as leather_colour_name,
             lt.name as leather_type_name
      FROM bookings b
      JOIN products p ON b.product_id = p.id
      JOIN stores s1 ON b.from_store_id = s1.id
      LEFT JOIN stores s2 ON b.to_store_id = s2.id
      LEFT JOIN product_categories pc ON p.category_id = pc.id
      LEFT JOIN leather_colours lc ON p.leather_colour_id = lc.id
      LEFT JOIN leather_types lt ON p.leather_type_id = lt.id
      WHERE b.status != 'CANCELLED'
      ORDER BY b.created_at DESC
    `).all();
    res.json(bookings);
  });

  app.post("/api/bookings/:id/accept", (req, res) => {
    const { id } = req.params;
    db.prepare("UPDATE bookings SET status = 'ACCEPTED' WHERE id = ?").run(id);
    res.json({ success: true });
  });

  app.post("/api/bookings/:id/cancel", (req, res) => {
    const { id } = req.params;
    const transaction = db.transaction(() => {
      const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(id) as any;
      if (!booking || booking.status === 'CANCELLED') return;

      // Return stock to inventory if it was accepted/pending (since we deduct on creation now)
      db.prepare("UPDATE inventory SET quantity = quantity + ? WHERE store_id = ? AND product_id = ?")
        .run(booking.quantity, booking.from_store_id, booking.product_id);

      db.prepare("UPDATE bookings SET status = 'CANCELLED' WHERE id = ?").run(id);
    });
    
    try {
      transaction();
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  app.post("/api/bookings/process", (req, res) => {
    const { type, store_id, items, client_name, salesperson_name } = req.body;
    
    const transaction = db.transaction(() => {
      for (const item of items) {
        // Find active booking for this product at this store
        const booking = db.prepare(`
          SELECT * FROM bookings 
          WHERE from_store_id = ? AND product_id = ? AND status = 'ACCEPTED' AND quantity >= ?
          LIMIT 1
        `).get(store_id, item.product_id, item.quantity) as any;

        if (!booking) {
          throw new Error(`No active booking found for product ID ${item.product_id} at this location with sufficient quantity.`);
        }

        if (type === 'SALE') {
          // Record sale in transactions table
          db.prepare(`
            INSERT INTO transactions (type, subtype, from_store_id, product_id, quantity, client_name, salesperson_name)
            VALUES ('OUT', 'SALE', ?, ?, ?, ?, ?)
          `).run(store_id, item.product_id, item.quantity, client_name || null, salesperson_name || null);
          
          // Update booking quantity or mark as completed
          if (booking.quantity === item.quantity) {
            db.prepare("UPDATE bookings SET status = 'COMPLETED' WHERE id = ?").run(booking.id);
          } else {
            db.prepare("UPDATE bookings SET quantity = quantity - ? WHERE id = ?").run(item.quantity, booking.id);
          }
        } else if (type === 'TRF') {
          // Record transfer in transactions table
          db.prepare(`
            INSERT INTO transactions (type, subtype, from_store_id, product_id, quantity, remarks)
            VALUES ('OUT', 'TRANSFER', ?, ?, ?, ?)
          `).run(store_id, item.product_id, item.quantity, 'Booking Return to Inventory');

          // Return to main inventory
          db.prepare("UPDATE inventory SET quantity = quantity + ? WHERE store_id = ? AND product_id = ?")
            .run(item.quantity, store_id, item.product_id);
            
          // Update booking quantity or mark as completed
          if (booking.quantity === item.quantity) {
            db.prepare("UPDATE bookings SET status = 'COMPLETED' WHERE id = ?").run(booking.id);
          } else {
            db.prepare("UPDATE bookings SET quantity = quantity - ? WHERE id = ?").run(item.quantity, booking.id);
          }
        }
      }
    });

    try {
      transaction();
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message });
    }
  });

  // Reports
  app.get("/api/reports/stock", (req, res) => {
    const { store_ids } = req.query;
    let query = `
      SELECT i.*, p.model_no as product_name, p.image_url, s.name as store_name
      FROM inventory i
      JOIN products p ON i.product_id = p.id
      JOIN stores s ON i.store_id = s.id
    `;
    
    if (store_ids) {
      const ids = (store_ids as string).split(",");
      const placeholders = ids.map(() => "?").join(",");
      query += ` WHERE i.store_id IN (${placeholders})`;
      const inventory = db.prepare(query).all(...ids);
      res.json(inventory);
    } else {
      const inventory = db.prepare(query).all();
      res.json(inventory);
    }
  });

  app.get("/api/reports/branch-stock", (req, res) => {
    try {
      const products = db.prepare(`
        SELECT p.*, 
               pc.name as category_name, 
               lc.name as leather_category_name, 
               lt.name as leather_type_name, 
               lcol.name as leather_colour_name, 
               icol.name as item_colour_name
        FROM products p
        LEFT JOIN product_categories pc ON p.category_id = pc.id
        LEFT JOIN leather_categories lc ON p.leather_category_id = lc.id
        LEFT JOIN leather_types lt ON p.leather_type_id = lt.id
        LEFT JOIN leather_colours lcol ON p.leather_colour_id = lcol.id
        LEFT JOIN item_colours icol ON p.item_colour_id = icol.id
      `).all() as any[];

      const inventory = db.prepare("SELECT * FROM inventory").all() as any[];
      const bookings = db.prepare(`
        SELECT b.*, s.name as from_store_name
        FROM bookings b
        JOIN stores s ON b.from_store_id = s.id
        WHERE b.status != 'CANCELLED'
      `).all() as any[];

      const report = products.map(p => {
        const productInventory = inventory.filter(i => i.product_id === p.id);
        const productBookings = bookings.filter(b => b.product_id === p.id);
        const activeBookings = productBookings.filter(b => b.status === 'ACCEPTED');
        
        const branchStock: Record<string, number> = {};
        productInventory.forEach(i => {
          branchStock[i.store_id] = i.quantity;
        });

        return {
          ...p,
          branchStock,
          bookedCount: activeBookings.reduce((sum, b) => sum + b.quantity, 0),
          bookingDetails: productBookings.map(b => ({
            branch: b.from_store_name,
            qty: b.quantity,
            date: b.booking_date,
            deliveryDate: b.delivery_date,
            clientName: b.client_name,
            salespersonName: b.salesperson_name,
            status: b.status,
            createdAt: b.created_at
          }))
        };
      });

      res.json(report);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/reports/direct-sales", (req, res) => {
    try {
      const sales = db.prepare(`
        SELECT t.*, 
               p.model_no, 
               p.image_url,
               pc.name as category_name,
               lcol.name as leather_colour_name,
               lt.name as leather_type_name,
               s.name as store_name
        FROM transactions t
        JOIN products p ON t.product_id = p.id
        LEFT JOIN product_categories pc ON p.category_id = pc.id
        LEFT JOIN leather_colours lcol ON p.leather_colour_id = lcol.id
        LEFT JOIN leather_types lt ON p.leather_type_id = lt.id
        JOIN stores s ON t.from_store_id = s.id
        WHERE t.type = 'OUT' AND t.subtype = 'SALE'
        ORDER BY t.created_at DESC
      `).all();
      res.json(sales);
    } catch (e: any) {
      console.error("Error fetching direct sales report:", e);
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/debug/reset", (req, res) => {
    try {
      db.exec(`
        DELETE FROM transactions;
        DELETE FROM inventory;
        DELETE FROM bookings;
        DELETE FROM products;
        DELETE FROM product_categories;
        DELETE FROM leather_categories;
        DELETE FROM leather_types;
        DELETE FROM leather_colours;
        DELETE FROM item_colours;
        DELETE FROM stores;
      `);
      seedCategories('product_categories', ['CHAIR', 'BED', '3 SEATER RECLINER SOFA', 'STUDY TABLE', 'SIDE TABLE']);
      seedCategories('leather_categories', ['LEATHER', 'FABRIC', 'NA', 'WOODEN']);
      seedCategories('leather_types', ['FULL LEATHER', 'HALF LEATHER', 'FABRIC', 'NA', 'PU', 'PVC LEATHER']);
      seedCategories('leather_colours', ['M5658', 'M5652', 'M9815', 'M5661/BLUE', 'W767090']);
      seedCategories('item_colours', ['TAN', 'LIGHT GREY', 'BROWN', 'BLUE', 'DARK GREEN']);
      seedStores();
      res.json({ success: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // API Error Handler
  app.use("/api/*", (req, res) => {
    res.status(404).json({ error: "API endpoint not found" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve("dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
