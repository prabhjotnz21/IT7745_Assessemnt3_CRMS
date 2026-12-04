USE crms_poc;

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
