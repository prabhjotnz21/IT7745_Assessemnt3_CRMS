USE crms_poc;

INSERT IGNORE INTO users (user_id, name, role) VALUES (1, 'Staff User', 'staff');

INSERT IGNORE INTO categories (category_id, name) VALUES (1, 'Sedan'), (2, 'SUV'), (3, 'Hatchback');

INSERT IGNORE INTO scoring_config (config_id, weight_mh, weight_ub, weight_am, weight_ct) VALUES (1, 40.00, 30.00, 20.00, 10.00);

INSERT IGNORE INTO vehicles (vehicle_id, registration, category_id, mileage, status, last_service_date, last_service_mileage, next_service_date, service_tier) VALUES
(1, 'CRMS001', 1, 19500, 'available', DATE_SUB(CURDATE(), INTERVAL 16 DAY), 19255, DATE_ADD(CURDATE(), INTERVAL 124 DAY), 'Standard'),
(2, 'CRMS002', 1, 21000, 'available', DATE_SUB(CURDATE(), INTERVAL 27 DAY), 20510, DATE_ADD(CURDATE(), INTERVAL 128 DAY), 'Standard'),
(3, 'CRMS003', 1, 22500, 'available', DATE_SUB(CURDATE(), INTERVAL 38 DAY), 21765, DATE_ADD(CURDATE(), INTERVAL 132 DAY), 'Premium'),
(4, 'CRMS004', 1, 24000, 'available', DATE_SUB(CURDATE(), INTERVAL 49 DAY), 23020, DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'Standard'),
(5, 'CRMS005', 1, 25500, 'maintenance', DATE_SUB(CURDATE(), INTERVAL 60 DAY), 24275, DATE_ADD(CURDATE(), INTERVAL 140 DAY), 'Standard'),
(6, 'CRMS006', 1, 27000, 'available', DATE_SUB(CURDATE(), INTERVAL 71 DAY), 25530, DATE_ADD(CURDATE(), INTERVAL 144 DAY), 'Premium'),
(7, 'CRMS007', 1, 28500, 'available', DATE_SUB(CURDATE(), INTERVAL 82 DAY), 26785, DATE_ADD(CURDATE(), INTERVAL 148 DAY), 'Standard'),
(8, 'CRMS008', 1, 30000, 'available', DATE_SUB(CURDATE(), INTERVAL 93 DAY), 28040, DATE_ADD(CURDATE(), INTERVAL 152 DAY), 'Standard'),
(9, 'CRMS009', 1, 31500, 'available', DATE_SUB(CURDATE(), INTERVAL 104 DAY), 29295, DATE_ADD(CURDATE(), INTERVAL 156 DAY), 'Premium'),
(10, 'CRMS010', 1, 33000, 'unavailable', DATE_SUB(CURDATE(), INTERVAL 115 DAY), 30550, DATE_ADD(CURDATE(), INTERVAL 160 DAY), 'Standard'),
(11, 'CRMS011', 2, 34500, 'available', DATE_SUB(CURDATE(), INTERVAL 126 DAY), 31805, DATE_ADD(CURDATE(), INTERVAL 164 DAY), 'Standard'),
(12, 'CRMS012', 2, 36000, 'available', DATE_SUB(CURDATE(), INTERVAL 137 DAY), 33060, DATE_ADD(CURDATE(), INTERVAL 168 DAY), 'Premium'),
(13, 'CRMS013', 2, 37500, 'available', DATE_SUB(CURDATE(), INTERVAL 148 DAY), 34315, DATE_ADD(CURDATE(), INTERVAL 172 DAY), 'Standard'),
(14, 'CRMS014', 2, 39000, 'available', DATE_SUB(CURDATE(), INTERVAL 159 DAY), 35570, DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'Standard'),
(15, 'CRMS015', 2, 40500, 'maintenance', DATE_SUB(CURDATE(), INTERVAL 170 DAY), 36825, DATE_ADD(CURDATE(), INTERVAL 180 DAY), 'Premium'),
(16, 'CRMS016', 2, 42000, 'available', DATE_SUB(CURDATE(), INTERVAL 181 DAY), 38080, DATE_ADD(CURDATE(), INTERVAL 184 DAY), 'Standard'),
(17, 'CRMS017', 2, 43500, 'available', DATE_SUB(CURDATE(), INTERVAL 192 DAY), 39335, DATE_ADD(CURDATE(), INTERVAL 188 DAY), 'Standard'),
(18, 'CRMS018', 2, 45000, 'available', DATE_SUB(CURDATE(), INTERVAL 203 DAY), 40590, DATE_ADD(CURDATE(), INTERVAL 192 DAY), 'Premium'),
(19, 'CRMS019', 2, 46500, 'available', DATE_SUB(CURDATE(), INTERVAL 214 DAY), 41845, DATE_ADD(CURDATE(), INTERVAL 196 DAY), 'Standard'),
(20, 'CRMS020', 2, 48000, 'unavailable', DATE_SUB(CURDATE(), INTERVAL 15 DAY), 43100, DATE_ADD(CURDATE(), INTERVAL 200 DAY), 'Standard'),
(21, 'CRMS021', 3, 49500, 'available', DATE_SUB(CURDATE(), INTERVAL 26 DAY), 44355, DATE_ADD(CURDATE(), INTERVAL 204 DAY), 'Premium'),
(22, 'CRMS022', 3, 51000, 'available', DATE_SUB(CURDATE(), INTERVAL 37 DAY), 45610, DATE_ADD(CURDATE(), INTERVAL 208 DAY), 'Standard'),
(23, 'CRMS023', 3, 52500, 'available', DATE_SUB(CURDATE(), INTERVAL 48 DAY), 46865, DATE_ADD(CURDATE(), INTERVAL 212 DAY), 'Standard'),
(24, 'CRMS024', 3, 54000, 'available', DATE_SUB(CURDATE(), INTERVAL 59 DAY), 48120, DATE_ADD(CURDATE(), INTERVAL 3 DAY), 'Premium'),
(25, 'CRMS025', 3, 55500, 'maintenance', DATE_SUB(CURDATE(), INTERVAL 70 DAY), 49375, DATE_ADD(CURDATE(), INTERVAL 220 DAY), 'Standard'),
(26, 'CRMS026', 3, 57000, 'available', DATE_SUB(CURDATE(), INTERVAL 81 DAY), 50630, DATE_ADD(CURDATE(), INTERVAL 224 DAY), 'Standard'),
(27, 'CRMS027', 3, 58500, 'available', DATE_SUB(CURDATE(), INTERVAL 92 DAY), 58285, DATE_ADD(CURDATE(), INTERVAL 228 DAY), 'Premium'),
(28, 'CRMS028', 3, 60000, 'available', DATE_SUB(CURDATE(), INTERVAL 103 DAY), 59540, DATE_ADD(CURDATE(), INTERVAL 232 DAY), 'Standard'),
(29, 'CRMS029', 3, 61500, 'available', DATE_SUB(CURDATE(), INTERVAL 114 DAY), 60795, DATE_ADD(CURDATE(), INTERVAL 236 DAY), 'Standard'),
(30, 'CRMS030', 3, 63000, 'unavailable', DATE_SUB(CURDATE(), INTERVAL 125 DAY), 62050, DATE_ADD(CURDATE(), INTERVAL 240 DAY), 'Premium');


INSERT INTO maintenance_records (vehicle_id, service_date, mileage, details)
SELECT v.vehicle_id, v.last_service_date, v.last_service_mileage, 'Routine service'
FROM vehicles v
WHERE NOT EXISTS (
  SELECT 1 FROM maintenance_records m
  WHERE m.vehicle_id = v.vehicle_id
    AND m.service_date = v.last_service_date
    AND m.mileage = v.last_service_mileage
    AND m.details = 'Routine service'
);
