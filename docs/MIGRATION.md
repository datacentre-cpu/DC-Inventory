# SVIT Inventory - Migration Guide

This guide explains how to move the SVIT Inventory application (Server and Workspace) from one machine to another.

## Prerequisites on the New Machine

1.  **Python 3.10+**: Download and install from [python.org](https://www.python.org/).
    *   *Important:* Check "Add Python to PATH" during installation.
2.  **Node.js (LTS Version)**: Download and install from [nodejs.org](https://nodejs.org/).
3.  **Git (Optional)**: If you use git for version control.

## Step-by-Step Migration

### 1. Copy the Project Files
Copy the entire `SVIT_Inventory` folder from the current machine to the new machine. You can use a USB drive, network share, or zip it up.

### 2. Clean Up Old Environment (Optional but Recommended)
On the **new machine**, inside the `SVIT_Inventory` folder, delete the following folders if they exist to ensure a clean setup:
*   `backend\venv` (The Python virtual environment)
*   `backend\__pycache__`
*   `frontend\node_modules`

### 3. Setup Backend (Server)
Open a terminal (Command Prompt or PowerShell) and navigate to the `backend` folder:

```bash
cd path\to\SVIT_Inventory\backend
```

Run the following commands:

```bash
# 1. Create a new virtual environment
python -m venv venv

# 2. Activate the virtual environment
# On Windows:
venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt
```

*Note: Your database (`instance/inventory.db`) is a file. Since you copied the whole folder, your data is already migrated!*

### 4. Setup Frontend (UI)
Open a new terminal and navigate to the `frontend` folder:

```bash
cd path\to\SVIT_Inventory\frontend
```

Run the following command to install dependencies:

```bash
npm install
```

### 5. Start the Application
You can now start the application just like before.

**Option A: Using the Start Script**
Double-click the `start_app.bat` file in the main `SVIT_Inventory` folder.

**Option B: Manual Start**
*   **Backend:** In the backend terminal (with venv activated): `python app.py`
*   **Frontend:** In the frontend terminal: `npm run dev`

## Troubleshooting
*   **Port Conflicts:** If ports 5000 or 5001 are in use, you may need to change them in `backend/app.py` and `frontend/vite.config.js`.
*   **Database Issues:** If you want to start fresh, delete the `backend/instance/inventory.db` file. The app will create a new empty one on startup.