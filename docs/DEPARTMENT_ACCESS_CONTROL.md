# Department-Based Access Control - Backend Implementation Summary

## Overview
Implemented comprehensive department-based access control system allowing Staff and Viewer users to be restricted to specific departments while Admin retains full access.

---

## 1. Database Changes (models.py)

### User Model Updates:
- **Added Field**: `authorized_departments` (Text/JSON) - Stores array of department codes
- **Kept Field**: `dept_code` (String) - Maintained for backward compatibility
- **New Methods**:
  - `get_authorized_departments()` - Returns list of authorized department codes
  - `has_department_access(dept_code)` - Checks if user can access a specific department

### Asset Model Updates:
- **New Method**: `get_department_code()` - Returns department code from asset's location
- **Updated**: `to_dict()` now includes `department_code` field

---

## 2. Access Control System (department_access.py)

### New File Created: `backend/department_access.py`

**Functions:**
1. **`department_access_required(allowed_actions)`** - Decorator for route protection
   - Enforces role-based method restrictions
   - Viewer: GET only
   - Staff: GET, POST, PUT (no DELETE)
   - Admin: All methods

2. **`filter_assets_by_department(assets, user)`** - Filters asset list by user's departments
   - Admin: Returns all assets
   - Staff/Viewer: Returns only assets in authorized departments

3. **`can_access_asset(asset, user)`** - Checks if user can access specific asset
   - Admin: Always True
   - Staff/Viewer: Checks department match

---

## 3. Updated Routes

### Asset Routes (routes/asset_routes.py)

**GET /api/assets**
- Filters assets based on user's authorized departments
- Staff/Viewer see only their department's assets
- Admin sees all assets

**POST /api/assets**
- Checks if user has access to target location's department
- Prevents creating assets in unauthorized departments

**PUT /api/assets/<id>**
- Verifies user has access to asset's current department
- Verifies user has access to new location's department (if changing)
- Prevents unauthorized transfers

**POST /api/assets/transfer**
- Checks access to both source and target departments
- Skips assets user doesn't have access to

**GET /api/assets/<id>/logs**
- Verifies user has access to asset before showing logs

### Location Routes (routes/location_routes.py)

**GET /api/locations**
- Filters location tree by user's authorized departments
- Staff/Viewer see only their departments in the tree
- Admin sees full tree

**GET /api/locations/departments** (NEW)
- Returns all departments for multi-select dropdown
- Used in User Management UI

### User Routes (routes/user_routes.py)

**POST /api/users**
- Accepts `authorized_departments` array in request
- Stores as JSON string in database

**PUT /api/users/<id>**
- Updates `authorized_departments` field
- Converts array to JSON string

---

## 4. Database Migration

### Migration Script: `backend/migrate_departments.py`

**Purpose**: Migrate existing users from single `dept_code` to `authorized_departments`

**Usage**:
```bash
cd backend
python migrate_departments.py
```

**What it does**:
- Reads all existing users
- Converts `dept_code` to `authorized_departments` array
- Example: `dept_code='CE'` becomes `authorized_departments='["CE"]'`

---

## 5. Access Control Matrix

| Role   | View Assets | Add Assets | Edit Assets | Delete Assets | Transfer Assets | Departments |
|--------|-------------|------------|-------------|---------------|-----------------|-------------|
| Admin  | All         | All        | All         | All           | All             | All         |
| Staff  | Authorized  | Authorized | Authorized  | None          | Authorized      | Assigned    |
| Viewer | Authorized  | None       | None        | None          | None            | Assigned    |

---

## 6. API Changes Summary

### New Fields in Responses:

**User Object**:
```json
{
  "id": 1,
  "username": "john",
  "role": "Staff",
  "dept_code": "CE",
  "authorized_departments": ["CE", "IT"]  // NEW
}
```

**Asset Object**:
```json
{
  "id": 1,
  "sku_id": "SVIT/CPU/2026/001",
  "location_path": "CE/GF/LAB1",
  "department_code": "CE"  // NEW
}
```

### New Endpoints:

**GET /api/locations/departments**
- Returns: `[{id, code, name}, ...]`
- Purpose: Populate department multi-select dropdown

---

## 7. Security Features

### Implemented Protections:

1. **Horizontal Privilege Escalation Prevention**
   - Staff cannot access other departments' assets
   - Viewer cannot modify any data

2. **Vertical Privilege Escalation Prevention**
   - Role-based method restrictions (GET/POST/PUT/DELETE)
   - Decorator-based enforcement

3. **Data Leakage Prevention**
   - Location tree filtered by authorized departments
   - Asset lists filtered before returning to client

4. **Transfer Protection**
   - Cannot transfer assets between unauthorized departments
   - Cannot view transfer history of unauthorized assets

---

## 8. Backward Compatibility

- `dept_code` field retained in User model
- Migration script converts old data to new format
- `get_authorized_departments()` falls back to `dept_code` if `authorized_departments` is null

---

## 9. Testing Checklist

### Admin User:
- [ ] Can see all departments in location tree
- [ ] Can see all assets regardless of department
- [ ] Can create/edit/delete users with department assignments
- [ ] Can transfer assets between any departments

### Staff User (CE, IT):
- [ ] Sees only CE and IT in location tree
- [ ] Sees only CE and IT assets in asset list
- [ ] Can add assets to CE or IT locations
- [ ] Can edit assets in CE or IT
- [ ] Can transfer assets within CE/IT
- [ ] Cannot delete assets
- [ ] Cannot see other departments' data

### Viewer User (CE):
- [ ] Sees only CE in location tree
- [ ] Sees only CE assets (read-only)
- [ ] Cannot add/edit/delete assets
- [ ] Cannot transfer assets
- [ ] GET requests work, POST/PUT/DELETE blocked

---

## 10. Next Steps (Frontend)

1. Update User Management UI
   - Add multi-select dropdown for departments
   - Fetch departments from `/api/locations/departments`
   - Send `authorized_departments` array on create/update

2. Update AuthContext
   - Store user's `authorized_departments` in context
   - Make available to all components

3. Update Layout Component
   - Add "Access Level" badge showing authorized departments
   - Example: "Access: CE, IT"

4. Update Assets Page
   - No changes needed (filtering handled by backend)
   - Location tree automatically filtered

5. Update Reports Page
   - No changes needed (filtering handled by backend)

---

## Files Modified/Created:

### Modified:
- `backend/models.py` - User and Asset models
- `backend/routes/asset_routes.py` - Department filtering
- `backend/routes/location_routes.py` - Tree filtering + departments endpoint
- `backend/routes/user_routes.py` - authorized_departments support

### Created:
- `backend/department_access.py` - Access control functions
- `backend/migrate_departments.py` - Database migration script

---

## Deployment Instructions:

1. **Stop Backend Server**
2. **Run Migration**:
   ```bash
   cd backend
   python migrate_departments.py
   ```
3. **Restart Backend Server**
4. **Test with different user roles**

---

**Implementation Status**: ✅ Backend Complete
**Next Phase**: Frontend UI Updates