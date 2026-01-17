# SVIT Inventory Management System - Version 1.0
## Complete Setup and User Guide

---

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [Prerequisites](#prerequisites)
3. [Installation Guide](#installation-guide)
4. [Network Configuration](#network-configuration)
5. [How to Start](#how-to-start)
6. [User Guide](#user-guide)
7. [Architecture](#architecture)
8. [Troubleshooting](#troubleshooting)

---

## 🎯 System Overview

**SVIT Inventory Management System** is a comprehensive web-based solution for managing institutional assets at Sardar Vallabhbhai Patel Institute of Technology-Vasad.

### Key Features:
- ✅ **Asset Management**: Track computers, switches, printers, and smart boards
- ✅ **Location Hierarchy**: Organize assets by building → floor → room
- ✅ **Advanced Reporting**: Multi-select filters with CSV/PDF export
- ✅ **Maintenance Tracking**: Record and monitor asset maintenance
- ✅ **User Management**: Role-based access control (Admin/User)
- ✅ **Bulk Import**: Excel-based asset import functionality
- ✅ **Network Accessible**: Access from any PC on the local network

### Credits:
**Managed & Designed By:** Gaurang Patel / Brijesh Pandya, DATACENTRE

---

## 🔧 Prerequisites

### Software Requirements:
- **Python** 3.8 or higher
- **Node.js** 16.x or higher
- **npm** 8.x or higher
- **Modern Web Browser** (Chrome, Firefox, Edge)

### System Requirements:
- **RAM**: Minimum 4GB
- **Storage**: 500MB free space
- **Network**: Local network connectivity for multi-PC access

---

## 📥 Installation Guide

### Step 1: Backend Setup

```powershell
# Navigate to backend directory
cd D:\SVIT_Inventory\backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
.\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### Step 2: Frontend Setup

```powershell
# Navigate to frontend directory
cd D:\SVIT_Inventory\frontend

# Install dependencies
npm install
```

### Step 3: Database Initialization

The database will be automatically created on first run with default categories:
- Computer
- NetworkSwitch
- PrinterScanner
- SmartBoard

---

## 🌐 Network Configuration

### For Server PC (Hosting the Application):

1. **Find Your IP Address:**
```powershell
ipconfig
```
Look for "IPv4 Address" (e.g., 192.168.1.10)

2. **Configure Firewall:**
- Open Windows Firewall
- Allow incoming connections on ports **5000** (Frontend) and **5001** (Backend)

### For Client PCs (Accessing the Application):

1. **Access URL:**
```
http://[SERVER_IP]:5000
```
Example: `http://192.168.1.10:5000`

2. **Ensure Network Connectivity:**
- Both PCs must be on the same local network
- Ping the server PC to verify connectivity

---

## 🚀 How to Start

### Method 1: Using PowerShell (Recommended)

**Terminal 1 - Backend:**
```powershell
cd D:\SVIT_Inventory\backend
.\venv\Scripts\activate
python app.py
```
✅ Backend running on: `http://0.0.0.0:5001`

**Terminal 2 - Frontend:**
```powershell
cd D:\SVIT_Inventory\frontend
npm run dev
```
✅ Frontend running on: `http://0.0.0.0:5000`

### Method 2: Using Batch Files (Create These)

**start_backend.bat:**
```batch
@echo off
cd /d D:\SVIT_Inventory\backend
call venv\Scripts\activate
python app.py
pause
```

**start_frontend.bat:**
```batch
@echo off
cd /d D:\SVIT_Inventory\frontend
npm run dev
pause
```

### Default Login Credentials:

**Admin Account:**
- Username: `admin`
- Password: `admin123`

**User Account:**
- Username: `user`
- Password: `user123`

⚠️ **Important:** Change these passwords after first login!

---

## 📖 User Guide

### 1. Dashboard
- View KPI tiles (Total Assets, System Health, Recent Activity)
- Quick SKU search
- Visual analytics (charts and graphs)

### 2. Assets Management
- **Add Asset**: Click "Add Asset" button
- **Edit Asset**: Click on asset row → Edit icon
- **View Details**: Click on asset row → View icon
- **Transfer Asset**: Select asset → Transfer button
- **Maintenance**: Record maintenance activities
- **Import**: Bulk import from Excel (DEPARTMENT.xlsx format)

### 3. Locations
- Create hierarchical structure: Building → Floor → Room
- Assign assets to specific locations
- View location-wise asset distribution

### 4. Advanced Reports
**Filters:**
- Category (dropdown)
- Status (dropdown)
- Purchase Year (multi-select checkboxes)
- Technical Specifications (multi-select checkboxes)

**Export Options:**
- **CSV**: All data in spreadsheet format
- **PDF**: Institutional branded report with SVIT header

### 5. Users (Admin Only)
- Create new users
- Assign roles (Admin/User)
- Manage user permissions

---

## 🏗️ Architecture

### Technology Stack:

**Backend:**
- **Framework**: Flask (Python)
- **Database**: SQLite
- **Authentication**: JWT (JSON Web Tokens)
- **API**: RESTful architecture

**Frontend:**
- **Framework**: React 18
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Icons**: Lucide React
- **PDF Export**: jsPDF + jspdf-autotable

### Project Structure:

```
SVIT_Inventory/
├── backend/
│   ├── app.py              # Main application entry
│   ├── config.py           # Configuration
│   ├── models.py           # Database models
│   ├── auth.py             # Authentication
│   ├── routes/             # API routes
│   │   ├── asset_routes.py
│   │   ├── location_routes.py
│   │   ├── category_routes.py
│   │   ├── maintenance_routes.py
│   │   ├── user_routes.py
│   │   └── report_routes.py
│   └── requirements.txt    # Python dependencies
│
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   │   ├── Layout.jsx
│   │   │   └── InstitutionalHeader.jsx
│   │   ├── pages/          # Main pages
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Assets.jsx
│   │   │   ├── Locations.jsx
│   │   │   ├── AdvancedReports.jsx
│   │   │   └── Users.jsx
│   │   ├── context/        # React context
│   │   │   └── AuthContext.jsx
│   │   ├── utils/          # Utilities
│   │   │   └── api.js
│   │   └── App.jsx         # Main app component
│   ├── package.json        # Node dependencies
│   └── vite.config.js      # Vite configuration
│
└── README.md               # This file
```

### Database Schema:

**Tables:**
1. **users**: User accounts and roles
2. **assets**: Asset information and specifications
3. **locations**: Hierarchical location structure
4. **categories**: Asset categories and custom fields
5. **maintenance_records**: Maintenance history
6. **asset_transfers**: Transfer history

---

## 🔍 Troubleshooting

### Issue: Cannot access from other PCs

**Solution:**
1. Check firewall settings on server PC
2. Verify both PCs are on same network
3. Ping server PC: `ping [SERVER_IP]`
4. Ensure ports 5000 and 5001 are open

### Issue: Backend not starting

**Solution:**
1. Activate virtual environment: `.\venv\Scripts\activate`
2. Install dependencies: `pip install -r requirements.txt`
3. Check Python version: `python --version` (should be 3.8+)

### Issue: Frontend not starting

**Solution:**
1. Delete `node_modules` folder
2. Run: `npm install`
3. Check Node version: `node --version` (should be 16+)

### Issue: PDF export not working

**Solution:**
1. Clear browser cache: `Ctrl + Shift + R`
2. Check browser console for errors (F12)
3. Ensure jspdf packages are installed: `npm install jspdf jspdf-autotable`

### Issue: Login fails

**Solution:**
1. Check backend is running on port 5001
2. Verify credentials (default: admin/admin123)
3. Clear browser localStorage and try again

---

## 📞 Support

For technical support or feature requests, contact:
- **Gaurang Patel** - DATACENTRE
- **Brijesh Pandya** - DATACENTRE

---

## 📝 Version History

### Version 1.0 (January 2026)
- ✅ Complete asset management system
- ✅ Advanced reporting with multi-select filters
- ✅ PDF export with institutional branding
- ✅ Network accessibility
- ✅ Maintenance tracking
- ✅ Bulk import functionality
- ✅ Role-based access control

---

## 🎓 License

© 2026 Sardar Vallabhbhai Patel Institute of Technology-Vasad
All rights reserved.

---

**End of Documentation**