-- =============================================================================
-- PHP Companion Module — MySQL / MariaDB Schema (PDO CRUD Demonstration)
-- Import this script in phpMyAdmin or MySQL CLI before opening php_module/.
-- =============================================================================

CREATE DATABASE IF NOT EXISTS pms_php_module
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE pms_php_module;

CREATE TABLE IF NOT EXISTS project_notes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_title VARCHAR(180) NOT NULL,
  owner_name VARCHAR(120) NOT NULL,
  status ENUM('Planning', 'In Progress', 'Completed') NOT NULL DEFAULT 'Planning',
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO project_notes (project_title, owner_name, status, notes) VALUES
  ('Website Development Kickoff', 'Mohit Patil', 'In Progress', 'Prepared initial wireframes and database schema.'),
  ('Academic Viva Presentation', 'Ananya Sharma', 'Planning', 'Drafting slides for Django + MongoDB + PHP companion demo.');
