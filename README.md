# ProManage — Project Management System

A full-stack, responsive **Project Management System** built as a clean, well-structured college mini-project. It features a modern SaaS admin dashboard powered by **HTML5, CSS3, Vanilla JavaScript (Fetch API)**, a **Django + Django REST Framework** backend, **MongoDB** persistence via the official **Django MongoDB Backend (`django-mongodb-backend` + PyMongo)**, and a separate **PHP + Apache + PDO + Sessions** companion CRUD module.

---

## 1. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | HTML5, CSS3, Vanilla JavaScript (ES6+), Fetch API, JSON, Custom SVG Charts |
| **Backend** | Python 3.14, Django 6.1, Django REST Framework 3.18, `django-cors-headers` |
| **Database** | MongoDB 9.0, `django-mongodb-backend` 6.1.0, PyMongo 4.20 |
| **Companion Module** | PHP 8+, Apache, PDO (Prepared Statements), PHP Sessions, MySQL/MariaDB |
| **IDE / Tools** | Visual Studio Code, MongoDB Shell (`mongosh`), XAMPP (for PHP module) |

---

## 2. Project Folder Structure

```text
Project Management website/
├── .env.example                    # Environment variables template
├── .gitignore
├── README.md
│
├── frontend/                       # Standalone HTML/CSS/JS client
│   ├── index.html                  # Dashboard (KPIs, charts, deadlines, activity)
│   ├── projects.html               # Project Management (CRUD, search, filter, details)
│   ├── tasks.html                  # Task Management (CRUD, inline status, overdue flags)
│   ├── members.html                # Team Management (CRUD, unique email, assigned tasks)
│   ├── reports.html                # Reports & Statistics (charts & progress breakdown)
│   ├── activities.html             # Chronological Activity Log
│   ├── css/
│   │   └── style.css               # Responsive SaaS Blue/White/Light-Grey theme
│   └── js/
│       ├── api.js                  # Fetch API client & DRF error parser
│       ├── ui.js                   # Modals, toasts, badges, sidebar, SVG charts
│       ├── dashboard.js            # Dashboard page controller
│       ├── projects.js             # Projects page controller
│       ├── tasks.js                # Tasks page controller
│       ├── members.js              # Team members page controller
│       ├── reports.js              # Reports page controller
│       └── activities.js           # Activity log page controller
│
├── backend/                        # Django + DRF + MongoDB API server
│   ├── manage.py
│   ├── requirements.txt
│   ├── seed_data.py                # Demo data seeder (--reset supported)
│   ├── test_api.py                 # Automated REST API integration tests
│   ├── config/
│   │   ├── settings.py             # MongoDB backend, DRF & CORS config
│   │   ├── urls.py                 # Root API router
│   │   ├── asgi.py
│   │   └── wsgi.py
│   ├── projects/                   # Projects app + automatic progress service
│   ├── tasks/                      # Tasks app + overdue & assignment logic
│   ├── members/                    # Team members app + unique email constraint
│   └── dashboard/                  # Dashboard, Reports & Activity log app
│
└── php_module/                     # Separate PHP + Apache + PDO CRUD module
    ├── db.php                      # PDO connection & PHP session helpers
    ├── index.php                   # Read & search records
    ├── create.php                  # Create record with CSRF & validation
    ├── edit.php                    # Update record
    ├── delete.php                  # Delete record
    ├── schema.sql                  # MySQL/MariaDB schema & sample rows
    └── README.md                   # PHP module setup instructions
```

---

## 3. Core Features Implemented

1. **Dashboard (`index.html`)**
   - Displays 8 live metrics from MongoDB: Total Projects, Total Tasks, Total Team Members, Overall Progress, Completed Tasks, Pending Tasks, In Progress Tasks, and Overdue Tasks.
   - Interactive SVG charts: Project Status Distribution (Donut) and Tasks by Priority (Bar).
   - Recent Projects table, Upcoming & Overdue Deadlines table, and Recent Activity feed.
2. **Project Management (`projects.html`)**
   - Full CRUD (`Create`, `Read`, `Update`, `Delete` with confirmation modal).
   - Search by name/keyword and filter by status (`Planning`, `In Progress`, `On Hold`, `Completed`).
   - Progress bars updated automatically by backend task calculations.
   - Project Details modal displaying project metadata and all associated tasks.
3. **Task Management (`tasks.html`)**
   - Full CRUD, project association, optional team member assignment, priority (`Low`, `Medium`, `High`), status (`To Do`, `In Progress`, `Completed`), and due dates.
   - Automatic overdue detection (`due_date < today` and status not `Completed`).
   - Inline status dropdown that immediately updates the task and recalculates the parent project's progress.
   - Search and filter by Project, Status, Priority, and Overdue flag.
4. **Automatic Project Progress Calculation (`backend/projects/services.py`)**
   - Executed on the backend whenever a task is created, updated, moved between projects, or deleted:
     $$\text{Project Progress} = \left(\frac{\text{Completed Tasks}}{\text{Total Tasks}}\right) \times 100$$
   - Zero tasks results in `0%`; result is clamped strictly between `0%` and `100%`.
5. **Team Management (`members.html`)**
   - Full CRUD, search by name/role/email, email format validation, and **unique email enforcement** (both in serializer validation and MongoDB unique index).
   - View Assigned Tasks modal for any team member.
6. **Reports & Activity Log (`reports.html`, `activities.html`)**
   - Complete breakdown of completed/active projects, task priorities, statuses, and per-project progress bars.
   - Automatic activity logging in the `activities` MongoDB collection for project, task, and member events.

---

## 4. Database Setup (MongoDB)

1. Install **MongoDB Community Server** and ensure the MongoDB service is running on `mongodb://localhost:27017/`.
2. Copy `.env.example` to `.env` in the project root and verify the MongoDB connection variables:
   ```env
   MONGODB_URI=mongodb://localhost:27017/
   MONGODB_DB_NAME=project_management_db
   ```
3. Collections created in `project_management_db`:
   - `projects`
   - `tasks`
   - `team_members` (with unique index on `email`)
   - `activities`

---

## 5. Installation & Running the Application

### Step 1: Start the Django + MongoDB Backend

```powershell
# Navigate to backend/
cd backend

# Create and activate a virtual environment (if not already created)
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install compatible Django, DRF, and MongoDB backend dependencies
pip install -r requirements.txt

# Apply Django MongoDB migrations (creates collections & unique indexes)
python manage.py migrate

# (Optional) Seed sample projects, tasks, members, and activities
python seed_data.py --reset

# Start the backend API server on port 8000
python manage.py runserver 127.0.0.1:8000
```

Verify the API is live at `http://127.0.0.1:8000/api/`.

### Step 2: Run the Frontend

Open a **second terminal** in the project root (or use the **Live Server** extension in Visual Studio Code):

```powershell
# Serve the frontend folder on port 5500
python -m http.server 5500 --directory frontend
```

Open **`http://127.0.0.1:5500/index.html`** in your browser.

> **Note:** Ensure the Django backend is running on port `8000` so the Fetch API requests from the frontend succeed and the sidebar badge shows **MongoDB API Connected**.

---

## 6. Running the PHP Companion Module

The `php_module/` directory is an independent **PHP + Apache + PDO + Sessions** CRUD module.
See [`php_module/README.md`](php_module/README.md) for complete XAMPP / Apache setup steps and import [`php_module/schema.sql`](php_module/schema.sql) into MySQL/MariaDB.

---

## 7. REST API Documentation

Base URL: `http://127.0.0.1:8000/api`

### Projects
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/projects/?search=&status=` | List projects with optional keyword search & status filter |
| `POST` | `/api/projects/` | Create a project (`name`, `description`, `start_date`, `due_date`, `status`) |
| `GET` | `/api/projects/{id}/` | Get project details + associated `tasks` list |
| `PUT` / `PATCH` | `/api/projects/{id}/` | Update project fields |
| `DELETE` | `/api/projects/{id}/` | Delete project and its associated tasks |

### Tasks
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/tasks/?search=&project_id=&status=&priority=&overdue=` | List tasks with multi-criteria filtering |
| `POST` | `/api/tasks/` | Create task & recalculate project progress |
| `GET` | `/api/tasks/{id}/` | Retrieve single task |
| `PUT` / `PATCH` | `/api/tasks/{id}/` | Update task & recalculate project progress |
| `DELETE` | `/api/tasks/{id}/` | Delete task & recalculate project progress |

### Team Members
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/members/?search=` | List team members with search |
| `POST` | `/api/members/` | Add team member (rejects duplicate emails with HTTP `400`) |
| `GET` | `/api/members/{id}/` | Get member details + assigned `tasks` |
| `PUT` / `PATCH` | `/api/members/{id}/` | Update team member |
| `DELETE` | `/api/members/{id}/` | Delete member & unassign their tasks |

### Dashboard, Reports & Activity
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/dashboard/` | KPIs, chart breakdowns, recent projects, deadlines & activities |
| `GET` | `/api/reports/` | Summary statistics, priority/status breakdowns & project progress table |
| `GET` | `/api/activities/?entity_type=&limit=` | Chronological audit log |

---

## 8. Testing Instructions

Run the automated backend integration test suite (verifies CRUD, validation, duplicate email rejection, automatic project progress recalculation, overdue detection, dashboard, reports, and MongoDB persistence):

```powershell
cd backend
.\.venv\Scripts\python.exe test_api.py
```

Expected output: `ALL API INTEGRATION TESTS PASSED!`
