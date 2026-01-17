# Department-Based Access Control - User Guide

## 🎯 Overview

The SVIT Inventory System now supports **department-based access control**, allowing you to restrict Staff and Viewer users to specific departments while Admin users retain full access to all departments.

---

## 👥 User Roles

### 1. **Admin** 
- **Access**: All departments
- **Permissions**: Full access (Create, Read, Update, Delete)
- **Can see**: All assets, all locations, all reports
- **Can manage**: Users, departments, all assets

### 2. **Staff**
- **Access**: Assigned departments only
- **Permissions**: Create, Read, Update (NO Delete)
- **Can see**: Only assets in their authorized departments
- **Can do**: Add assets, edit assets, transfer assets within authorized departments

### 3. **Viewer**
- **Access**: Assigned departments only
- **Permissions**: Read Only
- **Can see**: Only assets in their authorized departments
- **Cannot**: Add, edit, delete, or transfer assets

---

## 📋 How to Assign Multiple Departments to a User

### Step 1: Login as Admin
- Go to `http://10.10.240.21:5000` (or your server IP)
- Login with admin credentials

### Step 2: Navigate to User Management
- Click **"Users"** in the sidebar
- You'll see a list of all users

### Step 3: Create or Edit a User

**To Create New User:**
1. Click **"Add User"** button (top right)
2. Fill in the details:
   - **Username**: Enter username
   - **Email**: Optional
   - **Password**: Set password
   - **Role**: Select **"Staff"** or **"Viewer"**

**To Edit Existing User:**
1. Click the **Edit icon** (pencil) next to the user
2. The form will open with current details

### Step 4: Assign Departments

When you select **Staff** or **Viewer** role, you'll see:

**"Authorized Departments"** section with:
- ✅ **"Select All Departments"** checkbox at the top
- ✅ Individual checkboxes for each department

**To assign multiple departments:**
1. Check the departments you want to authorize
   - Example: Check "CE AND CSD", "IT DEPT", "EC DEPT"
2. The user will have access to all checked departments

**To assign all departments:**
1. Check **"Select All Departments"**
2. All departments will be selected

**To remove a department:**
1. Uncheck the department
2. User will lose access to that department

### Step 5: Save
- Click **"Create User"** (for new) or **"Update User"** (for edit)
- The user now has access to the selected departments

---

## 📊 Example Scenarios

### Scenario 1: HOD of Computer Engineering
**User**: Prof. Sharma  
**Role**: Staff  
**Departments**: CE AND CSD  
**Can do**: 
- View all CE assets
- Add new CE assets
- Edit CE asset details
- Transfer CE assets within CE locations
- **Cannot**: See IT, EC, or other department assets

### Scenario 2: Multi-Department Coordinator
**User**: Mr. Patel  
**Role**: Staff  
**Departments**: CE AND CSD, IT DEPT, EC DEPT  
**Can do**:
- View assets from CE, IT, and EC
- Add/edit assets in any of these three departments
- Transfer assets between CE, IT, and EC
- **Cannot**: See or manage MCA, CIVIL, MECH assets

### Scenario 3: Department Viewer
**User**: Student Assistant  
**Role**: Viewer  
**Departments**: IT DEPT  
**Can do**:
- View all IT department assets (read-only)
- View IT asset details and history
- Generate reports for IT department
- **Cannot**: Add, edit, delete, or transfer any assets

### Scenario 4: System Administrator
**User**: admin  
**Role**: Admin  
**Departments**: (Not applicable - has access to all)  
**Can do**:
- Everything across all departments
- Manage users and assign departments
- Delete assets
- Full system control

---

## 🔍 What Users See

### Admin View:
- **Sidebar**: "Access Level: All Departments"
- **Assets Page**: All assets from all departments
- **Location Tree**: All departments visible
- **Reports**: Can filter and export all departments

### Staff View (CE, IT):
- **Sidebar**: "Access Level: CE AND CSD, IT DEPT"
- **Assets Page**: Only CE and IT assets
- **Location Tree**: Only CE and IT departments visible
- **Reports**: Can only see/export CE and IT data
- **Add Asset**: Can only add to CE or IT locations

### Viewer View (EC):
- **Sidebar**: "Access Level: EC DEPT"
- **Assets Page**: Only EC assets (read-only)
- **Location Tree**: Only EC department visible
- **Reports**: Can only view/export EC data
- **No Add/Edit buttons**: All modification buttons hidden

---

## 🎨 Visual Indicators

### In User Management Table:
- **Admin**: Purple badge "All Departments"
- **Staff/Viewer**: Blue badges showing each authorized department
  - Example: `CE AND CSD` `IT DEPT` `EC DEPT`

### In Sidebar:
- **Access Level** section shows authorized departments
- Color-coded badges:
  - Purple = Admin (All Departments)
  - Blue = Staff/Viewer (Specific departments)

---

## ⚙️ Technical Details

### How It Works:

1. **Database Storage**:
   - User table has `authorized_departments` field
   - Stores JSON array: `["CE AND CSD", "IT DEPT"]`

2. **Backend Filtering**:
   - All API calls automatically filter by user's departments
   - Staff/Viewer cannot access unauthorized data via API

3. **Frontend Filtering**:
   - Location tree shows only authorized departments
   - Asset lists pre-filtered by backend
   - UI elements disabled for unauthorized actions

---

## 🔐 Security Features

✅ **Horizontal Privilege Escalation Prevention**
- Staff cannot access other departments' data

✅ **Vertical Privilege Escalation Prevention**
- Viewer cannot modify data
- Staff cannot delete data

✅ **API-Level Protection**
- All routes check user permissions
- Unauthorized requests return 403 Forbidden

✅ **UI-Level Protection**
- Unauthorized options hidden
- Buttons disabled for restricted actions

---

## 📝 Best Practices

### 1. **Principle of Least Privilege**
- Only assign departments that users actually need
- Don't give Staff role if Viewer is sufficient

### 2. **Regular Audits**
- Review user permissions quarterly
- Remove access for users who change roles

### 3. **Department Naming**
- Use consistent department codes (e.g., "CE AND CSD", not "CE")
- Match codes in Location master

### 4. **Multiple Admins**
- Have at least 2 Admin users
- Don't rely on single admin account

### 5. **Password Security**
- Change default passwords immediately
- Use strong passwords for all users

---

## 🆘 Troubleshooting

### Issue: User can't see any assets
**Solution**: 
- Check if departments are assigned
- Verify department codes match Location master
- Ensure assets exist in those departments

### Issue: User can see but not edit
**Solution**:
- Check if role is "Viewer" (should be "Staff")
- Verify user is assigned to asset's department

### Issue: Changes not reflecting
**Solution**:
- Logout and login again
- Clear browser cache
- Check if backend was restarted after database changes

---

## 📞 Support

For assistance with department access control:
- **Contact**: DATACENTRE
- **Team**: Gaurang Patel / Brijesh Pandya

---

## ✅ Quick Reference

| Task | Steps |
|------|-------|
| Assign 1 department | Edit user → Select role → Check 1 department → Save |
| Assign multiple departments | Edit user → Select role → Check multiple departments → Save |
| Assign all departments | Edit user → Select role → Check "Select All" → Save |
| Remove department access | Edit user → Uncheck department → Save |
| View user's departments | Users page → See "Authorized Departments" column |
| Check own access | Sidebar → See "Access Level" section |

---

**Last Updated**: January 9, 2026  
**Version**: 1.0  
**System**: SVIT Inventory Management System