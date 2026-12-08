# PHP Companion Module (Apache + PHP + PDO + Sessions)

This directory contains the standalone **PHP Companion Module** required by the project SRS. It is completely separate from the main **Django + Django REST Framework + MongoDB** application and demonstrates:

- **PDO Database Connectivity** (`db.php`) with prepared statements
- **PHP Form Processing** (`create.php`, `edit.php`, `delete.php`)
- **Full CRUD Workflow** (`index.php` Read/Search, `create.php` Create, `edit.php` Update, `delete.php` Delete)
- **PHP Sessions** (flash notifications, CSRF token verification, and session action counter)

## Setup Instructions (XAMPP / Apache + MySQL)

1. Install **XAMPP** (or Apache + PHP 8+ + MySQL/MariaDB).
2. Start **Apache** and **MySQL** from the XAMPP Control Panel.
3. Import `php_module/schema.sql` using **phpMyAdmin** (`http://localhost/phpmyadmin`) or MySQL CLI:
   ```sql
   SOURCE php_module/schema.sql;
   ```
4. Copy `php_module/` into Apache's document root (e.g., `C:\xampp\htdocs\pms_php_module\`) or configure an Apache VirtualHost pointing to this folder.
5. Configure database credentials if needed (defaults in `db.php` match standard XAMPP: host `127.0.0.1`, port `3306`, db `pms_php_module`, user `root`, password empty `""`). You may also set `PHP_DB_HOST`, `PHP_DB_PORT`, `PHP_DB_NAME`, `PHP_DB_USER`, and `PHP_DB_PASS` in Apache/environment.
6. Open in browser:
   `http://localhost/pms_php_module/index.php`
