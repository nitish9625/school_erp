# School ERP — Build & Deployment Guide

This workspace contains a Django + Strawberry GraphQL backend (`backend/`) and an Angular multi-project frontend (`frontend/`) with three applications:

- **Admin / Staff ERP** (`school-erp-client`) → served at `/`
- **Student Portal** (`student-portal`) → served at `/student/`
- **Teacher Portal** (`teacher-portal`) → served at `/teacher/`

---

## 1. Build Angular Apps for Production

Run commands from the `frontend/` directory:

```bash
cd frontend

# Build ALL 3 Angular portals and copy them into backend/frontend/ (Recommended for deployment)
npm run build
```

You can also run each build target individually:

```bash
cd frontend

# 1. Admin ERP -> builds dist/school-erp-client/browser
npm run build:erp

# 2. Student Portal -> builds dist/student-portal/browser (base-href /student/)
npm run build:student

# 3. Teacher Portal -> builds dist/teacher-portal/browser (base-href /teacher/)
npm run build:teacher

# Sync all compiled dist/*/browser folders into backend/frontend/
npm run sync:backend
```

After running `npm run build`, the `backend/frontend/` directory will contain:

```text
backend/frontend/
├── index.html          # Admin ERP (/)
├── student/index.html  # Student Portal (/student/)
└── teacher/index.html  # Teacher Portal (/teacher/)
```

---

## 2. Shared Hosting Deployment (cPanel / Passenger / Plesk)

Because Django serves all three built Angular portals from `backend/frontend/`, you only need to deploy the **`backend/`** folder:

1. **Build locally**:
   ```bash
   cd frontend && npm run build
   ```
2. **Upload `backend/`** to your server (exclude local `backend/env/` and `backend/db.sqlite3`).
3. **Configure environment (`backend/.env`)**:
   ```env
   SECRET_KEY=replace-with-a-long-random-secret
   DEBUG=False
   ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com
   CSRF_TRUSTED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com

   DB_ENGINE=django.db.backends.mysql
   DB_NAME=your_db_name
   DB_USER=your_db_user
   DB_PASSWORD=your_db_password
   DB_HOST=127.0.0.1
   DB_PORT=3306
   ```
4. **Configure Python App in cPanel / Plesk**:
   - **Application Root**: path to `backend/`
   - **Startup File**: `passenger_wsgi.py`
   - **Entry Point**: `application`
5. **Install Python dependencies, migrate DB, and collect static files**:
   ```bash
   pip install -r requirements.txt
   python manage.py migrate
   python manage.py collectstatic --noinput
   ```

### Live URLs Under One Domain

| Portal | URL |
| :--- | :--- |
| Admin / School ERP | `https://yourdomain.com/` |
| Student Portal | `https://yourdomain.com/student/` |
| Teacher Portal | `https://yourdomain.com/teacher/` |
| Django Admin Panel | `https://yourdomain.com/admin/` |
| GraphQL API | `https://yourdomain.com/graphql/` |

---

## 3. VPS / Nginx + Gunicorn Deployment (Optional Alternative)

For a VPS deployment with Gunicorn and Nginx:

```bash
cd backend
pip install gunicorn
python manage.py migrate
python manage.py collectstatic --noinput
gunicorn school_erp.wsgi:application --bind 127.0.0.1:8000 --workers 3
```

Example Nginx config proxying `/graphql/`, `/admin/`, and `/static/` to Gunicorn while serving Angular SPAs:

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location /student/ {
        alias /path/to/school_erp/backend/frontend/student/;
        try_files $uri $uri/ /student/index.html;
    }

    location /teacher/ {
        alias /path/to/school_erp/backend/frontend/teacher/;
        try_files $uri $uri/ /teacher/index.html;
    }

    location ~ ^/(graphql|admin|static)/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        root /path/to/school_erp/backend/frontend;
        try_files $uri $uri/ /index.html;
    }
}
```

---

## 4. Local Development Servers

```bash
# Terminal 1: Django Backend (:8000)
backend/env/bin/python backend/manage.py runserver 0.0.0.0:8000

# Terminal 2: Admin ERP (:4200)
cd frontend && npm run start

# Terminal 3: Student Portal (:4201)
cd frontend && npm run start:student

# Terminal 4: Teacher Portal (:4202)
cd frontend && npm run start:teacher
```

---

## 5. Student & Teacher Portal Logins

- **Students** created in Admin ERP (`/students/add`) automatically receive an active Student Portal account:
  - **Login URL**: `/student/` (`http://localhost:4201` in local dev)
  - **Accepted Username**: Admission Number (e.g. `ADM-2026-992`), lowercase username (`adm-2026-992`), or Email
  - **Default Password**: `student123` (or custom password set during enrollment / via the key icon on `/students`)
- **Teachers** created in Admin ERP (`/teachers/add` or `/employees/new`) automatically receive an active Teacher Portal account:
  - **Login URL**: `/teacher/` (`http://localhost:4202` in local dev)
  - **Accepted Username**: Employee ID (e.g. `FAC-1-003`), lowercase username (`fac-1-003`), or Email
  - **Default Password**: `teacher123` (or custom password set during onboarding / via the key icon on `/teachers`)
