# SVIT Inventory System - Refactor & Enhancement

## Overview
This project has been refactored to support a more robust inventory management workflow, including:
- **Polymorphic Asset Model**: Single table for all assets with JSON specifications.
- **Role-Based Access Control (RBAC)**: SuperAdmin, Admin, Viewer roles.
- **Lifecycle Tracking**: Full history of asset changes (AssetLog).
- **Smart Excel Import**: Multi-sheet import with category detection and idempotent upsert.

## Key Features
1.  **Assets**:
    -   Unified `Asset` model with `sku_id`, `category`, `status`, `specifications`.
    -   Categories: Computer, NetworkSwitch, PrinterScanner, SmartBoard.
    -   Status: Working, Repair, Scrapped, Obsolete, NotInUse.
    -   History: View full timeline of changes.
2.  **RBAC**:
    -   **SuperAdmin**: Full access, including user management and hard deletes.
    -   **Admin**: Manage assets, import/export, departments, locations.
    -   **Viewer**: Read-only access.
3.  **Import**:
    -   Upload Excel file with sheets named after categories.
    -   Auto-maps headers to asset fields and specifications.
    -   Updates existing assets (by SKU) and logs changes.

## Setup & Run

### Backend
1.  Navigate to `backend/`.
2.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
    (Ensure `flask-jwt-extended`, `pandas`, `openpyxl` are installed).
3.  Initialize Database & Create Admin:
    ```bash
    python setup_admin.py
    ```
    Follow prompts to create the SuperAdmin user.
4.  Run Server:
    ```bash
    python run.py
    ```
    Runs on `http://0.0.0.0:5000`.

### Frontend
1.  Navigate to `frontend/`.
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Run Dev Server:
    ```bash
    npm run dev
    ```
    Runs on `http://localhost:5173`.

## API Documentation
-   `POST /api/auth/login`: Login and get token + roles.
-   `GET /api/assets`: List assets (filterable).
-   `POST /api/import/assets`: Upload Excel file.
-   `GET /api/assets/<id>`: Get asset details + history.

## Notes
-   The database is SQLite (`instance/inventory.db`).
-   Configuration is in `backend/app/config.py`.