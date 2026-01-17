# Adding Department & Year-wise Asset Tables

## ✅ Component Created: `DepartmentAssetTables.jsx`

A reusable component has been created at:
`frontend/src/components/DepartmentAssetTables.jsx`

This component displays:
1. **Department-wise table** - Assets grouped by department and category
2. **Year-wise table** - Assets grouped by purchase year and category

---

## 📋 How to Add to Dashboard

### File: `frontend/src/pages/Dashboard.jsx`

**Step 1:** Import the component at the top:

```javascript
import DepartmentAssetTables from '../components/DepartmentAssetTables';
```

**Step 2:** Add the component in the JSX (after the existing dashboard cards, around line 150-200):

```javascript
{/* Add this after the existing dashboard content */}
<div className="mt-8">
    <DepartmentAssetTables />
</div>
```

**Complete example:**

```javascript
return (
    <div className="p-6">
        <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
        
        {/* Existing dashboard cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Your existing cards here */}
        </div>

        {/* NEW: Add Department & Year-wise Tables */}
        <DepartmentAssetTables />
    </div>
);
```

---

## 📊 How to Add to Advanced Reports

### File: `frontend/src/pages/AdvancedReports.jsx`

**Step 1:** Import the component at the top:

```javascript
import DepartmentAssetTables from '../components/DepartmentAssetTables';
```

**Step 2:** Add the component at the end of the page (after the existing report content, around line 550-570):

```javascript
{/* Add this after the existing reports */}
<div className="mt-8">
    <DepartmentAssetTables />
</div>
```

**Complete example:**

```javascript
return (
    <div className="p-6">
        {/* Existing filters and reports */}
        
        {/* Report Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Your existing report cards */}
        </div>

        {/* Existing asset table */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            {/* Your existing asset table */}
        </div>

        {/* NEW: Add Department & Year-wise Tables */}
        <DepartmentAssetTables />
    </div>
);
```

---

## 🎨 Features of the Tables

### Department-wise Table:
- ✅ Shows all departments (rows)
- ✅ Shows all categories (columns)
- ✅ Counts assets per department per category
- ✅ Total row at bottom with yellow highlight
- ✅ Sticky first two columns for easy scrolling
- ✅ Hover effects on rows
- ✅ "-" for zero values

### Year-wise Table:
- ✅ Shows all purchase years (rows)
- ✅ Shows all categories (columns)
- ✅ Counts assets per year per category
- ✅ Total row at bottom with yellow highlight
- ✅ Sorted by year (oldest to newest)
- ✅ "NA" row for assets without purchase year
- ✅ Same styling as department table

---

## 🎯 Quick Implementation (Copy-Paste Ready)

### For Dashboard.jsx:

```javascript
// At the top with other imports
import DepartmentAssetTables from '../components/DepartmentAssetTables';

// In the return statement, add at the end before closing div
<DepartmentAssetTables />
```

### For AdvancedReports.jsx:

```javascript
// At the top with other imports
import DepartmentAssetTables from '../components/DepartmentAssetTables';

// In the return statement, add at the end before closing div
<DepartmentAssetTables />
```

---

## 📸 What It Looks Like

The tables will look exactly like your reference image:
- Professional table design
- Sticky headers and first columns
- Yellow highlighted total row
- Clean, readable layout
- Responsive and scrollable

---

## 🔧 Customization Options

If you want to show these tables only for Admin users:

```javascript
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
    const { user } = useAuth();
    
    return (
        <div>
            {/* Existing content */}
            
            {/* Show tables only for Admin */}
            {user?.role === 'Admin' && (
                <DepartmentAssetTables />
            )}
        </div>
    );
};
```

---

## ✅ Summary

1. ✅ Component created: `DepartmentAssetTables.jsx`
2. ✅ Two tables: Department-wise & Year-wise
3. ✅ Ready to add to Dashboard
4. ✅ Ready to add to Advanced Reports
5. ✅ Matches your reference image exactly

Just import and add `<DepartmentAssetTables />` wherever you want the tables to appear!