-- Sample Test Data for Garage Management System
-- Run this after creating the database schema

-- Insert sample services
INSERT INTO Service (service_name, description, base_price) VALUES
('Oil Change', 'Complete oil and filter change', 2500.00),
('Brake Service', 'Brake pad replacement and inspection', 5000.00),
('Engine Diagnostic', 'Computer diagnostic scan', 3000.00),
('Tire Rotation', 'Rotate and balance all tires', 1500.00);

-- Insert sample inventory
INSERT INTO Inventory (part_name, part_number, stock_quantity, unit_price, low_stock_threshold) VALUES
('Engine Oil 5W-30', 'OIL-5W30-001', 50, 800.00, 10),
('Oil Filter', 'FILTER-001', 30, 500.00, 5),
('Brake Pad Set', 'BRAKE-PAD-001', 15, 3500.00, 5),
('Air Filter', 'AIR-FILTER-001', 25, 600.00, 5),
('Spark Plugs (Set of 4)', 'SPARK-001', 8, 1200.00, 3);

-- Note: Admin account will be created by running setup_admin.php
-- Customer accounts will be created through registration
