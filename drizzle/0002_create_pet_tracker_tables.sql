DROP TABLE IF EXISTS entries;
--> statement-breakpoint
CREATE TABLE profile (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  breed TEXT,
  date_of_birth TEXT,
  sex TEXT,
  weight_kg TEXT,
  microchip TEXT,
  notes TEXT,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE vet_info (
  id INTEGER PRIMARY KEY,
  practice_name TEXT,
  vet_name TEXT,
  phone TEXT,
  email TEXT,
  address TEXT,
  hours TEXT,
  emergency_info TEXT,
  website TEXT,
  notes TEXT,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE vaccinations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  date_given TEXT,
  next_due TEXT,
  batch TEXT,
  given_by TEXT,
  notes TEXT,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE medications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'medication',
  dosage TEXT,
  frequency TEXT,
  interval_days INTEGER,
  last_given TEXT,
  next_due TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE health_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'note',
  title TEXT NOT NULL,
  description TEXT,
  severity TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE food_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  brand TEXT,
  kind TEXT NOT NULL DEFAULT 'food',
  size TEXT,
  quantity_on_hand TEXT,
  reorder_when TEXT,
  last_ordered TEXT,
  reorder_by TEXT,
  supplier TEXT,
  notes TEXT,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
INSERT INTO profile (id, name, updated_at) VALUES (1, 'Roscoe', 0);
--> statement-breakpoint
INSERT INTO vet_info (id, updated_at) VALUES (1, 0);
