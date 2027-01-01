-- SAMPLE DATA ONLY — every value below is invented for demo purposes.
-- No real pet, medication, vet practice, or care history appears here.
-- Apply after the drizzle migrations to explore the tracker with demo content.

INSERT OR REPLACE INTO profile (id, name, breed, date_of_birth, sex, weight_kg, microchip, notes, updated_at)
VALUES (1, 'Buddy', 'Sample Terrier Mix', '2022-01-15', 'Male', '12.0', 'SAMPLE-CHIP-0000',
        'Demo profile for a fictional dog named Buddy. Loves sample treats.', 0);

INSERT OR REPLACE INTO vet_info (id, practice_name, vet_name, phone, email, address, hours, emergency_info, website, notes, updated_at)
VALUES (1, 'Sample Animal Clinic', 'Dr. Example, DVM', '(555) 010-0100', 'hello@sampleclinic.example',
        '100 Demo Street, Sampletown, ST 00000', 'Mon–Fri 9am–5pm',
        'Sample emergency line: (555) 010-0199', 'https://example.com/sample-clinic',
        'Fictional practice used only to demonstrate the vet card.', 0);

INSERT INTO vaccinations (name, date_given, next_due, batch, given_by, notes, created_at) VALUES
  ('Sample Rabies Vaccine', '2026-01-10', '2027-01-10', 'SAMPLE-BATCH-1', 'Sample Animal Clinic', 'Demo vaccination record.', 0),
  ('Sample Booster Vaccine', '2026-01-10', '2027-01-10', 'SAMPLE-BATCH-2', 'Sample Animal Clinic', 'Demo vaccination record.', 0);

INSERT INTO medications (name, category, dosage, frequency, interval_days, last_given, next_due, status, notes, created_at) VALUES
  ('SampleMed', 'medication', '10mg', 'Once daily with food', 1, '2026-12-31', '2027-01-01', 'active', 'Invented demo medication — not a real product or prescription.', 0),
  ('Sample Flea Preventive', 'flea', '1 chew', 'Monthly chew', 30, '2026-12-07', '2027-01-06', 'active', 'Demo preventive on a 30-day cycle so Mark Given can advance the due date.', 0),
  ('Sample Worming Tablet', 'worming', '1 tablet', 'Every 90 days', 90, '2026-11-01', '2027-01-30', 'active', 'Demo worming cycle.', 0);

INSERT INTO health_logs (date, type, title, description, severity, status, created_at) VALUES
  ('2026-12-20', 'vet_visit', 'Sample annual check-up', 'Fictional visit at Sample Animal Clinic. Everything normal in this demo entry.', '', 'resolved', 0),
  ('2026-12-15', 'note', 'Sample appetite note', 'Buddy ate well all week. Demo log entry only.', 'mild', 'monitoring', 0);

INSERT INTO food_items (name, brand, kind, size, quantity_on_hand, reorder_when, last_ordered, reorder_by, supplier, notes, created_at) VALUES
  ('Sample Salmon Kibble', 'SampleBrand', 'food', '10 kg bag', 'Half bag', 'Quarter bag', '2026-12-01', '2027-01-15', 'Sample Pet Supply', 'Demo food item with a reorder-by date.', 0),
  ('Sample Training Treats', 'SampleBrand', 'treat', '500 g pouch', '1 pouch', 'Last pouch', NULL, NULL, 'Sample Pet Supply', 'Demo treat item.', 0);
