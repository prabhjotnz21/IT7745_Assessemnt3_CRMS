CREATE DATABASE IF NOT EXISTS crms_poc;
USE crms_poc;

CREATE TABLE IF NOT EXISTS users (
  user_id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  role ENUM('staff','customer','admin') NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  category_id INT PRIMARY KEY,
  name VARCHAR(60) NOT NULL
);

CREATE TABLE IF NOT EXISTS vehicles (
  vehicle_id INT PRIMARY KEY,
  registration VARCHAR(20) NOT NULL UNIQUE,
  category_id INT NOT NULL,
  mileage INT NOT NULL,
  status ENUM('available','maintenance','unavailable') NOT NULL,
  last_service_date DATE NOT NULL,
  last_service_mileage INT NOT NULL,
  next_service_date DATE NOT NULL,
  service_tier ENUM('Standard','Premium') NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories(category_id)
);

CREATE TABLE IF NOT EXISTS maintenance_records (
  record_id INT PRIMARY KEY AUTO_INCREMENT,
  vehicle_id INT NOT NULL,
  service_date DATE NOT NULL,
  mileage INT NOT NULL,
  details VARCHAR(100) NOT NULL,
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
);

CREATE TABLE IF NOT EXISTS bookings (
  booking_id INT PRIMARY KEY AUTO_INCREMENT,
  category_id INT NOT NULL,
  customer_tier ENUM('Standard','Premium') NOT NULL,
  vehicle_id INT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status ENUM('pending','confirmed','cancelled') NOT NULL DEFAULT 'pending',
  cancellation_reason VARCHAR(255) NULL,
  cancelled_at DATETIME NULL,
  FOREIGN KEY (category_id) REFERENCES categories(category_id),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id),
  INDEX ix_bookings_vehicle_dates (vehicle_id, start_date, end_date)
);

CREATE TABLE IF NOT EXISTS scoring_config (
  config_id INT PRIMARY KEY,
  weight_mh DECIMAL(5,2) NOT NULL,
  weight_ub DECIMAL(5,2) NOT NULL,
  weight_am DECIMAL(5,2) NOT NULL,
  weight_ct DECIMAL(5,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS recommendation_runs (
  run_id INT PRIMARY KEY AUTO_INCREMENT,
  booking_id INT NOT NULL,
  staff_id INT NOT NULL,
  config_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(booking_id),
  FOREIGN KEY (staff_id) REFERENCES users(user_id),
  FOREIGN KEY (config_id) REFERENCES scoring_config(config_id)
);

CREATE TABLE IF NOT EXISTS recommendations (
  recommendation_id INT PRIMARY KEY AUTO_INCREMENT,
  run_id INT NOT NULL,
  vehicle_id INT NOT NULL,
  `rank` INT NOT NULL,
  mh_score DECIMAL(6,2) NOT NULL,
  ub_score DECIMAL(6,2) NOT NULL,
  am_score DECIMAL(6,2) NOT NULL,
  ct_score DECIMAL(6,2) NOT NULL,
  final_score DECIMAL(6,2) NOT NULL,
  reason VARCHAR(255) NOT NULL,
  FOREIGN KEY (run_id) REFERENCES recommendation_runs(run_id),
  FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
);

CREATE TABLE IF NOT EXISTS assignment_logs (
  log_id INT PRIMARY KEY AUTO_INCREMENT,
  booking_id INT NOT NULL,
  run_id INT NOT NULL,
  recommended_vehicle_id INT NOT NULL,
  selected_vehicle_id INT NOT NULL,
  staff_id INT NOT NULL,
  override_reason VARCHAR(255),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(booking_id),
  FOREIGN KEY (run_id) REFERENCES recommendation_runs(run_id),
  FOREIGN KEY (recommended_vehicle_id) REFERENCES vehicles(vehicle_id),
  FOREIGN KEY (selected_vehicle_id) REFERENCES vehicles(vehicle_id),
  FOREIGN KEY (staff_id) REFERENCES users(user_id)
);

CREATE TABLE IF NOT EXISTS cancellation_logs (
  log_id INT PRIMARY KEY AUTO_INCREMENT,
  booking_id INT NOT NULL,
  staff_id INT NOT NULL,
  reason VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (booking_id) REFERENCES bookings(booking_id),
  FOREIGN KEY (staff_id) REFERENCES users(user_id)
);



CREATE TABLE IF NOT EXISTS booking_details (
  booking_id INT PRIMARY KEY,
  customer_name VARCHAR(120),
  customer_email VARCHAR(150),
  customer_phone VARCHAR(40),
  pickup_location VARCHAR(120),
  return_location VARCHAR(120),
  notes TEXT,
  FOREIGN KEY (booking_id) REFERENCES bookings(booking_id)
);

CREATE TABLE IF NOT EXISTS staff_accounts (
  staff_id INT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  active TINYINT NOT NULL DEFAULT 1,
  FOREIGN KEY (staff_id) REFERENCES users(user_id)
);

CREATE TABLE IF NOT EXISTS vehicle_change_logs (
    change_id INT AUTO_INCREMENT PRIMARY KEY,
    booking_id INT NOT NULL,
    old_vehicle_id INT NOT NULL,
    new_vehicle_id INT NOT NULL,
    staff_id INT NOT NULL,
    reason VARCHAR(255) NOT NULL,
    changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (booking_id) REFERENCES bookings(booking_id),
    FOREIGN KEY (old_vehicle_id) REFERENCES vehicles(vehicle_id),
    FOREIGN KEY (new_vehicle_id) REFERENCES vehicles(vehicle_id),
    FOREIGN KEY (staff_id) REFERENCES users(user_id)
);