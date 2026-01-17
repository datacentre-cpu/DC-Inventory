import { useState, useEffect } from 'react';
import api from '../utils/api';
import { Box, Settings, MapPin, Upload, Cpu, Download, FileText, Search, X, CheckSquare, Square } from 'lucide-react';
import DepartmentAssetTables from '../components/DepartmentAssetTables';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const AdvancedReports = () => {
    const [assets, setAssets] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [categoryFilter, setCategoryFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [purchaseYearFilter, setPurchaseYearFilter] = useState([]); // Multi-select array
    const [departments, setDepartments] = useState([]);
    const [departmentFilter, setDepartmentFilter] = useState([]); // Multi-select array
    const [activeSpecFilters, setActiveSpecFilters] = useState({});
    const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Mobile sidebar state

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [assetsRes, categoriesRes, deptsRes] = await Promise.all([
                api.get('/assets'),
                api.get('/categories'),
                api.get('/locations/departments')
            ]);
            setAssets(assetsRes.data);
            setCategories(categoriesRes.data);
            setDepartments(deptsRes.data);
        } catch (err) {
            console.error('Failed to fetch data', err);
        } finally {
            setLoading(false);
        }
    };

    // Toggle spec filter value (multi-select)
    const toggleSpecFilter = (field, value) => {
        const newFilters = { ...activeSpecFilters };
        if (!newFilters[field]) {
            newFilters[field] = [value];
        } else {
            if (newFilters[field].includes(value)) {
                newFilters[field] = newFilters[field].filter(v => v !== value);
                if (newFilters[field].length === 0) delete newFilters[field];
            } else {
                newFilters[field] = [...newFilters[field], value];
            }
        }
        setActiveSpecFilters(newFilters);
    };

    // Get unique values for a spec field
    const getUniqueSpecValues = (field) => {
        const values = new Set();
        assets.forEach(asset => {
            if (asset.category === categoryFilter && asset.specs && asset.specs[field]) {
                values.add(asset.specs[field]);
            }
        });
        return Array.from(values).sort();
    };

    // Toggle purchase year filter
    const toggleYearFilter = (year) => {
        if (purchaseYearFilter.includes(year)) {
            setPurchaseYearFilter(purchaseYearFilter.filter(y => y !== year));
        } else {
            setPurchaseYearFilter([...purchaseYearFilter, year]);
        }
    };

    // Toggle all years
    const toggleAllYears = () => {
        if (purchaseYearFilter.length === uniquePurchaseYears.length) {
            setPurchaseYearFilter([]);
        } else {
            setPurchaseYearFilter([...uniquePurchaseYears]);
        }
    };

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

    // Apply filters
    const filteredAssets = assets.filter(asset => {
        if (categoryFilter && asset.category !== categoryFilter) return false;
        if (statusFilter && asset.status !== statusFilter) return false;
        if (purchaseYearFilter.length > 0 && !purchaseYearFilter.includes(asset.purchase_year)) return false;
        if (departmentFilter.length > 0 && !departmentFilter.includes(asset.department_code)) return false;

        // Apply spec filters
        for (const [key, values] of Object.entries(activeSpecFilters)) {
            if (!asset.specs || !values.includes(asset.specs[key])) {
                return false;
            }
        }
        return true;
    });

    // Get unique purchase years
    const uniquePurchaseYears = [...new Set(assets.map(a => a.purchase_year).filter(Boolean))].sort().reverse();

    // Export to CSV
    const handleExportCSV = () => {
        const exportData = filteredAssets.map(asset => ({
            'SKU ID': asset.sku_id,
            'Serial Number': asset.serial_number || '',
            'Category': asset.category,
            'Make': asset.make || '',
            'Model': asset.model || '',
            'Status': asset.status,
            'Location': asset.location_path || '',
            'Purchase Year': asset.purchase_year || '',
            ...asset.specs
        }));

        if (exportData.length === 0) {
            alert('No assets to export');
            return;
        }

        const headers = Object.keys(exportData[0]);
        const csvContent = [
            headers.join(','),
            ...exportData.map(row =>
                headers.map(header => {
                    const value = row[header] || '';
                    return `"${value}"`;
                }).join(',')
            )
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SVIT_Advanced_Report_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    };

    // Export to PDF with institutional branding
    const handleExportPDF = () => {
        try {
            if (filteredAssets.length === 0) {
                alert('No assets to export');
                return;
            }

            const doc = new jsPDF('landscape');
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            // Header - Institutional Branding
            doc.setFontSize(16);
            doc.setFont('helvetica', 'bold');
            doc.text('Sardar Vallabhbhai Patel Institute of Technology-Vasad', pageWidth / 2, 15, { align: 'center' });

            // Sub-header - Report Type
            doc.setFontSize(12);
            doc.setFont('helvetica', 'normal');
            let reportType = 'Asset Report';
            if (categoryFilter) reportType += `: ${categoryFilter}`;
            if (statusFilter) reportType += ` - ${statusFilter}`;
            doc.text(reportType, pageWidth / 2, 22, { align: 'center' });

            // Filters Applied
            doc.setFontSize(9);
            let filtersText = 'Filters: ';
            const activeFilters = [];
            if (categoryFilter) activeFilters.push(`Category: ${categoryFilter}`);
            if (statusFilter) activeFilters.push(`Status: ${statusFilter}`);
            if (purchaseYearFilter.length > 0) activeFilters.push(`Purchase Year: ${purchaseYearFilter.join(', ')}`);
            if (Object.keys(activeSpecFilters).length > 0) {
                activeFilters.push(`Technical Specs: ${Object.keys(activeSpecFilters).length} filters`);
            }
            filtersText += activeFilters.length > 0 ? activeFilters.join(', ') : 'None';
            doc.text(filtersText, pageWidth / 2, 28, { align: 'center' });

            // Timestamp
            const timestamp = new Date().toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: 'Asia/Kolkata'
            });
            doc.text(`Report Generated On: ${timestamp}`, pageWidth / 2, 33, { align: 'center' });

            // Prepare table data
            const tableData = filteredAssets.map(asset => {
                const row = [
                    asset.sku_id,
                    asset.serial_number || '-',
                    asset.category,
                    asset.make || '-',
                    asset.model || '-',
                    asset.status,
                    asset.location_path || 'Unassigned',
                    asset.purchase_year || '-'
                ];

                // Add technical specs if category is selected
                if (categoryFilter && asset.specs) {
                    const currentCategory = categories.find(c => c.name === categoryFilter);
                    if (currentCategory && currentCategory.fields) {
                        currentCategory.fields.forEach(field => {
                            row.push(asset.specs[field] || '-');
                        });
                    }
                }

                return row;
            });

            // Table headers
            const headers = ['SKU ID', 'Serial', 'Category', 'Make', 'Model', 'Status', 'Location', 'Year'];

            // Add spec headers if category selected
            if (categoryFilter) {
                const currentCategory = categories.find(c => c.name === categoryFilter);
                if (currentCategory && currentCategory.fields) {
                    currentCategory.fields.forEach(field => {
                        headers.push(field.replace(/_/g, ' ').toUpperCase());
                    });
                }
            }

            // Generate table
            autoTable(doc, {
                head: [headers],
                body: tableData,
                startY: 38,
                styles: { fontSize: 8, cellPadding: 2 },
                headStyles: { fillColor: [99, 102, 241], fontStyle: 'bold' },
                alternateRowStyles: { fillColor: [248, 250, 252] },
                margin: { left: 10, right: 10 },
                didDrawPage: (data) => {
                    // Footer - Page numbers
                    const pageCount = doc.internal.getNumberOfPages();
                    doc.setFontSize(8);
                    doc.setFont('helvetica', 'normal');
                    doc.text(
                        `Page ${doc.internal.getCurrentPageInfo().pageNumber} of ${pageCount}`,
                        pageWidth / 2,
                        pageHeight - 10,
                        { align: 'center' }
                    );
                    doc.text(
                        'SVIT Centralized Inventory System',
                        pageWidth / 2,
                        pageHeight - 5,
                        { align: 'center' }
                    );
                }
            });

            // Save PDF
            const fileName = `SVIT_Asset_Report_${new Date().toISOString().split('T')[0]}.pdf`;
            doc.save(fileName);
        } catch (error) {
            console.error('PDF Export Error:', error);
            alert(`Failed to export PDF: ${error.message}. Please check the console for details.`);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <p className="text-slate-600">Loading reports...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-6">
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 md:p-6 mb-6">
                <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800 mb-2">Advanced Reports</h1>
                        <p className="text-sm text-slate-500">Generate detailed reports and export data • {filteredAssets.length} assets in current view</p>
                    </div>
                    <div className="flex gap-2 md:gap-3 w-full md:w-auto">
                        <button
                            onClick={handleExportCSV}
                            className="flex-1 flex items-center justify-center gap-2 bg-green-600 text-white px-4 md:px-6 py-2.5 md:py-3 rounded-xl hover:bg-green-700 shadow-md transition-all font-bold text-xs md:text-sm"
                        >
                            <Download size={18} />
                            <span className="hidden sm:inline">Export to </span>CSV
                        </button>
                        <button
                            onClick={handleExportPDF}
                            className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white px-4 md:px-6 py-2.5 md:py-3 rounded-xl hover:bg-red-700 shadow-md transition-all font-bold text-xs md:text-sm"
                        >
                            <FileText size={18} />
                            <span className="hidden sm:inline">Export to </span>PDF
                        </button>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-6">
                <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-3">
                        <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider">Report Filters</h3>
                        <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-1 animate-in slide-in-from-left duration-300">
                            <span className="text-[10px] font-black text-indigo-700 uppercase">Records:</span>
                            <span className="text-sm font-black text-indigo-900">{filteredAssets.length}</span>
                            <span className="text-[10px] font-bold text-indigo-400">/ {assets.length}</span>
                        </div>
                    </div>
                    {Object.keys(activeSpecFilters).length > 0 && (
                        <button
                            onClick={() => setActiveSpecFilters({})}
                            className="text-xs font-bold text-red-500 hover:text-red-700 flex items-center gap-1"
                        >
                            <X size={14} />
                            Clear All Spec Filters
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Basic Filters */}
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-2">Category</label>
                            <select
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                value={categoryFilter}
                                onChange={(e) => { setCategoryFilter(e.target.value); setActiveSpecFilters({}); }}
                            >
                                <option value="">All Categories</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.name}>{cat.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <label className="block text-xs font-semibold text-slate-600">Department</label>
                                {departmentFilter.length > 0 && (
                                    <span className="bg-indigo-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
                                        {departmentFilter.length}
                                    </span>
                                )}
                            </div>
                            <div className="border border-slate-200 rounded-lg p-3 max-h-48 overflow-y-auto bg-white mb-4">
                                {/* Select All Option */}
                                <label className="flex items-center gap-2 p-1.5 hover:bg-indigo-50 rounded cursor-pointer group mb-2 border-b border-slate-100 pb-2">
                                    <input
                                        type="checkbox"
                                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer"
                                        checked={departmentFilter.length === departments.length && departments.length > 0}
                                        onChange={toggleAllDepartments}
                                    />
                                    <span className="text-xs font-bold text-indigo-600">
                                        Select All Departments
                                    </span>
                                </label>
                                {/* Individual Dept Checkboxes */}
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
                                                <div className="flex-1">
                                                    <div className={`text-xs font-bold ${departmentFilter.includes(dept.code) ? 'text-indigo-700' : 'text-slate-600'}`}>
                                                        {dept.code}
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 font-medium truncate">{dept.name}</div>
                                                </div>
                                            </label>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-slate-400 italic text-center py-2">No departments available</p>
                                )}
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-2">Status</label>
                            <select
                                className="w-full px-4 py-2 border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                            >
                                <option value="">All Statuses</option>
                                <option value="Working">Working</option>
                                <option value="In Repair">In Repair</option>
                                <option value="Obsolete">Obsolete</option>
                            </select>
                        </div>
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <label className="block text-xs font-semibold text-slate-600">Purchase Year</label>
                                {purchaseYearFilter.length > 0 && (
                                    <span className="bg-indigo-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
                                        {purchaseYearFilter.length}
                                    </span>
                                )}
                            </div>
                            <div className="border border-slate-200 rounded-lg p-3 max-h-48 overflow-y-auto bg-white">
                                {/* Select All Option */}
                                <label className="flex items-center gap-2 p-1.5 hover:bg-indigo-50 rounded cursor-pointer group mb-2 border-b border-slate-100 pb-2">
                                    <input
                                        type="checkbox"
                                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer"
                                        checked={purchaseYearFilter.length === uniquePurchaseYears.length && uniquePurchaseYears.length > 0}
                                        onChange={toggleAllYears}
                                    />
                                    <span className="text-xs font-bold text-indigo-600">
                                        Select All Years
                                    </span>
                                </label>
                                {/* Individual Year Checkboxes */}
                                {uniquePurchaseYears.length > 0 ? (
                                    <div className="space-y-1.5">
                                        {uniquePurchaseYears.map(year => (
                                            <label key={year} className="flex items-center gap-2 p-1.5 hover:bg-indigo-50 rounded cursor-pointer group">
                                                <input
                                                    type="checkbox"
                                                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer"
                                                    checked={purchaseYearFilter.includes(year)}
                                                    onChange={() => toggleYearFilter(year)}
                                                />
                                                <span className={`text-xs font-medium ${purchaseYearFilter.includes(year) ? 'text-indigo-700 font-bold' : 'text-slate-600'}`}>
                                                    {year}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-slate-400 italic text-center py-2">No years available</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Technical Specification Multi-Select Filters */}
                    <div className="border-l border-slate-200 pl-6">
                        <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-3">Technical Specifications</h4>
                        {!categoryFilter ? (
                            <div className="text-center py-8 bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                <p className="text-xs text-slate-400">Select a category to filter by technical specs</p>
                            </div>
                        ) : (
                            <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
                                {(() => {
                                    const currentCategory = categories.find(c => c.name === categoryFilter);
                                    if (!currentCategory || !currentCategory.fields) return null;

                                    return currentCategory.fields.map(field => {
                                        const uniqueValues = getUniqueSpecValues(field);
                                        if (uniqueValues.length === 0) return null;

                                        return (
                                            <div key={field} className="pb-3 border-b border-slate-100 last:border-0">
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="text-xs font-bold text-slate-600 uppercase">{field.replace(/_/g, ' ')}</span>
                                                    {activeSpecFilters[field]?.length > 0 && (
                                                        <span className="bg-indigo-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
                                                            {activeSpecFilters[field].length}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                                                    {uniqueValues.map(val => (
                                                        <label key={val} className="flex items-center gap-2 p-1.5 hover:bg-indigo-50 rounded cursor-pointer group">
                                                            <input
                                                                type="checkbox"
                                                                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-0 cursor-pointer"
                                                                checked={activeSpecFilters[field]?.includes(val) || false}
                                                                onChange={() => toggleSpecFilter(field, val)}
                                                            />
                                                            <span className={`text-xs font-medium truncate ${activeSpecFilters[field]?.includes(val) ? 'text-indigo-700 font-bold' : 'text-slate-600'}`}>
                                                                {val}
                                                            </span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    });
                                })()}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Report Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {/* Asset Distribution Card */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                    <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Box size={16} className="text-indigo-600" />
                        Asset Distribution
                    </h3>
                    <div className="space-y-3">
                        {categories.map(cat => {
                            const count = filteredAssets.filter(a => a.category === cat.name).length;
                            const percentage = filteredAssets.length > 0 ? (count / filteredAssets.length * 100).toFixed(1) : 0;
                            return count > 0 ? (
                                <div key={cat.id} className="flex justify-between items-center">
                                    <span className="text-sm font-medium text-slate-700">{cat.name}</span>
                                    <div className="flex items-center gap-2">
                                        <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div className="h-full bg-indigo-600" style={{ width: `${percentage}%` }}></div>
                                        </div>
                                        <span className="text-xs font-bold text-slate-600 w-12 text-right">{count}</span>
                                    </div>
                                </div>
                            ) : null;
                        })}
                    </div>
                </div>

                {/* Status Summary Card */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                    <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Settings size={16} className="text-green-600" />
                        Status Summary
                    </h3>
                    <div className="space-y-4">
                        {['Working', 'In Repair', 'Obsolete'].map(status => {
                            const count = filteredAssets.filter(a => a.status === status).length;
                            const percentage = filteredAssets.length > 0 ? (count / filteredAssets.length * 100).toFixed(1) : 0;
                            return (
                                <div key={status}>
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-sm font-medium text-slate-700">{status}</span>
                                        <span className="text-xs font-bold text-slate-600">{count} ({percentage}%)</span>
                                    </div>
                                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className={`h-full ${status === 'Working' ? 'bg-green-500' : status === 'Obsolete' ? 'bg-red-500' : 'bg-amber-500'}`}
                                            style={{ width: `${percentage}%` }}
                                        ></div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Location Summary Card */}
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                    <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <MapPin size={16} className="text-blue-600" />
                        Top Locations
                    </h3>
                    <div className="space-y-3">
                        {(() => {
                            const locationCounts = {};
                            filteredAssets.forEach(asset => {
                                const loc = asset.location_path || 'Unassigned';
                                locationCounts[loc] = (locationCounts[loc] || 0) + 1;
                            });
                            return Object.entries(locationCounts)
                                .sort((a, b) => b[1] - a[1])
                                .slice(0, 5)
                                .map(([loc, count]) => (
                                    <div key={loc} className="flex justify-between items-center">
                                        <span className="text-xs font-medium text-slate-700 truncate max-w-[200px]" title={loc}>{loc}</span>
                                        <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded">{count}</span>
                                    </div>
                                ));
                        })()}
                    </div>
                </div>
            </div>

            {/* Technical Specifications Summary */}
            {
                categoryFilter && (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                        <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                            <Cpu size={20} className="text-indigo-600" />
                            Technical Specifications Summary - {categoryFilter}
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {(() => {
                                const currentCategory = categories.find(c => c.name === categoryFilter);
                                if (!currentCategory || !currentCategory.fields) return null;

                                return currentCategory.fields.map(field => {
                                    const values = {};
                                    filteredAssets.forEach(asset => {
                                        if (asset.specs && asset.specs[field]) {
                                            const val = asset.specs[field];
                                            values[val] = (values[val] || 0) + 1;
                                        }
                                    });

                                    const sortedValues = Object.entries(values).sort((a, b) => b[1] - a[1]);

                                    return sortedValues.length > 0 ? (
                                        <div key={field} className="border border-slate-200 rounded-xl p-4">
                                            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">{field.replace(/_/g, ' ')}</h4>
                                            <div className="space-y-2 max-h-40 overflow-y-auto">
                                                {sortedValues.map(([val, count]) => (
                                                    <div key={val} className="flex justify-between items-center text-xs">
                                                        <span className="text-slate-700 font-medium truncate max-w-[150px]" title={val}>{val}</span>
                                                        <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">{count}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ) : null;
                                });
                            })()}
                        </div>
                    </div>
                )
            }

            {/* Department & Year-wise Tables */}
            <div className="mt-8">
                <DepartmentAssetTables />
            </div>
        </div >
    );
};

export default AdvancedReports;