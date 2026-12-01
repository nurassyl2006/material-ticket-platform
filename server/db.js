import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { SEED_TICKETS } from './seedTickets.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure data directory exists
const dataDir = path.resolve(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.resolve(dataDir, 'platform.db');
const db = new Database(dbPath);

// Enable WAL mode for high concurrency & better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

// Cryptographic Password Hashing & Verification Utilities
export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  if (!password) throw new Error('Password is required for hashing');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, storedHash) {
  if (!password || !salt || !storedHash) return false;
  try {
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const hashBuf = Buffer.from(hash, 'hex');
    const storedBuf = Buffer.from(storedHash, 'hex');
    if (hashBuf.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(hashBuf, storedBuf);
  } catch (e) {
    return false;
  }
}

// 1. Initial schema definition
db.exec(`
  -- Tickets Table
  CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    department TEXT DEFAULT 'other',
    itemTitle TEXT NOT NULL,
    subcategory TEXT DEFAULT '',
    category TEXT DEFAULT 'other',
    quantity REAL DEFAULT 1,
    unit TEXT DEFAULT 'pcs',
    urgency TEXT DEFAULT 'medium',
    roomNumber TEXT DEFAULT '',
    moveDetails TEXT DEFAULT NULL,
    description TEXT DEFAULT '',
    photos TEXT DEFAULT '[]',
    completionPhotos TEXT DEFAULT '[]',
    isReturnable INTEGER DEFAULT 0,
    returnStatus TEXT DEFAULT 'none',
    borrowedAt TEXT DEFAULT NULL,
    returnedAt TEXT DEFAULT NULL,
    returnConfirmedAt TEXT DEFAULT NULL,
    returnConfirmedBy TEXT DEFAULT NULL,
    teacherName TEXT DEFAULT '',
    teacherPhone TEXT DEFAULT '',
    createdById TEXT DEFAULT NULL,
    createdByRole TEXT DEFAULT NULL,
    status TEXT DEFAULT 'pending',
    assignedWorker TEXT DEFAULT NULL,
    assignedRole TEXT DEFAULT NULL,
    handledAction TEXT DEFAULT NULL,
    declineReason TEXT DEFAULT '',
    declinedBy TEXT DEFAULT NULL,
    declinedAt TEXT DEFAULT NULL,
    purchaseCost REAL DEFAULT 0,
    supplier TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);
  CREATE INDEX IF NOT EXISTS idx_tickets_createdAt ON tickets(createdAt);
  CREATE INDEX IF NOT EXISTS idx_tickets_department ON tickets(department);

  -- Storage List of Goods (Inventory) Table
  CREATE TABLE IF NOT EXISTS inventory (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT DEFAULT 'stationary',
    quantity REAL DEFAULT 0,
    unit TEXT DEFAULT 'pcs',
    minLevel REAL DEFAULT 5,
    location TEXT DEFAULT '',
    photos TEXT DEFAULT '[]',
    isReturnable INTEGER DEFAULT 0,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_inventory_name ON inventory(name);
  CREATE INDEX IF NOT EXISTS idx_inventory_category ON inventory(category);

  -- Users Table
  CREATE TABLE IF NOT EXISTS users (
    roleKey TEXT PRIMARY KEY,
    id TEXT NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    department TEXT DEFAULT '',
    email TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    avatar TEXT DEFAULT '',
    passwordHash TEXT DEFAULT '',
    salt TEXT DEFAULT '',
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );

  -- Sessions Table for Authentication Tokens
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    roleKey TEXT NOT NULL,
    createdAt TEXT NOT NULL,
    expiresAt TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);

  -- Notifications Table
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    recipientName TEXT NOT NULL,
    ticketId TEXT DEFAULT '',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'info',
    read INTEGER DEFAULT 0,
    createdAt TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications(recipientName);
  CREATE INDEX IF NOT EXISTS idx_notifications_createdAt ON notifications(createdAt);

  -- Key-Value Settings Table
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

// Migration: Ensure passwordHash & salt columns exist on existing databases
try {
  const userColumns = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
  if (!userColumns.includes('passwordHash')) {
    db.prepare("ALTER TABLE users ADD COLUMN passwordHash TEXT DEFAULT ''").run();
  }
  if (!userColumns.includes('salt')) {
    db.prepare("ALTER TABLE users ADD COLUMN salt TEXT DEFAULT ''").run();
  }
} catch {
  // Column check warning
}

// Migration: Ensure createdById & createdByRole columns exist on tickets
try {
  const ticketColumns = db.prepare("PRAGMA table_info(tickets)").all().map(c => c.name);
  if (!ticketColumns.includes('createdById')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN createdById TEXT DEFAULT NULL").run();
  }
  if (!ticketColumns.includes('createdByRole')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN createdByRole TEXT DEFAULT NULL").run();
  }
  db.prepare("CREATE INDEX IF NOT EXISTS idx_tickets_createdById ON tickets(createdById)").run();
  db.prepare("CREATE INDEX IF NOT EXISTS idx_tickets_department ON tickets(department)").run();
  db.prepare("CREATE INDEX IF NOT EXISTS idx_users_id ON users(id)").run();
  db.prepare("CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)").run();
} catch {
  // Index/column migration check
}

// Migration: Ensure return columns exist on tickets
try {
  const ticketColumns = db.prepare("PRAGMA table_info(tickets)").all().map(c => c.name);
  if (!ticketColumns.includes('isReturnable')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN isReturnable INTEGER DEFAULT 0").run();
  }
  if (!ticketColumns.includes('returnStatus')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN returnStatus TEXT DEFAULT 'none'").run();
  }
  if (!ticketColumns.includes('borrowedAt')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN borrowedAt TEXT DEFAULT NULL").run();
  }
  if (!ticketColumns.includes('returnedAt')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN returnedAt TEXT DEFAULT NULL").run();
  }
  if (!ticketColumns.includes('returnConfirmedAt')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN returnConfirmedAt TEXT DEFAULT NULL").run();
  }
  if (!ticketColumns.includes('returnConfirmedBy')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN returnConfirmedBy TEXT DEFAULT NULL").run();
  }
  db.prepare("CREATE INDEX IF NOT EXISTS idx_tickets_returnStatus ON tickets(returnStatus)").run();
} catch (err) {
  // Ticket return columns check
}

// Migration: Ensure declineReason, declinedBy, and declinedAt columns exist on tickets
try {
  const ticketColumns = db.prepare("PRAGMA table_info(tickets)").all().map(c => c.name);
  if (!ticketColumns.includes('declineReason')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN declineReason TEXT DEFAULT ''").run();
  }
  if (!ticketColumns.includes('declinedBy')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN declinedBy TEXT DEFAULT NULL").run();
  }
  if (!ticketColumns.includes('declinedAt')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN declinedAt TEXT DEFAULT NULL").run();
  }
  if (!ticketColumns.includes('completedAt')) {
    db.prepare("ALTER TABLE tickets ADD COLUMN completedAt TEXT DEFAULT NULL").run();
  }
  db.prepare("CREATE INDEX IF NOT EXISTS idx_tickets_completedAt ON tickets(completedAt)").run();
} catch (err) {
  // Decline and completed columns check
}

// Migration: Ensure isReturnable and photos columns exist on inventory table
try {
  const invColumns = db.prepare("PRAGMA table_info(inventory)").all().map(c => c.name);
  if (!invColumns.includes('photos')) {
    db.prepare("ALTER TABLE inventory ADD COLUMN photos TEXT DEFAULT '[]'").run();
  }
  if (!invColumns.includes('isReturnable')) {
    db.prepare("ALTER TABLE inventory ADD COLUMN isReturnable INTEGER DEFAULT 0").run();
  }
} catch (err) {
  // Inventory columns check
}

// Default initial inventory items, divided into standard categories
const defaultInventory = [
  // --- Stationary (Канцелярия - выдача учителям насовсем / расходные) ---
  {
    id: "inv-1",
    name: "Whiteboard Markers Set (Red/Blue/Black)",
    category: "stationary",
    quantity: 45,
    unit: "box",
    minLevel: 10,
    location: "Storage Cabinet 102 - Shelf A",
    isReturnable: 0
  },
  {
    id: "inv-2",
    name: "A4 Printing Paper (80gsm)",
    category: "stationary",
    quantity: 18,
    unit: "pack",
    minLevel: 25,
    location: "Storage Cabinet 102 - Shelf B",
    isReturnable: 0
  },
  {
    id: "inv-s3",
    name: "Clear Document Folders & Sheet Protectors",
    category: "stationary",
    quantity: 35,
    unit: "pack",
    minLevel: 10,
    location: "Storage Cabinet 102 - Shelf C",
    isReturnable: 0
  },
  {
    id: "inv-s5",
    name: "Adhesive Sticky Notes 76x76mm (Neon Set)",
    category: "stationary",
    quantity: 60,
    unit: "pad",
    minLevel: 15,
    location: "Storage Cabinet 103 - Shelf B",
    isReturnable: 0
  },

  // --- Temporary Lesson Equipment & Tools (Временная выдача на 1-2 урока / С возвратом) ---
  {
    id: "inv-s4",
    name: "Heavy-Duty Desktop Stapler & 24/6 Staples Kit",
    category: "stationary_loan",
    quantity: 14,
    unit: "set",
    minLevel: 4,
    location: "Storage Cabinet 103 - Shelf A",
    isReturnable: 1
  },
  {
    id: "inv-s-clicker",
    name: "Wireless Presentation Clicker & Laser Pointer",
    category: "stationary_loan",
    quantity: 8,
    unit: "pcs",
    minLevel: 2,
    location: "Storage Cabinet 103 - Shelf A",
    isReturnable: 1
  },
  {
    id: "inv-s-calc",
    name: "Scientific Calculators Class Set (Casio fx-82)",
    category: "stationary_loan",
    quantity: 30,
    unit: "pcs",
    minLevel: 5,
    location: "Storage Cabinet 103 - Shelf C",
    isReturnable: 1
  },
  {
    id: "inv-s-punch",
    name: "Heavy-Duty 2-Hole Desktop Paper Puncher",
    category: "stationary_loan",
    quantity: 10,
    unit: "pcs",
    minLevel: 2,
    location: "Storage Cabinet 103 - Shelf A",
    isReturnable: 1
  },
  {
    id: "inv-s-timer",
    name: "Classroom Digital Lesson Timer & Stopwatch",
    category: "stationary_loan",
    quantity: 12,
    unit: "pcs",
    minLevel: 3,
    location: "Storage Cabinet 103 - Shelf B",
    isReturnable: 1
  },
  {
    id: "inv-s-globe",
    name: "Demonstration Magnetic Globe & Map Pointer",
    category: "stationary_loan",
    quantity: 4,
    unit: "set",
    minLevel: 1,
    location: "Storage Cabinet 103 - Shelf D",
    isReturnable: 1
  },

  // --- Marketing (Маркетинг, PR и полиграфия) ---
  {
    id: "inv-m1",
    name: "School Roll-Up Banners (Open Day & Admissions)",
    category: "marketing",
    quantity: 4,
    unit: "pcs",
    minLevel: 2,
    location: "Marketing Storage Room B-1"
  },
  {
    id: "inv-m2",
    name: "Branded Welcome Tote Bags & Swag Sets",
    category: "marketing",
    quantity: 120,
    unit: "pcs",
    minLevel: 20,
    location: "Marketing Storage Room B-2"
  },
  {
    id: "inv-m3",
    name: "School Information Brochures & Prospectuses 2026/2027",
    category: "marketing",
    quantity: 350,
    unit: "pcs",
    minLevel: 50,
    location: "Marketing Storage Room B-2"
  },
  {
    id: "inv-m4",
    name: "Event Participant Badges & Branded Lanyards",
    category: "marketing",
    quantity: 200,
    unit: "pcs",
    minLevel: 30,
    location: "Marketing Storage Room B-1"
  },
  {
    id: "inv-m5",
    name: "Promotional Branded Metal Pens with School Logo",
    category: "marketing",
    quantity: 150,
    unit: "pcs",
    minLevel: 25,
    location: "Marketing Storage Room B-3"
  },
  {
    id: "inv-m6",
    name: "Official School Photo Backdrop & Press Wall (3x2.5m)",
    category: "marketing",
    quantity: 2,
    unit: "set",
    minLevel: 1,
    location: "Marketing Storage Room B-4"
  },

  // --- Furniture (Мебель и парты) ---
  {
    id: "inv-4",
    name: "Ergonomic Student Chairs (Blue)",
    category: "furniture",
    quantity: 24,
    unit: "pcs",
    minLevel: 10,
    location: "Facilities Warehouse Block B"
  },
  {
    id: "inv-5",
    name: "Adjustable Student Desks (Wood/Steel)",
    category: "furniture",
    quantity: 15,
    unit: "pcs",
    minLevel: 8,
    location: "Facilities Warehouse Block B"
  },
  {
    id: "inv-6",
    name: "Heavy-Duty Furniture Dolly & Moving Straps",
    category: "furniture",
    quantity: 3,
    unit: "set",
    minLevel: 2,
    location: "Facilities Workshop 105"
  },
  {
    id: "inv-f4",
    name: "Teacher Presentation Lectern / Mobile Podium",
    category: "furniture",
    quantity: 2,
    unit: "pcs",
    minLevel: 1,
    location: "Facilities Warehouse Block A"
  },
  {
    id: "inv-f5",
    name: "Mobile Magnetic Whiteboard on Wheels (120x90cm)",
    category: "furniture",
    quantity: 5,
    unit: "pcs",
    minLevel: 2,
    location: "Facilities Warehouse Block A"
  },

  // --- Electronics & IT (Электроника и IT) ---
  {
    id: "inv-3",
    name: "HDMI to VGA & DisplayPort Adapter Kit",
    category: "electronics",
    quantity: 8,
    unit: "pcs",
    minLevel: 5,
    location: "IT Server Room 204"
  },
  {
    id: "inv-e2",
    name: "USB-C Multi-Port Hub (HDMI, USB 3.0, Ethernet)",
    category: "electronics",
    quantity: 10,
    unit: "pcs",
    minLevel: 4,
    location: "IT Server Room 204"
  },
  {
    id: "inv-e3",
    name: "Wireless Presentation Clicker with Laser Pointer",
    category: "electronics",
    quantity: 6,
    unit: "pcs",
    minLevel: 2,
    location: "IT Server Room 204"
  },

  // --- Cleaning & Hygiene (Хозтовары и чистящие средства) ---
  {
    id: "inv-7",
    name: "Disinfectant Surface Sanitizing Wipes",
    category: "cleaning",
    quantity: 4,
    unit: "pack",
    minLevel: 10,
    location: "Cleaning Depot Basement"
  },
  {
    id: "inv-c2",
    name: "Heavy-Duty Waste Bags 120L (Roll of 25)",
    category: "cleaning",
    quantity: 25,
    unit: "roll",
    minLevel: 8,
    location: "Cleaning Depot Basement"
  },
  {
    id: "inv-c3",
    name: "Antibacterial Liquid Soap Refill (5L)",
    category: "cleaning",
    quantity: 8,
    unit: "canister",
    minLevel: 3,
    location: "Cleaning Depot Basement"
  },

  // --- Lab & Science (Лабораторные реактивы и посуда) ---
  {
    id: "inv-8",
    name: "Chemistry Lab Test Tubes Set",
    category: "lab",
    quantity: 12,
    unit: "set",
    minLevel: 5,
    location: "Science Lab Storage 301"
  },
  {
    id: "inv-l2",
    name: "Student Protective Safety Goggles",
    category: "lab",
    quantity: 30,
    unit: "pcs",
    minLevel: 10,
    location: "Science Lab Storage 301"
  },

  // --- Electrical (Электрика и освещение) ---
  {
    id: "inv-9",
    name: "LED Ceiling Panel 36W (600x600)",
    category: "electrical",
    quantity: 14,
    unit: "pcs",
    minLevel: 4,
    location: "Engineering Workshop 106 - Shelf A"
  },
  {
    id: "inv-11",
    name: "Heavy Duty Grounded Wall Sockets (16A 250V)",
    category: "electrical",
    quantity: 20,
    unit: "pcs",
    minLevel: 5,
    location: "Engineering Workshop 106 - Shelf C"
  },

  // --- HVAC & Climate (Кондиционеры и вентиляция) ---
  {
    id: "inv-10",
    name: "Split AC Washable Air Filters & Drain Hose Kit",
    category: "hvac",
    quantity: 6,
    unit: "set",
    minLevel: 2,
    location: "Engineering Workshop 106 - Shelf B"
  }
];

// Auto-seed initial inventory if empty or add missing standard items (migration)
const invCount = db.prepare('SELECT COUNT(*) as count FROM inventory').get().count;
if (invCount === 0) {
  const insertInv = db.prepare(`
    INSERT INTO inventory (id, name, category, quantity, unit, minLevel, location, photos, isReturnable, createdAt, updatedAt)
    VALUES (@id, @name, @category, @quantity, @unit, @minLevel, @location, @photos, @isReturnable, @createdAt, @updatedAt)
  `);
  const now = new Date().toISOString();
  const insertMany = db.transaction((items) => {
    for (const item of items) {
      insertInv.run({
        ...item,
        photos: Array.isArray(item.photos) ? JSON.stringify(item.photos) : (typeof item.photos === 'string' ? item.photos : '[]'),
        isReturnable: item.isReturnable ? 1 : 0,
        createdAt: now,
        updatedAt: now
      });
    }
  });
  insertMany(defaultInventory);
} else {
  // Migration: Ensure newly added categories (like marketing, stationary_loan & furniture) exist
  try {
    const insertOrIgnoreInv = db.prepare(`
      INSERT OR IGNORE INTO inventory (id, name, category, quantity, unit, minLevel, location, photos, isReturnable, createdAt, updatedAt)
      VALUES (@id, @name, @category, @quantity, @unit, @minLevel, @location, @photos, @isReturnable, @createdAt, @updatedAt)
    `);
    const now = new Date().toISOString();
    db.transaction((items) => {
      for (const item of items) {
        insertOrIgnoreInv.run({
          ...item,
          photos: Array.isArray(item.photos) ? JSON.stringify(item.photos) : (typeof item.photos === 'string' ? item.photos : '[]'),
          isReturnable: item.isReturnable ? 1 : 0,
          createdAt: now,
          updatedAt: now
        });
      }
    })(defaultInventory);

    // Sanitize any empty category fields
    db.prepare("UPDATE inventory SET category = 'other' WHERE category IS NULL OR category = ''").run();
  } catch (err) {
    console.error('Inventory category migration error:', err.message);
  }
}

// Default passwords for staff roles (memorable, role-based standard credentials)
export const DEFAULT_PASSWORDS = {
  teacher: "teacher123",
  it_support: "it123",
  cleaning_head: "clean123",
  cleaning: "clean123",
  storage_manager: "storage123",
  stationary_manager: "stationary123",
  facilities_manager: "facilities123",
  director: "admin123",
  engineer: "engineer123",
  head_engineer: "engineer123",
  finance: "finance123",
  accountant: "finance123"
};

// Full Ardingly School Staff & Faculty Roster
// Restored Original School Accounts & Registered Staff
export const FULL_STAFF_ROSTER = [
  // --- School Directorate ---
  {
    roleKey: "director",
    id: "usr-dir1",
    name: "Balkan Kassimov",
    role: "director",
    department: "School Operations & Directorate",
    email: "b.kassimov@ardingly.edu.kz",
    phone: "+77019247106",
    avatar: "",
    password: "admin123"
  },
  {
    roleKey: "usr-1791719241425-94",
    id: "usr-1791719241425-94",
    name: "Nurassyl",
    role: "director",
    department: "School Operations & Directorate",
    email: "maratov2.2006@gmail.com",
    phone: "+7 777 000 0001",
    avatar: "",
    password: "facilities123",
    salt: "f61d2b3959cdebb95a31f8a9fdd7f8ce",
    passwordHash: "c1bb590feb0ded08d1f577e63d67504beaba95a2ad9d6b280113399529282a73c3a152014f9ebc8c9b42b55a847490d5fd691982f8063b6ef7abfd8f0ee9c896"
  },
  {
    roleKey: "usr-fm1",
    id: "usr-fm1",
    name: "Nurassyl Maratov",
    role: "director",
    department: "School Operations & Directorate",
    email: "n.maratov@ardingly.edu.kz",
    phone: "+7 777 000 0001",
    avatar: "",
    password: "facilities123"
  },

  // --- Operations & Maintenance Staff ---
  {
    roleKey: "engineer",
    id: "usr-eng1",
    name: "Василий (Head of Engineering)",
    role: "engineer",
    department: "Engineering, Electrical & HVAC Utilities",
    email: "engineer@school.edu",
    phone: "+7 777 000 0003",
    avatar: "",
    password: "engineer123"
  },
  {
    roleKey: "storage_manager",
    id: "usr-w1",
    name: "Storage Manager",
    role: "storage_manager",
    department: "General Warehouse & Supplies Management",
    email: "storage@school.edu",
    phone: "+7 777 000 0002",
    avatar: "",
    password: "storage123"
  },
  {
    roleKey: "stationary_manager",
    id: "usr-stat1",
    name: "Stationery Manager",
    role: "stationary_manager",
    department: "Stationery & Classroom Supplies",
    email: "stationary@school.edu",
    phone: "+7 777 000 0009",
    avatar: "",
    password: "stationary123"
  },

  // --- Two Warehouse / Storage Workers ---
  {
    roleKey: "usr-1792032287377-880",
    id: "usr-1792032287377-880",
    name: "Worker A",
    role: "storage_manager",
    department: "Warehouse & Supplies Management",
    email: "workera",
    phone: "",
    avatar: "",
    password: "school123"
  },
  {
    roleKey: "usr-w2",
    id: "usr-w2",
    name: "Worker B",
    role: "storage_manager",
    department: "Warehouse & Supplies Management",
    email: "workerb",
    phone: "",
    avatar: "",
    password: "school123"
  },

  // --- Cleaning Management & Staff ---
  {
    roleKey: "cleaning_head",
    id: "usr-cl-head",
    name: "Акилова Айнур (Head of Cleaning)",
    role: "cleaning_head",
    department: "Campus Hygiene & Sanitization",
    email: "cleaning.head@school.edu",
    phone: "+7 777 000 0008",
    avatar: "",
    password: "clean123"
  },
  {
    roleKey: "cleaning",
    id: "usr-cl1",
    name: "Cleaner 1",
    role: "cleaning",
    department: "Campus Hygiene & Sanitization",
    email: "cleaning1",
    phone: "+7 777 000 0005",
    avatar: "",
    password: "clean123"
  },
  {
    roleKey: "usr-cl2",
    id: "usr-cl2",
    name: "Cleaner 2",
    role: "cleaning",
    department: "Campus Hygiene & Sanitization",
    email: "cleaning2",
    phone: "+7 777 000 0007",
    avatar: "",
    password: "clean123"
  },

  // --- Support & Administration ---
  {
    roleKey: "it_support",
    id: "usr-it1",
    name: "IT Support",
    role: "it_support",
    department: "Information Technology Support",
    email: "it.support@school.edu",
    phone: "+7 777 000 0004",
    avatar: "",
    password: "it123"
  },
  {
    roleKey: "finance",
    id: "usr-fin1",
    name: "Head of Finance",
    role: "finance",
    department: "Financial Planning & Accounting",
    email: "finance@school.edu",
    phone: "+7 777 000 0006",
    avatar: "",
    password: "finance123"
  },
  {
    roleKey: "teacher",
    id: "usr-t1",
    name: "Teacher",
    role: "teacher",
    department: "Mathematics & STEM",
    email: "teacher@school.edu",
    phone: "",
    avatar: "",
    password: "teacher123"
  },

  // --- Real School Teachers & Ticket Requesters ---
  {
    roleKey: "usr-1793612255054-857",
    id: "usr-1793612255054-857",
    name: "David Paget",
    role: "teacher",
    department: "Primary (Year 3)",
    email: "d.paget@ardingly.edu.kz",
    phone: "+7 701 555 0103",
    avatar: "",
    password: "teacher123"
  },
  {
    roleKey: "usr-1792638241130-87",
    id: "usr-1792638241130-87",
    name: "Nurgul Khairullayeva",
    role: "teacher",
    department: "Primary Education (Year 1A)",
    email: "nurgul@school.edu",
    phone: "",
    avatar: "",
    password: "teacher123"
  },
  {
    roleKey: "usr-1793159365009-623",
    id: "usr-1793159365009-623",
    name: "Mariyam Kamedenova",
    role: "teacher",
    department: "Primary Education",
    email: "m.kamedenova@ardingly.edu.kz",
    phone: "",
    avatar: "",
    password: "teacher123"
  },
  {
    roleKey: "usr-1793162043013-903",
    id: "usr-1793162043013-903",
    name: "Aigul Iskakova",
    role: "teacher",
    department: "Primary Education",
    email: "aigul@school.edu",
    phone: "+77714404301",
    avatar: "",
    password: "teacher123"
  },
  {
    roleKey: "usr-1792640890655-735",
    id: "usr-1792640890655-735",
    name: "Sharon Makepeace",
    role: "teacher",
    department: "Primary Faculty",
    email: "sharon.makepeace@ardingly.edu.kz",
    phone: "",
    avatar: "",
    password: "teacher123"
  },
  {
    roleKey: "usr-1792469714288-971",
    id: "usr-1792469714288-971",
    name: "Arailym Mukanova",
    role: "teacher",
    department: "Primary Education",
    email: "arailym@school.edu",
    phone: "",
    avatar: "",
    password: "teacher123"
  },

  // --- Previously Registered Old Accounts ---
  {
    roleKey: "usr-1791881054750-615",
    id: "usr-1791881054750-615",
    name: "Teacher One",
    role: "teacher",
    department: "STEM",
    email: "teacher1",
    phone: "",
    avatar: "",
    password: "teacher123"
  },
  {
    roleKey: "usr-1791947555566-199",
    id: "usr-1791947555566-199",
    name: "Director Test",
    role: "teacher",
    department: "Directorate",
    email: "director@school.edu",
    phone: "",
    avatar: "",
    password: "school123"
  },
  {
    roleKey: "usr-1792031697971-923",
    id: "usr-1792031697971-923",
    name: "Teacher Two",
    role: "teacher",
    department: "IT",
    email: "teacher2",
    phone: "",
    avatar: "",
    password: "teacher123"
  },
  {
    roleKey: "usr-1792031905699-24",
    id: "usr-1792031905699-24",
    name: "Teacher Three",
    role: "teacher",
    department: "STEM",
    email: "teacher3@school.edu",
    phone: "",
    avatar: "",
    password: "teacher123"
  },
  {
    roleKey: "usr-1792151977170-319",
    id: "usr-1792151977170-319",
    name: "Director Admin",
    role: "teacher",
    department: "Management",
    email: "director4@school.edu",
    phone: "",
    avatar: "",
    password: "school123"
  }
];

// Synchronize complete staff roster into SQLite database without destroying existing custom data
export function syncFullStaffRoster() {
  const now = new Date().toISOString();

  // Note: Never delete registered user accounts on startup
  
  const insertUser = db.prepare(`
    INSERT INTO users (roleKey, id, name, role, department, email, phone, avatar, passwordHash, salt, createdAt, updatedAt)
    VALUES (@roleKey, @id, @name, @role, @department, @email, @phone, @avatar, @passwordHash, @salt, @createdAt, @updatedAt)
  `);

  const updatePwd = db.prepare(`
    UPDATE users 
    SET passwordHash = @passwordHash, salt = @salt, updatedAt = @updatedAt
    WHERE id = @id
  `);

  const runTx = db.transaction(() => {
    for (const staff of FULL_STAFF_ROSTER) {
      // Find matching user by email, id, or roleKey
      const existing = db.prepare(`
        SELECT * FROM users 
        WHERE id = ? OR roleKey = ? OR LOWER(email) = LOWER(?)
      `).get(staff.id, staff.roleKey, staff.email);

      const rawPassword = staff.password || DEFAULT_PASSWORDS[staff.role] || 'school123';

      if (!existing) {
        let salt = staff.salt;
        let hash = staff.passwordHash;
        if (!salt || !hash) {
          const res = hashPassword(rawPassword);
          salt = res.salt;
          hash = res.hash;
        }
        insertUser.run({
          roleKey: staff.roleKey,
          id: staff.id,
          name: staff.name,
          role: staff.role,
          department: staff.department,
          email: staff.email,
          phone: staff.phone || '',
          avatar: staff.avatar || '',
          passwordHash: hash,
          salt,
          createdAt: now,
          updatedAt: now
        });
      } else {
        // Upgrade legacy generic placeholders to real personnel
        if (existing.id === 'usr-dir1' && (existing.name === 'Director' || existing.email === 'director@school.edu')) {
          db.prepare(`
            UPDATE users 
            SET name = 'Balkan Kassimov', email = 'b.kassimov@ardingly.edu.kz', department = 'School Operations & Directorate', updatedAt = ?
            WHERE id = 'usr-dir1'
          `).run(now);
        }
        if (existing.id === 'usr-fm1' || existing.id === 'usr-1791719241425-94' || existing.email === 'maratov2.2006@gmail.com' || existing.email === 'n.maratov@ardingly.edu.kz') {
          db.prepare(`
            UPDATE users 
            SET role = 'director', department = 'School Operations & Directorate', updatedAt = ?
            WHERE id = ?
          `).run(now, existing.id);
        }
        if (existing.id === 'usr-eng1') {
          const isEngValid = verifyPassword('engineer123', existing.salt, existing.passwordHash);
          if (!isEngValid) {
            const res = hashPassword('engineer123');
            db.prepare(`
              UPDATE users 
              SET name = 'Василий (Head of Engineering)', role = 'engineer', department = 'Engineering, Electrical & HVAC Utilities', email = 'engineer@school.edu', passwordHash = ?, salt = ?, updatedAt = ?
              WHERE id = 'usr-eng1'
            `).run(res.hash, res.salt, now);
          } else {
            db.prepare(`
              UPDATE users 
              SET name = 'Василий (Head of Engineering)', role = 'engineer', department = 'Engineering, Electrical & HVAC Utilities', email = 'engineer@school.edu', updatedAt = ?
              WHERE id = 'usr-eng1'
            `).run(now);
          }
        }
        if (existing.id === 'usr-cl-head' || existing.email === 'cleaning.head@school.edu') {
          const isClHeadValid = verifyPassword('clean123', existing.salt, existing.passwordHash);
          if (!isClHeadValid) {
            const res = hashPassword('clean123');
            db.prepare(`
              UPDATE users 
              SET name = 'Акилова Айнур (Head of Cleaning)', role = 'cleaning_head', roleKey = 'cleaning_head', department = 'Campus Hygiene & Sanitization', email = 'cleaning.head@school.edu', passwordHash = ?, salt = ?, updatedAt = ?
              WHERE id = ?
            `).run(res.hash, res.salt, now, existing.id);
          } else {
            db.prepare(`
              UPDATE users 
              SET name = 'Акилова Айнур (Head of Cleaning)', role = 'cleaning_head', roleKey = 'cleaning_head', department = 'Campus Hygiene & Sanitization', email = 'cleaning.head@school.edu', updatedAt = ?
              WHERE id = ?
            `).run(now, existing.id);
          }
        }
        if (existing.id === 'usr-cl1') {
          const isCl1Valid = verifyPassword('clean123', existing.salt, existing.passwordHash);
          if (!isCl1Valid) {
            const res = hashPassword('clean123');
            db.prepare(`
              UPDATE users 
              SET name = 'Cleaner 1', email = 'cleaning1', role = 'cleaning', department = 'Campus Hygiene & Sanitization', passwordHash = ?, salt = ?, updatedAt = ?
              WHERE id = 'usr-cl1'
            `).run(res.hash, res.salt, now);
          } else {
            db.prepare(`
              UPDATE users 
              SET name = 'Cleaner 1', email = 'cleaning1', role = 'cleaning', department = 'Campus Hygiene & Sanitization', updatedAt = ?
              WHERE id = 'usr-cl1'
            `).run(now);
          }
        }
        if (existing.id === 'usr-cl2') {
          const isCl2Valid = verifyPassword('clean123', existing.salt, existing.passwordHash);
          if (!isCl2Valid) {
            const res = hashPassword('clean123');
            db.prepare(`
              UPDATE users 
              SET name = 'Cleaner 2', email = 'cleaning2', role = 'cleaning', department = 'Campus Hygiene & Sanitization', passwordHash = ?, salt = ?, updatedAt = ?
              WHERE id = 'usr-cl2'
            `).run(res.hash, res.salt, now);
          }
        }
        if (existing.id === 'usr-1792032287377-880') {
          const isWaValid = verifyPassword('school123', existing.salt, existing.passwordHash) ||
                            verifyPassword('storage123', existing.salt, existing.passwordHash);
          if (!isWaValid) {
            const res = hashPassword('school123');
            db.prepare(`
              UPDATE users 
              SET name = 'Worker A', role = 'storage_manager', department = 'Warehouse & Supplies Management', email = 'workera', passwordHash = ?, salt = ?, updatedAt = ?
              WHERE id = 'usr-1792032287377-880'
            `).run(res.hash, res.salt, now);
          } else {
            db.prepare(`
              UPDATE users 
              SET name = 'Worker A', role = 'storage_manager', department = 'Warehouse & Supplies Management', email = 'workera', updatedAt = ?
              WHERE id = 'usr-1792032287377-880'
            `).run(now);
          }
        }
        if (existing.id === 'usr-w2') {
          const isWbValid = verifyPassword('school123', existing.salt, existing.passwordHash) ||
                            verifyPassword('storage123', existing.salt, existing.passwordHash);
          if (!isWbValid) {
            const res = hashPassword('school123');
            db.prepare(`
              UPDATE users 
              SET name = 'Worker B', role = 'storage_manager', department = 'Warehouse & Supplies Management', email = 'workerb', passwordHash = ?, salt = ?, updatedAt = ?
              WHERE id = 'usr-w2'
            `).run(res.hash, res.salt, now);
          }
        }

        // If user is missing department and staff has one, update department
        if ((!existing.department || existing.department === 'General Staff') && staff.department) {
          db.prepare(`UPDATE users SET department = ? WHERE id = ?`).run(staff.department, existing.id);
        }

        // ONLY populate passwordHash/salt if existing user does NOT have one (DO NOT overwrite existing user passwords!)
        if (!existing.passwordHash || !existing.salt) {
          let salt = staff.salt;
          let hash = staff.passwordHash;
          if (!salt || !hash) {
            const res = hashPassword(rawPassword);
            salt = res.salt;
            hash = res.hash;
          }
          updatePwd.run({
            id: existing.id,
            passwordHash: hash,
            salt,
            updatedAt: now
          });
        }
      }
    }
  });

  try {
    runTx();
  } catch (err) {
    console.error('Staff roster synchronization error:', err.message);
  }
}

// Run initial staff synchronization on module load
syncFullStaffRoster();

// Synchronize preserved school tickets if missing
export function syncSeedTickets() {
  try {
    const count = db.prepare('SELECT COUNT(*) as count FROM tickets').get().count;
    if (count < SEED_TICKETS.length) {
      const insertTicket = db.prepare(`
        INSERT OR IGNORE INTO tickets (
          id, department, itemTitle, subcategory, category, quantity, unit, urgency, roomNumber,
          moveDetails, description, photos, completionPhotos,
          isReturnable, returnStatus, borrowedAt, returnedAt, returnConfirmedAt, returnConfirmedBy,
          teacherName, teacherPhone,
          createdById, createdByRole,
          status, assignedWorker, assignedRole, handledAction, purchaseCost, supplier, notes,
          createdAt, updatedAt, completedAt, declineReason, declinedBy, declinedAt
        ) VALUES (
          @id, @department, @itemTitle, @subcategory, @category, @quantity, @unit, @urgency, @roomNumber,
          @moveDetails, @description, @photos, @completionPhotos,
          @isReturnable, @returnStatus, @borrowedAt, @returnedAt, @returnConfirmedAt, @returnConfirmedBy,
          @teacherName, @teacherPhone,
          @createdById, @createdByRole,
          @status, @assignedWorker, @assignedRole, @handledAction, @purchaseCost, @supplier, @notes,
          @createdAt, @updatedAt, @completedAt, @declineReason, @declinedBy, @declinedAt
        )
      `);

      const runTx = db.transaction(() => {
        for (const t of SEED_TICKETS) {
          insertTicket.run({
            ...t,
            photos: Array.isArray(t.photos) ? JSON.stringify(t.photos) : (typeof t.photos === 'string' ? t.photos : '[]'),
            completionPhotos: Array.isArray(t.completionPhotos) ? JSON.stringify(t.completionPhotos) : (typeof t.completionPhotos === 'string' ? t.completionPhotos : '[]'),
            moveDetails: t.moveDetails ? (typeof t.moveDetails === 'object' ? JSON.stringify(t.moveDetails) : t.moveDetails) : null,
            isReturnable: t.isReturnable ? 1 : 0,
            purchaseCost: Number(t.purchaseCost) || 0,
            quantity: Number(t.quantity) || 1
          });
        }
      });

      runTx();
    }
  } catch (err) {
    console.error('Seed tickets synchronization error:', err.message);
  }
}

// Ensure preserved school tickets are present on module load
syncSeedTickets();

// Migration: Divide stationery tickets out of general 'storage' department into 'stationary'
export function migrateStationeryTickets() {
  try {
    const candidates = db.prepare(`
      SELECT id, department, category, itemTitle, subcategory
      FROM tickets
      WHERE department IN ('storage', 'Склад', 'Склад (Заказ в кабинет)', 'Warehouse & Supplies')
    `).all();

    const nonStationeryCategories = new Set(['furniture', 'electronics', 'marketing', 'cleaning', 'hvac', 'lab', 'electrical']);
    const stationeryKeywords = [
      'a4', 'paper', 'marker', 'eraser', 'stationery', 'stationary', 'folder', 'sheet protector',
      'notebook', 'notepad', 'sticky note', 'stapler', 'puncher', 'clicker', 'calculator',
      'chalk', 'batteries', 'battery', 'toner', 'cartridge', 'pencil', 'clips', 'ruler', 'glue', 'scissors',
      'бумага', 'маркер', 'губка', 'канцеляр', 'тетрад', 'блокнот', 'файл', 'папк', 'батарейк',
      'мел', 'картридж', 'кликер', 'указка', 'степлер', 'дырокол', 'калькулятор', 'глобус',
      'секундомер', 'таймер', 'удлинитель', 'қағаз', 'кеңсе', 'дәптер', 'батарея'
    ];

    const updateStmt = db.prepare(`UPDATE tickets SET department = 'stationary' WHERE id = ?`);
    const runTx = db.transaction(() => {
      for (const row of candidates) {
        const cat = String(row.category || '').toLowerCase();
        if (cat === 'stationary' || cat === 'stationary_loan') {
          updateStmt.run(row.id);
          continue;
        }
        if (nonStationeryCategories.has(cat)) {
          continue;
        }
        const text = `${row.itemTitle || ''} ${row.subcategory || ''}`.toLowerCase();
        if (stationeryKeywords.some(kw => text.includes(kw))) {
          updateStmt.run(row.id);
        }
      }
    });
    runTx();
  } catch (err) {
    console.error('Stationery ticket migration error:', err.message);
  }
}

migrateStationeryTickets();

// Helper to reset database to default state (preserves users and registered tickets permanently)
export function resetDatabase() {
  const now = new Date().toISOString();
  db.transaction(() => {
    // Clear only temporary notifications and active sessions (PRESERVE ALL TICKETS!)
    db.prepare('DELETE FROM notifications').run();
    db.prepare('DELETE FROM sessions').run();

    // Reset inventory to default
    db.prepare('DELETE FROM inventory').run();
    const insertInv = db.prepare(`
      INSERT INTO inventory (id, name, category, quantity, unit, minLevel, location, photos, isReturnable, createdAt, updatedAt)
      VALUES (@id, @name, @category, @quantity, @unit, @minLevel, @location, @photos, @isReturnable, @createdAt, @updatedAt)
    `);
    for (const item of defaultInventory) {
      insertInv.run({
        ...item,
        photos: Array.isArray(item.photos) ? JSON.stringify(item.photos) : (typeof item.photos === 'string' ? item.photos : '[]'),
        isReturnable: item.isReturnable ? 1 : 0,
        createdAt: now,
        updatedAt: now
      });
    }

    // DO NOT DELETE USERS: Preserve all registered school staff & customized roles
    // Ensure the full staff roster is guaranteed present
    syncFullStaffRoster();

    // Ensure all school tickets are guaranteed preserved
    syncSeedTickets();
    migrateStationeryTickets();
  })();
}

export default db;
