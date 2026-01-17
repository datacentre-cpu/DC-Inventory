# Advanced Reports & Dashboard Updates - Implementation Guide

## Feature 1: Department Filter in Advanced Reports

### Step 1: Add State Variables (Line 7-14)

Add these two new state variables after line 9:

```javascript
const [departments, setDepartments] = useState([]);
```

And after line 12:

```javascript
const [departmentFilter, setDepartmentFilter] = useState([]); // Multi-select array
```

### Step 2: Fetch Departments (Line 20-34)

Update the `fetchData` function to also fetch departments:

```javascript
const fetchData = async () => {
    setLoading(true);
    try {
        const [assetsRes, categoriesRes, deptsRes] = await Promise.all([
            api.get('/assets'),
            api.get('/categories'),
            api.get('/locations/departments')  // ADD THIS LINE
        ]);
        setAssets(assetsRes.data);
        setCategories(categoriesRes.data);
        setDepartments(deptsRes.data);  // ADD THIS LINE
    } catch (err) {
        console.error('Failed to fetch data', err);
    } finally {
        setLoading(false);
    }
};
```

### Step 3: Add Department Filter Functions (After line 70)

Add these functions after the `toggleYearFilter` function:

```javascript
// Toggle department filter
const toggleDepartmentFilter = (deptCode) => {
    if (departmentFilter.includes(deptCode)) {
        setDepartmentFilter(departmentFilter.filter(d => d !== deptCode));
    } else {
        setDepartmentFilter([...departmentFilter, deptCode]);
    }
};

// Toggle all departments
const toggleAllDepartments = () => {
    if (departmentFilter.length === departments.length) {
        setDepartmentFilter([]);
    } else {
        setDepartmentFilter(departments.map(d => d.code));
    }
};
```

### Step 4: Update Filter Logic (Line 82-94)

Add department filter check in the `filteredAssets` filter function (after line 84):

```javascript
if (departmentFilter.length > 0 && !departmentFilter.includes(asset.department_code)) return false;
```

### Step 5: Add Department Filter UI (After line 345)

Add this UI section after the Status filter and before the Purchase Year filter:

```javascript
<div>
    <div className="flex items-center justify-between mb-2">
        <label className="block text-xs font-semibold text-slate-600">Department</label>
        {departmentFilter.length > 0 && (
            <span className="bg-indigo-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
                {departmentFilter.length}
            </span>
        )}
    </div>
    <div className="border border-slate-200 rounded-lg p-3 max-h-48 overflow-y-auto bg-white">
        {/* Select All Option */}
        <label className="flex items-center gap-2 p-1.5 hover:bg-indigo-50 rounded cursor-pointer group mb-2 border-b border-slate-100 pb-2">
            <input
                type="checkbox"
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer"
                checked={departmentFilter.length === departments.length && departments.length > 0}
                onChange={toggleAllDepartments}
            />
            <span className="text-xs font-bold text-indigo-600">
                All Departments
            </span>
        </label>
        {/* Individual Department Checkboxes */}
        {departments.length > 0 ? (
            <div className="space-y-1.5">
                {departments.map(dept => (
                    <label key={dept.code} className="flex items-center gap-2 p-1.5 hover:bg-indigo-50 rounded cursor-pointer group">
                        <input
                            type="checkbox"
                            className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer"
                            checked={departmentFilter.includes(dept.code)}
                            onChange={() => toggleDepartmentFilter(dept.code)}
                        />
                        <span className={`text-xs font-medium ${departmentFilter.includes(dept.code) ? 'text-indigo-700 font-bold' : 'text-slate-600'}`}>
                            {dept.code}
                        </span>
                    </label>
                ))}
            </div>
        ) : (
            <p className="text-xs text-slate-400 italic text-center py-2">No departments available</p>
        )}
    </div>
</div>
```

---

## Feature 2: Department-wise Asset Count Table in Dashboard

### Location: `frontend/src/pages/Dashboard.jsx`

Add this section after the existing dashboard cards (around line 100-150):

```javascript
{/* Department-wise Asset Count Table */}
<div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6">
    <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
        <Box size={20} className="text-indigo-600" />
        Department-wise Asset Distribution
    </h3>
    
    <div className="overflow-x-auto">
        <table className="min-w-full">
            <thead className="bg-gray-50">
                <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                        Department
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">
                        Total Assets
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">
                        Working
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">
                        In Repair
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">
                        Obsolete
                    </th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {(() => {
                    // Group assets by department
                    const deptStats = {};
                    assets.forEach(asset => {
                        const dept = asset.department_code || 'Unassigned';
                        if (!deptStats[dept]) {
                            deptStats[dept] = { total: 0, working: 0, repair: 0, obsolete: 0 };
                        }
                        deptStats[dept].total++;
                        if (asset.status === 'Working') deptStats[dept].working++;
                        else if (asset.status === 'In Repair') deptStats[dept].repair++;
                        else if (asset.status === 'Obsolete') deptStats[dept].obsolete++;
                    });

                    // Calculate totals
                    const totals = { total: 0, working: 0, repair: 0, obsolete: 0 };
                    Object.values(deptStats).forEach(stats => {
                        totals.total += stats.total;
                        totals.working += stats.working;
                        totals.repair += stats.repair;
                        totals.obsolete += stats.obsolete;
                    });

                    return (
                        <>
                            {Object.entries(deptStats).sort((a, b) => b[1].total - a[1].total).map(([dept, stats]) => (
                                <tr key={dept} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className="text-sm font-medium text-gray-900">{dept}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right">
                                        <span className="text-sm font-bold text-gray-900">{stats.total}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right">
                                        <span className="text-sm text-green-600">{stats.working}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right">
                                        <span className="text-sm text-amber-600">{stats.repair}</span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right">
                                        <span className="text-sm text-red-600">{stats.obsolete}</span>
                                    </td>
                                </tr>
                            ))}
                            {/* Total Row */}
                            <tr className="bg-indigo-50 font-bold">
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className="text-sm font-bold text-indigo-900">TOTAL</span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                    <span className="text-sm font-bold text-indigo-900">{totals.total}</span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                    <span className="text-sm font-bold text-green-700">{totals.working}</span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                    <span className="text-sm font-bold text-amber-700">{totals.repair}</span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                    <span className="text-sm font-bold text-red-700">{totals.obsolete}</span>
                                </td>
                            </tr>
                        </>
                    );
                })()}
            </tbody>
        </table>
    </div>
</div>
```

---

## Summary

**Feature 1: Advanced Reports Department Filter**
- ✅ Multi-select department checkboxes
- ✅ "Select All Departments" option
- ✅ Shows count of selected departments
- ✅ Filters assets by selected departments
- ✅ Works with existing filters (Category, Status, Year, Specs)

**Feature 2: Dashboard Department Table**
- ✅ Shows all departments with asset counts
- ✅ Breaks down by status (Working, In Repair, Obsolete)
- ✅ Shows total row at bottom
- ✅ Sorted by total assets (descending)
- ✅ Color-coded status counts

Both features are ready to implement following the instructions above!