import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { Search, Filter, Box, MapPin, Plus, Upload, Edit2, Trash2, Save, X, Cpu, Network, Printer, Monitor, History, Clock, Settings, List, ArrowRightLeft, CheckSquare, Square, Eye, Wrench } from 'lucide-react';

const Assets = () => {
    const { user } = useAuth();
    const [assets, setAssets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [categories, setCategories] = useState([]);
    const [categoryFilter, setCategoryFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [showImport, setShowImport] = useState(false);
    const [importCategory, setImportCategory] = useState('Computer');
    const [importFile, setImportFile] = useState(null);
    const [importResult, setImportResult] = useState(null);

    const location = useLocation();

    // Modal & Form State
    const [showModal, setShowModal] = useState(false);
    const [showCatModal, setShowCatModal] = useState(false);
    const [showViewModal, setShowViewModal] = useState(false);
    const [showMaintenanceModal, setShowMaintenanceModal] = useState(false); // Maintenance Modal
    const [modalMode, setModalMode] = useState('add');
    const [selectedAsset, setSelectedAsset] = useState(null);
    const [showHistory, setShowHistory] = useState(false);

    const [assetLogs, setAssetLogs] = useState([]);
    const [maintenanceLogs, setMaintenanceLogs] = useState([]); // Maintenance Logs
    const [maintForm, setMaintForm] = useState({
        type: 'Repair', description: '', cost: '', vendor: '', new_specs: {}
    });

    // Transfer State
    const [showTransferModal, setShowTransferModal] = useState(false);
    const [selectedAssets, setSelectedAssets] = useState(new Set());
    const [transferLocation, setTransferLocation] = useState('');
    const [transferRemarks, setTransferRemarks] = useState('');

    // New Category Form
    const [newCatName, setNewCatName] = useState('');

    const [newCatFields, setNewCatFields] = useState(''); // Comma separated
    const [editingCategory, setEditingCategory] = useState(null);
    const [isNewCategory, setIsNewCategory] = useState(false);
    const [tempNewCatName, setTempNewCatName] = useState('');
    const [tempNewCatFields, setTempNewCatFields] = useState('');
    const [newCustomField, setNewCustomField] = useState('');
    const [showAddField, setShowAddField] = useState(false);

    // Locations for dropdown
    const [locations, setLocations] = useState([]);

    const initialFormState = {
        sku_id: '', category: '', make: '', model: '', status: 'Working',
        location_id: '', purchase_year: '', serial_number: '', warranty_expiry: '',
        specs: {} // Dynamic specs container
    };

    const [formData, setFormData] = useState(initialFormState);
    const searchRef = useRef(null);

    const [showStatusQuickFilter, setShowStatusQuickFilter] = useState(false);
    const [showTechQuickFilter, setShowTechQuickFilter] = useState(false);

    const resetForm = () => {
        setFormData(initialFormState);
        setIsNewCategory(false);
        setTempNewCatName('');
        setTempNewCatFields('');
        setShowAddField(false);
        setNewCustomField('');
    };

    // ... (useEffect and fetch functions remain same)

    // Filter & UI State
    const [activeSpecFilters, setActiveSpecFilters] = useState({}); // Now stores { key: [values] }
    const [expandedAssetIds, setExpandedAssetIds] = useState(new Set());
    const [showSpecFilters, setShowSpecFilters] = useState(true); // Default to true or let user toggle
    const [filterSearchTerms, setFilterSearchTerms] = useState({}); // Search within filter groups
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    // Helper to toggle asset expansion
    const toggleExpandAsset = (id) => {
        const newSet = new Set(expandedAssetIds);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setExpandedAssetIds(newSet);
    };

    // Helper to toggle spec filters (Multi-select)
    const toggleSpecFilter = (key, value) => {
        const newFilters = { ...activeSpecFilters };
        if (!newFilters[key]) {
            newFilters[key] = [value];
        } else {
            if (newFilters[key].includes(value)) {
                newFilters[key] = newFilters[key].filter(v => v !== value);
                if (newFilters[key].length === 0) delete newFilters[key];
            } else {
                newFilters[key] = [...newFilters[key], value];
            }
        }
        setActiveSpecFilters(newFilters);
    };

    // Helper to get unique values for a spec key
    const getUniqueSpecValues = (key) => {
        const values = new Set();
        const normalizedKey = key.toLowerCase().trim();
        const normalizedCat = categoryFilter.toLowerCase().trim();

        assets.forEach(asset => {
            if (asset.category && asset.category.toLowerCase().trim() === normalizedCat && asset.specs) {
                // Find value by case-insensitive key
                const actualKey = Object.keys(asset.specs).find(k => k.toLowerCase().trim() === normalizedKey);
                if (actualKey) {
                    const val = asset.specs[actualKey];
                    if (val !== undefined && val !== null && val !== '') {
                        values.add(val.toString().trim());
                    }
                }
            }
        });
        return Array.from(values).sort();
    };

    const getTopSpecValuePairs = () => {
        const counts = new Map();
        assets.forEach(asset => {
            if (asset.specs) {
                Object.entries(asset.specs).forEach(([key, val]) => {
                    if (val && val.toString().trim() && key !== 'warranty_expiry') {
                        const serialized = JSON.stringify({ key, val });
                        counts.set(serialized, (counts.get(serialized) || 0) + 1);
                    }
                });
            }
        });
        return Array.from(counts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([serialized, count]) => ({ ...JSON.parse(serialized), count }));
    };

    const handlePurgeCategory = async (cat) => {
        const confirm1 = window.confirm(`Warning: This will permanently delete the "${cat.name}" category and all associated assets. This cannot be undone.`);
        if (!confirm1) return;

        const confirmType = window.prompt(`Type DELETE to confirm the purge of category "${cat.name}":`);
        if (confirmType !== 'DELETE') {
            alert("Purge cancelled. You must type DELETE exactly.");
            return;
        }

        try {
            await api.delete(`/categories/${cat.id}/purge`);
            setShowCatModal(false);
            fetchCategories();
            fetchAssets();
            alert(`Category ${cat.name} and its assets purged.`);
        } catch (err) {
            alert(err.response?.data?.error || 'Purge failed');
        }
    };

    const toggleSelectAll = () => {
        if (selectedAssets.size === assets.length) {
            setSelectedAssets(new Set());
        } else {
            setSelectedAssets(new Set(assets.map(a => a.id)));
        }
    };

    const toggleSelect = (id) => {
        const newSet = new Set(selectedAssets);
        if (newSet.has(id)) newSet.delete(id);
        else newSet.add(id);
        setSelectedAssets(newSet);
    };

    const filteredAssets = assets.filter(asset => {
        if (categoryFilter && asset.category !== categoryFilter) return false;
        if (statusFilter && asset.status !== statusFilter) return false;

        // Apply Spec Filters (Multi-select logic)
        for (const [key, values] of Object.entries(activeSpecFilters)) {
            if (!asset.specs || !values.includes(asset.specs[key])) {
                return false;
            }
        }
        return true;
    });

    const getTechSnippet = (asset) => {
        if (!asset.specs) return '';
        const keys = ['cpu', 'ram', 'hdd', 'ssd', 'storage', 'ports', 'speed', 'resolution', 'lumens', 'type'];
        const parts = [];
        Object.entries(asset.specs).forEach(([key, value]) => {
            if (keys.some(k => key.toLowerCase().includes(k)) && value) {
                parts.push(value);
            }
        });
        return [...new Set(parts)].slice(0, 3).join(' | ');
    };




    // ...



    useEffect(() => {
        fetchCategories();
        fetchLocations();
        if (location.state?.statusFilter) {
            setStatusFilter(location.state.statusFilter);
        }
    }, [location.state]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            fetchAssets();
        }, 500);
        return () => clearTimeout(delayDebounceFn);
    }, [searchTerm, categoryFilter, statusFilter]);

    const fetchCategories = async () => {
        try {
            const res = await api.get('/categories');
            setCategories(res.data);
            if (res.data.length > 0 && !formData.category) {
                setFormData(prev => ({ ...prev, category: res.data[0].name }));
            }
        } catch (err) {
            console.error("Failed to fetch categories", err);
        }
    };

    const fetchAssets = async () => {
        setLoading(true);
        try {
            const params = {};
            if (categoryFilter) params.category = categoryFilter;
            if (searchTerm) params.search = searchTerm; // Server-side deep search

            const res = await api.get('/assets', { params });
            let data = res.data;

            // Client-side status filter (can be moved to backend later)
            if (statusFilter) {
                data = data.filter(a => a.status === statusFilter);
            }
            setAssets(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchLocations = async () => {
        try {
            const res = await api.get('/locations');
            const flatLocs = [];
            const traverse = (node, path = '') => {
                // Use short code for departments if available
                const displayName = (node.type === 'dept' && node.code) ? node.code : node.name;
                const currentPath = path ? `${path} / ${displayName}` : displayName;

                if (node.children && node.children.length > 0) {
                    node.children.forEach(child => traverse(child, currentPath));
                } else {
                    flatLocs.push({ id: node.id, name: currentPath, type: node.type });
                }
            };
            res.data.forEach(dept => traverse(dept));
            setLocations(flatLocs);
        } catch (err) {
            console.error(err);
        }
    };

    const handleImport = async (e) => {
        e.preventDefault();
        if (!importFile) return;
        const data = new FormData();
        data.append('file', importFile);
        try {
            const res = await api.post(`/import/${importCategory}`, data, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setImportResult({ success: true, message: res.data.message });
            fetchAssets();
            setShowImport(false);
        } catch (err) {
            const errorMsg = err.response?.data?.message || err.response?.data?.error || 'Import failed';
            const details = err.response?.data?.errors ? ': ' + err.response.data.errors.join(', ') : '';
            setImportResult({ success: false, message: `${errorMsg}${details}` });
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this asset?')) return;
        try {
            await api.delete(`/assets/${id}`);
            fetchAssets();
        } catch (err) {
            alert('Failed to delete asset');
        }
    };

    const handleAddCategory = async (e) => {
        e.preventDefault();
        try {
            const fields = newCatFields.split(',').map(f => f.trim()).filter(f => f);

            if (editingCategory) {
                await api.put(`/categories/${editingCategory.id}`, { name: newCatName, fields });
                setEditingCategory(null);
            } else {
                await api.post('/categories', { name: newCatName, fields });
            }

            setShowCatModal(false);
            setNewCatName('');
            setNewCatFields('');
            fetchCategories();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to save category');
        }
    };

    const handleEditCategory = (cat) => {
        setEditingCategory(cat);
        setNewCatName(cat.name);
        setNewCatFields(cat.fields.join(', '));
    };

    const handleCancelEdit = () => {
        setEditingCategory(null);
        setNewCatName('');
        setNewCatFields('');
    };

    const handleTransfer = async (e) => {
        e.preventDefault();
        if (!transferLocation || !transferRemarks) {
            alert('Location and Remarks are required');
            return;
        }

        const assetIds = selectedAsset ? [selectedAsset.id] : Array.from(selectedAssets);

        try {
            await api.post('/assets/transfer', {
                asset_ids: assetIds,
                location_id: transferLocation,
                remarks: transferRemarks
            });
            setShowTransferModal(false);
            setSelectedAssets(new Set());
            setSelectedAsset(null);
            setTransferLocation('');
            setTransferRemarks('');
            fetchAssets();
        } catch (err) {
            alert(err.response?.data?.error || 'Transfer failed');
        }
    };

    const handleBulkDelete = async () => {
        if (!window.confirm(`Are you sure you want to delete ${selectedAssets.size} assets? This action cannot be undone.`)) return;

        try {
            await api.post('/assets/bulk-delete', { asset_ids: Array.from(selectedAssets) });
            setSelectedAssets(new Set());
            fetchAssets();
        } catch (err) {
            alert(err.response?.data?.error || 'Bulk delete failed');
        }
    };

    const handleBulkObsolete = async () => {
        if (!window.confirm(`Mark ${selectedAssets.size} assets as Obsolete?`)) return;

        try {
            const promises = Array.from(selectedAssets).map(id =>
                api.put(`/assets/${id}`, { status: 'Obsolete' })
            );
            await Promise.all(promises);

            setSelectedAssets(new Set());
            fetchAssets();
        } catch (err) {
            alert('Failed to update status');
        }
    };






    const openTransfer = (asset = null) => {
        if (asset) {
            setSelectedAsset(asset);
        }
        setTransferLocation('');
        setTransferRemarks('');
        setShowTransferModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.category) {
            alert("Please select or create a category");
            return;
        }
        try {
            // If it's a new category, create it first
            if (isNewCategory && tempNewCatName) {
                try {
                    const catFields = tempNewCatFields.split(',').map(f => f.trim()).filter(f => f);
                    await api.post('/categories', { name: tempNewCatName, fields: catFields });
                    await fetchCategories();
                } catch (catErr) {
                    console.warn("Category creation failed or already exists:", catErr);
                    // We continue anyway, as the category might already exist
                }
            }

            const payload = {
                sku_id: formData.sku_id,
                category: formData.category,
                make: formData.make,
                model: formData.model,
                serial_number: formData.serial_number,
                status: formData.status,
                location_id: formData.location_id,
                purchase_year: formData.purchase_year,
                specs: formData.specs
            };

            if (modalMode === 'add') {
                await api.post('/assets', payload);
            } else {
                await api.put(`/assets/${selectedAsset.id}`, payload);
            }
            setShowModal(false);
            resetForm();
            fetchAssets();
        } catch (err) {
            const errorMsg = err.response?.data?.error || err.response?.data?.msg || err.message || 'Operation failed';
            alert(`Error: ${errorMsg}`);
        }
    };

    const openEdit = (asset) => {
        setModalMode('edit');
        setSelectedAsset(asset);

        setFormData({
            sku_id: asset.sku_id,
            category: asset.category,
            make: asset.make || '',
            model: asset.model || '',
            serial_number: asset.serial_number || '',
            status: asset.status,
            location_id: asset.current_location_id || '',
            purchase_year: asset.purchase_year || '',
            warranty_expiry: asset.specs?.warranty_expiry || '',
            specs: asset.specs || {}
        });
        setShowModal(true);
    };

    const openAdd = () => {
        setModalMode('add');
        resetForm();
        setShowModal(true);
    };

    const openHistory = async (asset) => {
        setSelectedAsset(asset);
        setShowHistory(true);
        setAssetLogs([]); // Clear previous
        try {
            const res = await api.get(`/assets/${asset.id}/logs`);
            setAssetLogs(res.data);
        } catch (err) {
            console.error("Failed to fetch logs", err);
        }
    };

    const openView = async (asset) => {
        setSelectedAsset(asset);
        setShowViewModal(true);
        // Fetch Maintenance Logs for View Modal
        try {
            const res = await api.get(`/maintenance/asset/${asset.id}`);
            setMaintenanceLogs(res.data);
        } catch (err) {
            console.error("Failed to fetch maintenance logs for view", err);
            setMaintenanceLogs([]);
        }
    };

    const openMaintenance = async (asset) => {
        setSelectedAsset(asset);
        setMaintForm({ type: 'Repair', description: '', cost: '', vendor: '', new_specs: asset.specs || {} });
        setShowMaintenanceModal(true);
        try {
            const res = await api.get(`/maintenance/asset/${asset.id}`);
            setMaintenanceLogs(res.data);
        } catch (err) {
            console.error("Failed to fetch maintenance logs", err);
        }
    };

    const handleMaintenanceSubmit = async (e) => {
        e.preventDefault();
        try {
            const payload = {
                asset_id: selectedAsset.id,
                maintenance_type: maintForm.type,
                description: maintForm.description,
                cost: parseFloat(maintForm.cost) || 0,
                vendor: maintForm.vendor,
                performed_by: 'Admin' // In real app, get from auth
            };
            if (maintForm.type === 'Upgrade') {
                payload.new_specs = maintForm.new_specs;
            }
            await api.post('/maintenance', payload);
            setShowMaintenanceModal(false);
            fetchAssets(); // Refresh to show status/specs changes
            alert('Maintenance logged successfully');
        } catch (err) {
            console.error("Maintenance Log Error:", err);
            const errorMsg = err.response?.data?.error || err.response?.data?.msg || err.message || 'Failed to log maintenance';
            alert(`Error: ${errorMsg}`);
        }
    };

    // Export filtered assets to Excel/CSV
    const handleExportFiltered = () => {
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

        // Convert to CSV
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

        // Download
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `SVIT_Assets_Export_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    };

    const getCategoryIcon = (cat) => {
        switch (cat) {
            case 'Computer': return <Cpu size={18} />;
            case 'NetworkSwitch': return <Network size={18} />;
            case 'PrinterScanner': return <Printer size={18} />;
            case 'SmartBoard': return <Monitor size={18} />;
            default: return <Box size={18} />;
        }
    };


    return (
        <div className="h-screen flex flex-col bg-slate-50 text-sm overflow-hidden">
            {/* 1. Global Header (Responsive) */}
            <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-4 flex-shrink-0 z-30">
                <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center max-w-[1600px] mx-auto gap-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl md:text-2xl font-bold text-slate-800 flex items-center gap-2 md:gap-3">
                            <div className="p-1 md:p-1.5 bg-indigo-600 rounded-lg text-white shadow-lg shadow-indigo-100">
                                <Box size={18} className="md:w-5 md:h-5" />
                            </div>
                            <span className="truncate">Assets</span>
                            {!loading && (
                                <div className="hidden sm:flex ml-2 md:ml-4 items-center gap-1 md:gap-2 bg-white border-2 border-indigo-600 rounded-2xl px-2 md:px-3 py-0.5 md:py-1 shadow-sm animate-in zoom-in duration-300">
                                    <span className="text-[9px] md:text-[10px] font-black text-indigo-600 uppercase tracking-tighter">Total:</span>
                                    <span className="text-xs md:text-sm font-black text-slate-900">{filteredAssets.length}</span>
                                    <div className="w-px h-3 bg-slate-200 mx-0.5 md:mx-1"></div>
                                    <span className="text-[9px] md:text-[10px] font-bold text-slate-400">of {assets.length}</span>
                                </div>
                            )}
                        </h2>

                        <div className="flex lg:hidden items-center gap-2">
                            {user?.role === 'Admin' && (
                                <button onClick={openAdd} className="bg-indigo-600 text-white p-2 rounded-lg hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100">
                                    <Plus size={18} />
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 md:gap-3">
                        {/* Multi-Select Actions */}
                        {selectedAssets.size > 0 && (
                            <div className="flex items-center gap-1 md:gap-2 bg-indigo-50 px-2 md:px-3 py-1.5 rounded-xl border border-indigo-100 animate-in fade-in slide-in-from-right-2 overflow-x-auto">
                                <span className="text-[10px] md:text-xs font-bold text-indigo-700 mr-1 md:mr-2 whitespace-nowrap">{selectedAssets.size} Selected</span>
                                <button onClick={() => openTransfer()} className="p-1 md:p-1.5 text-indigo-600 hover:bg-white rounded-lg transition-all" title="Transfer"><ArrowRightLeft size={14} className="md:w-4 md:h-4" /></button>
                                <button onClick={handleBulkObsolete} className="p-1 md:p-1.5 text-amber-600 hover:bg-white rounded-lg transition-all" title="Obsolete"><Clock size={14} className="md:w-4 md:h-4" /></button>
                                <button onClick={handleBulkDelete} className="p-1 md:p-1.5 text-red-600 hover:bg-white rounded-lg transition-all" title="Delete"><Trash2 size={14} className="md:w-4 md:h-4" /></button>
                            </div>
                        )}

                        <div className="hidden sm:block h-8 w-px bg-slate-200 mx-1 md:mx-2"></div>

                        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className={`flex items-center gap-2 px-3 md:px-4 py-2 rounded-xl border transition-all font-bold text-xs md:text-sm ${isSidebarOpen ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-inner' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'}`}>
                            <Filter size={16} className="md:w-[18px] md:h-[18px]" />
                            <span className="hidden sm:inline">{isSidebarOpen ? 'Hide Filters' : 'Show Filters'}</span>
                        </button>

                        <div className="flex items-center gap-1 md:gap-2">
                            {user?.role === 'Admin' && (
                                <>
                                    <button onClick={() => setShowCatModal(true)} className="p-1.5 md:p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all" title="Manage Categories">
                                        <Settings size={18} className="md:w-5 md:h-5" />
                                    </button>
                                    <button onClick={() => setShowImport(!showImport)} className={`p-1.5 md:p-2 rounded-xl transition-all ${showImport ? 'bg-blue-100 text-blue-700' : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50'}`} title="Import Assets">
                                        <Upload size={18} className="md:w-5 md:h-5" />
                                    </button>
                                </>
                            )}
                            <button onClick={openAdd} className="hidden lg:flex items-center gap-2 bg-indigo-600 text-white px-5 py-2 rounded-xl hover:bg-indigo-700 hover:shadow-lg transition-all font-bold">
                                <Plus size={18} />
                                Add Asset
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* 2. Control Bar (Responsive) */}
            <div className="bg-white border-b border-slate-100 px-4 md:px-6 py-3 flex-shrink-0 z-20">
                <div className="max-w-[1600px] mx-auto flex flex-col gap-3 lg:flex-row lg:items-center">
                    {/* Search Field */}
                    <div className="relative flex-1 w-full" ref={searchRef}>
                        <Search className="absolute left-3 md:left-3.5 top-1/2 transform -translate-y-1/2 text-slate-400 md:w-[18px] md:h-[18px]" size={16} />
                        <input
                            type="text"
                            placeholder="Search Assets..."
                            className="w-full pl-9 md:pl-11 pr-4 py-2 md:py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-400 outline-none transition-all font-medium text-xs md:text-sm"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Category Pills (Scrollable) */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide w-full lg:w-auto -mx-1 px-1">
                        <button
                            onClick={() => { setCategoryFilter(''); setActiveSpecFilters({}); }}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] md:text-xs font-bold transition-all whitespace-nowrap border ${!categoryFilter ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}
                        >
                            All
                        </button>
                        {categories.map(cat => (
                            <button
                                key={cat.id}
                                onClick={() => { setCategoryFilter(cat.name); setActiveSpecFilters({}); }}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] md:text-xs font-bold transition-all whitespace-nowrap border ${categoryFilter === cat.name ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-white text-slate-500 border-slate-200 hover:border-indigo-200 hover:text-indigo-600'}`}
                            >
                                {cat.name}
                            </button>
                        ))}
                    </div>

                    {/* Quick Status Filters */}
                    <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-hide lg:border-l lg:border-slate-200 lg:pl-4">
                        {['Working', 'In Repair', 'Obsolete'].map(status => (
                            <button
                                key={status}
                                onClick={() => setStatusFilter(status === statusFilter ? '' : status)}
                                className={`px-2 md:px-3 py-1 rounded-lg text-[9px] md:text-[10px] font-black uppercase transition-all border whitespace-nowrap ${statusFilter === status
                                    ? (status === 'Working' ? 'bg-green-100 border-green-200 text-green-700' : status === 'Obsolete' ? 'bg-red-100 border-red-200 text-red-700' : 'bg-amber-100 border-amber-200 text-amber-700')
                                    : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'}`}
                            >
                                {status}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* 3. MAIN CONTENT AREA */}
            <div className="flex flex-1 overflow-hidden relative">
                {/* SIDEBAR FILTERS */}
                <aside className={`fixed inset-y-0 left-0 lg:static z-40 w-72 md:w-80 bg-white border-r border-slate-200 flex flex-col flex-shrink-0 transition-all duration-300 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:hidden lg:translate-x-0'}`}>
                    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                        <h4 className="font-black text-slate-800 text-xs uppercase tracking-widest">Technical Filters</h4>
                        <div className="flex items-center gap-3">
                            {Object.keys(activeSpecFilters).length > 0 && (
                                <button onClick={() => setActiveSpecFilters({})} className="text-[9px] font-black text-red-500 hover:underline uppercase">RESET</button>
                            )}
                            <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden text-slate-400 hover:text-slate-600">
                                <X size={18} />
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-6">
                        {!categoryFilter ? (
                            <div className="text-center py-12">
                                <Filter size={32} className="mx-auto mb-3 text-slate-200" />
                                <p className="text-xs text-slate-400 px-4">Select a category to enable technical specification filtering</p>
                            </div>
                        ) : (
                            (() => {
                                const categoryDef = categories.find(c => c.name === categoryFilter);
                                if (!categoryDef) return null;

                                const allSpecKeys = categoryDef.fields || [];

                                return allSpecKeys.sort().map(field => {
                                    const uniqueValues = getUniqueSpecValues(field);
                                    const searchTerm = filterSearchTerms[field] || '';
                                    const filteredValues = searchTerm
                                        ? uniqueValues.filter(v => v?.toString().toLowerCase().includes(searchTerm.toLowerCase()))
                                        : uniqueValues;

                                    return (
                                        <div key={field} className="pb-4 border-b border-slate-100 last:border-0">
                                            <div className="flex items-center justify-between mb-2 px-1">
                                                <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider truncate mr-2">{field.replace(/_/g, ' ')}</span>
                                                {activeSpecFilters[field]?.length > 0 && (
                                                    <span className="bg-indigo-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center">{activeSpecFilters[field].length}</span>
                                                )}
                                            </div>

                                            {uniqueValues.length > 8 && (
                                                <div className="relative mb-2">
                                                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-300" size={12} />
                                                    <input
                                                        type="text"
                                                        className="w-full pl-7 pr-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] outline-none focus:border-indigo-300"
                                                        placeholder={`Search...`}
                                                        value={searchTerm}
                                                        onChange={e => setFilterSearchTerms(prev => ({ ...prev, [field]: e.target.value }))}
                                                    />
                                                </div>
                                            )}

                                            <div className="max-h-40 overflow-y-auto space-y-1 p-2 border border-slate-100 rounded-xl custom-scrollbar">
                                                {filteredValues.length === 0 ? (
                                                    <p className="text-[10px] text-slate-400 italic p-2 text-center">No values found</p>
                                                ) : (
                                                    filteredValues.map((val, idx) => (
                                                        <label key={`${field}-${val}-${idx}`} className="flex items-center gap-2 p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer group transition-colors">
                                                            <input
                                                                type="checkbox"
                                                                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-0 cursor-pointer"
                                                                checked={activeSpecFilters[field]?.includes(val) || false}
                                                                onChange={() => toggleSpecFilter(field, val)}
                                                            />
                                                            <span className={`text-[11px] font-bold transition-colors truncate ${activeSpecFilters[field]?.includes(val) ? 'text-indigo-600 underline decoration-indigo-200' : 'text-slate-600'}`}>
                                                                {val}
                                                            </span>
                                                        </label>
                                                    ))
                                                )}
                                            </div>
                                        </div>
                                    );
                                });
                            })()
                        )}
                    </div>
                </aside>

                {/* Mobile Sidebar Overlay */}
                {isSidebarOpen && (
                    <div onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden backdrop-blur-[1px]"></div>
                )}

                {/* MAIN TABLE AREA */}
                <main className="flex-1 flex flex-col overflow-hidden bg-slate-50">
                    {showImport && (
                        <div className="p-4 bg-blue-50 border-b border-blue-100">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-sm font-bold text-blue-900">Bulk Import</h3>
                                <button onClick={() => setShowImport(false)} className="text-blue-400 hover:text-blue-600"><X size={18} /></button>
                            </div>
                            <form onSubmit={handleImport} className="flex gap-3 items-end">
                                <select className="p-2 bg-white border border-blue-200 rounded-lg text-sm" value={importCategory} onChange={e => setImportCategory(e.target.value)}>
                                    {categories.map(cat => <option key={cat.id} value={cat.name}>{cat.name}</option>)}
                                </select>
                                <input type="file" accept=".xlsx" onChange={e => setImportFile(e.target.files[0])} className="flex-1 p-2 bg-white border border-blue-200 rounded-lg text-xs" />
                                <button type="submit" disabled={!importFile} className="bg-blue-600 text-white px-6 py-2 rounded-lg text-xs font-bold hover:bg-blue-700 disabled:bg-slate-300">Import</button>
                            </form>
                        </div>
                    )}

                    <div className="flex-1 overflow-auto">
                        <table className="w-full border-collapse min-w-[1100px]">
                            <thead className="sticky top-0 z-20 bg-slate-50 shadow-sm">
                                <tr>
                                    <th className="px-6 py-4 text-left w-12">
                                        <button onClick={toggleSelectAll} className="text-slate-400 hover:text-indigo-600 transition-colors">
                                            {selectedAssets.size > 0 && selectedAssets.size === assets.length ? <CheckSquare size={20} /> : <Square size={20} />}
                                        </button>
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                                        <div className="flex items-center gap-1">
                                            Asset Info
                                            <button onClick={() => searchRef.current?.scrollIntoView({ behavior: 'smooth' })} className="text-slate-300 hover:text-indigo-600 transition-colors" title="Go to Search">
                                                <Filter size={12} />
                                            </button>
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider w-1/3 relative">
                                        <div className="flex items-center gap-1">
                                            Technical Summary
                                            <button onClick={() => setShowTechQuickFilter(!showTechQuickFilter)} className={`transition-colors ${showTechQuickFilter ? 'text-indigo-600' : 'text-slate-300 hover:text-indigo-600'}`} title="Quick Spec Filters">
                                                <Filter size={12} />
                                            </button>
                                        </div>
                                        {showTechQuickFilter && (
                                            <div className="absolute top-full left-6 mt-1 w-56 bg-white shadow-2xl border border-slate-100 rounded-2xl p-3 z-30 normal-case animate-in fade-in zoom-in-95 duration-150">
                                                <h5 className="text-[10px] font-black text-slate-400 mb-3 px-1 uppercase tracking-widest">COMMON SPECS</h5>
                                                <div className="flex flex-col gap-1.5">
                                                    {getTopSpecValuePairs().map((pair, i) => (
                                                        <button
                                                            key={i}
                                                            onClick={() => {
                                                                toggleSpecFilter(pair.key, pair.val);
                                                                setShowTechQuickFilter(false);
                                                            }}
                                                            className={`text-left text-[11px] p-2.5 rounded-xl hover:bg-slate-50 flex justify-between items-center transition-all group ${activeSpecFilters[pair.key]?.includes(pair.val) ? 'bg-indigo-50 text-indigo-700 font-bold' : 'text-slate-600'}`}
                                                        >
                                                            <span className="truncate flex-1"><span className="opacity-50 lowercase">{pair.key}:</span> {pair.val}</span>
                                                            <span className={`text-[9px] px-1.5 py-0.5 rounded-md ${activeSpecFilters[pair.key]?.includes(pair.val) ? 'bg-indigo-100' : 'bg-slate-100'} text-slate-400 group-hover:text-slate-600`}>{pair.count}</span>
                                                        </button>
                                                    ))}
                                                    {getTopSpecValuePairs().length === 0 && <p className="text-[10px] text-slate-400 p-2 italic">No clear commonalities found</p>}
                                                </div>
                                            </div>
                                        )}
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                                        <div className="flex items-center gap-1">
                                            Location
                                            <button onClick={() => setIsSidebarOpen(true)} className="text-slate-300 hover:text-indigo-600 transition-colors" title="Open Location Sidebar">
                                                <Filter size={12} />
                                            </button>
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider relative">
                                        <div className="flex items-center gap-1">
                                            Status
                                            <button onClick={() => setShowStatusQuickFilter(!showStatusQuickFilter)} className={`transition-colors ${showStatusQuickFilter ? 'text-indigo-600' : 'text-slate-300 hover:text-indigo-600'}`} title="Quick Status Filter">
                                                <Filter size={12} />
                                            </button>
                                        </div>
                                        {showStatusQuickFilter && (
                                            <div className="absolute top-full left-6 mt-1 w-40 bg-white shadow-2xl border border-slate-100 rounded-2xl p-2.5 z-30 normal-case animate-in fade-in zoom-in-95 duration-150">
                                                <div className="flex flex-col gap-1">
                                                    {['Working', 'Repair', 'Obsolete'].map(s => (
                                                        <button
                                                            key={s}
                                                            onClick={() => {
                                                                setStatusFilter(s === statusFilter ? '' : s);
                                                                setShowStatusQuickFilter(false);
                                                            }}
                                                            className={`text-left text-[11px] px-3 py-2.5 rounded-xl transition-all font-semibold ${statusFilter === s ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'hover:bg-slate-50 text-slate-600'}`}
                                                        >
                                                            {s}
                                                        </button>
                                                    ))}
                                                    {statusFilter && (
                                                        <button onClick={() => { setStatusFilter(''); setShowStatusQuickFilter(false) }} className="text-[10px] text-slate-400 hover:text-slate-600 p-2 text-center border-t border-slate-50 mt-1 font-bold">Clear Filter</button>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </th>
                                    <th className="px-6 py-4 text-right text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-slate-50">
                                {loading ? (
                                    <tr><td colSpan="6" className="px-6 py-12 text-center text-slate-500 animate-pulse">Loading assets data...</td></tr>
                                ) : filteredAssets.length === 0 ? (
                                    <tr><td colSpan="6" className="px-6 py-12 text-center text-slate-500 bg-slate-50/50">No assets found matching your criteria.</td></tr>
                                ) : (
                                    filteredAssets.map(asset => (
                                        <>
                                            <tr key={asset.id} className={`group transition-all duration-200 border-l-4 ${selectedAssets.has(asset.id) ? 'bg-indigo-50/30 border-indigo-500' : 'hover:bg-slate-50 border-transparent hover:border-slate-300'}`}>
                                                <td className="px-6 py-4 whitespace-nowrap align-top">
                                                    <button onClick={() => toggleSelect(asset.id)} className={`mt-1 transition-colors ${selectedAssets.has(asset.id) ? 'text-indigo-600' : 'text-slate-300 group-hover:text-indigo-400'}`}>
                                                        {selectedAssets.has(asset.id) ? <CheckSquare size={20} /> : <Square size={20} />}
                                                    </button>
                                                </td>

                                                {/* Name & ID Column */}
                                                <td className="px-6 py-4 align-top cursor-pointer" onClick={() => openView(asset)}>
                                                    <div className="flex flex-col">
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <span className="font-bold text-slate-800 text-base group-hover:text-indigo-700 transition-colors">
                                                                {asset.make} {asset.model}
                                                            </span>
                                                            {asset.category && (
                                                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-bold uppercase tracking-wide border border-slate-200">
                                                                    {asset.category}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <code className="text-xs font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded w-fit">
                                                            {asset.sku_id}
                                                        </code>
                                                    </div>
                                                </td>

                                                {/* Tech Summary Column */}
                                                <td className="px-6 py-4 align-top">
                                                    <div className="flex flex-wrap gap-1.5 max-w-sm">
                                                        {getTechSnippet(asset) ?
                                                            getTechSnippet(asset).split(' | ').map((spec, i) => (
                                                                <span key={i} className="inline-flex items-center px-2 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium border border-slate-200">
                                                                    {spec}
                                                                </span>
                                                            ))
                                                            : <span className="text-slate-400 text-xs italic">No key specs</span>}
                                                    </div>
                                                </td>

                                                {/* Location Column */}
                                                <td className="px-6 py-4 whitespace-nowrap align-top">
                                                    {asset.location_path ? (
                                                        <div className="flex items-center gap-2 text-slate-600">
                                                            <div className="p-1.5 bg-slate-100 rounded-full text-slate-400">
                                                                <MapPin size={14} />
                                                            </div>
                                                            <div className="flex flex-col">
                                                                <span className="text-xs font-bold text-slate-700">{asset.location_path.split('/').pop()}</span>
                                                                <span className="text-[10px] text-slate-400 uppercase tracking-wide">{asset.location_path.split('/').slice(0, -1).join(' / ')}</span>
                                                            </div>
                                                        </div>
                                                    ) : <span className="text-slate-400 text-sm">-</span>}
                                                </td>

                                                {/* Status Column */}
                                                <td className="px-6 py-4 whitespace-nowrap align-top">
                                                    <div className="flex items-center">
                                                        <div className={`h-2.5 w-2.5 rounded-full mr-2 ${asset.status === 'Working' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]' :
                                                            asset.status === 'Obsolete' ? 'bg-red-500' :
                                                                'bg-amber-500'
                                                            }`}></div>
                                                        <span className={`text-sm font-medium ${asset.status === 'Working' ? 'text-green-700' :
                                                            asset.status === 'Obsolete' ? 'text-red-700' :
                                                                'text-amber-700'
                                                            }`}>
                                                            {asset.status}
                                                        </span>
                                                    </div>
                                                </td>

                                                {/* Actions Column */}
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium align-top">
                                                    <div className="flex justify-end gap-1">
                                                        <button
                                                            onClick={() => toggleExpandAsset(asset.id)}
                                                            className={`hidden md:flex items-center gap-1 px-3 py-1.5 rounded-lg border transition-all ${expandedAssetIds.has(asset.id) ? 'bg-indigo-600 border-indigo-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-600'}`}
                                                        >
                                                            <List size={14} />
                                                            <span className="text-xs font-bold">Specs</span>
                                                        </button>

                                                        <div className="h-8 w-[1px] bg-slate-200 mx-1"></div>

                                                        <button onClick={() => openEdit(asset)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit">
                                                            <Edit2 size={16} />
                                                        </button>
                                                        <button onClick={() => openTransfer(asset)} className="p-2 text-slate-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors" title="Transfer">
                                                            <ArrowRightLeft size={16} />
                                                        </button>
                                                        <button onClick={() => handleDelete(asset.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                                                            <Trash2 size={16} />
                                                        </button>

                                                        <button onClick={() => openMaintenance(asset)} className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Maintenance">
                                                            <Wrench size={16} />
                                                        </button>
                                                        <button onClick={() => openView(asset)} className="p-2 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors" title="View Details">
                                                            <Eye size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>

                                            {/* EXPANDED ROW: Deep Data Grid Card */}
                                            {expandedAssetIds.has(asset.id) && (
                                                <tr>
                                                    <td colSpan="6" className="px-0 py-0 border-b border-indigo-100 bg-indigo-50/20">
                                                        <div className="p-6 animate-in slide-in-from-top-2 duration-300">
                                                            <div className="bg-white rounded-xl shadow-lg border border-indigo-100 overflow-hidden">
                                                                {/* Header Stripe */}
                                                                <div className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500"></div>

                                                                <div className="p-5">
                                                                    <div className="flex justify-between items-start mb-6">
                                                                        <div>
                                                                            <h5 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-1">
                                                                                <Cpu size={18} className="text-indigo-600" />
                                                                                Technical Specifications
                                                                            </h5>
                                                                            <p className="text-xs text-slate-500">Full detailed breakdown of all asset parameters</p>
                                                                        </div>
                                                                        <button onClick={() => toggleExpandAsset(asset.id)} className="text-xs font-bold text-indigo-600 hover:underline">
                                                                            Close Details
                                                                        </button>
                                                                    </div>

                                                                    {(!asset.specs || Object.keys(asset.specs).length === 0) ? (
                                                                        <div className="text-center py-8 text-slate-400 italic bg-slate-50 rounded-lg border border-dashed border-slate-200">
                                                                            No technical specifications data available for this asset.
                                                                        </div>
                                                                    ) : (
                                                                        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                                                            {Object.entries(asset.specs).sort().map(([key, value]) => (
                                                                                <div key={key} className="bg-slate-50 p-3 rounded-lg border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-colors group/spec">
                                                                                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 group-hover/spec:text-indigo-500">{key.replace(/_/g, ' ')}</span>
                                                                                    <span className="block text-sm font-semibold text-slate-800 break-words">{value || <span className="text-slate-300">-</span>}</span>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                                                                    <span className="text-xs text-slate-400">Last updated: {new Date().toLocaleDateString()}</span>
                                                                    <button
                                                                        onClick={() => { toggleExpandAsset(asset.id); openEdit(asset); }}
                                                                        className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
                                                                    >
                                                                        Add/Modify Specs
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            )}
                                        </>
                                    ))
                                )}
                            </tbody>
                        </table >
                    </div >
                </main >
            </div >

            {/* View Asset Modal */}
            {
                showViewModal && selectedAsset && (
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden max-h-[90vh] flex flex-col">
                            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                                    <Eye size={20} className="text-purple-600" />
                                    Asset Details
                                </h3>
                                <button onClick={() => setShowViewModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="p-6 overflow-y-auto custom-scrollbar">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <div>
                                        <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 border-b pb-2">Basic Info</h4>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="text-xs font-semibold text-gray-500 uppercase">SKU ID</label>
                                                <p className="text-lg font-mono font-bold text-gray-800">{selectedAsset.sku_id}</p>
                                            </div>
                                            <div>
                                                <label className="text-xs font-semibold text-gray-500 uppercase">Serial Number</label>
                                                <p className="text-gray-800 font-medium">{selectedAsset.serial_number || '-'}</p>
                                            </div>
                                            <div>
                                                <label className="text-xs font-semibold text-gray-500 uppercase">Category</label>
                                                <div className="flex items-center gap-2 mt-1">
                                                    {getCategoryIcon(selectedAsset.category)}
                                                    <span className="text-gray-800 font-medium">{selectedAsset.category}</span>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-xs font-semibold text-gray-500 uppercase">Make / Model</label>
                                                <p className="text-gray-800 font-medium">{selectedAsset.make || '-'} / {selectedAsset.model || '-'}</p>
                                            </div>
                                            <div>
                                                <label className="text-xs font-semibold text-gray-500 uppercase">Status</label>
                                                <div className="mt-1">
                                                    <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${selectedAsset.status === 'Working' ? 'bg-green-100 text-green-700' :
                                                        selectedAsset.status === 'Obsolete' ? 'bg-red-100 text-red-700' :
                                                            'bg-yellow-100 text-yellow-700'
                                                        }`}>
                                                        {selectedAsset.status}
                                                    </span>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-xs font-semibold text-gray-500 uppercase">Location</label>
                                                <p className="text-gray-800 flex items-center gap-1 mt-1">
                                                    <MapPin size={16} className="text-gray-400" />
                                                    {selectedAsset.location_path || 'Unassigned'}
                                                </p>
                                            </div>
                                            <div>
                                                <label className="text-xs font-semibold text-gray-500 uppercase">Purchase Year</label>
                                                <p className="text-gray-800">{selectedAsset.purchase_year || '-'}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 border-b pb-2">Technical Specifications</h4>
                                    {selectedAsset.specs && Object.keys(selectedAsset.specs).length > 0 ? (
                                        <div className="space-y-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
                                            {Object.entries(selectedAsset.specs).map(([key, value]) => (
                                                <div key={key} className="flex flex-col">
                                                    <span className="text-xs font-semibold text-gray-500 capitalize">{key.replace(/_/g, ' ')}</span>
                                                    <span className="text-gray-800 font-medium">{value || '-'}</span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-gray-400 italic">No technical specifications available.</p>
                                    )}

                                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mt-8 mb-4 border-b pb-2">Maintenance History</h4>
                                    <div className="space-y-3 max-h-48 overflow-y-auto custom-scrollbar">
                                        {maintenanceLogs.length > 0 ? (
                                            maintenanceLogs.map(log => (
                                                <div key={log.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                                                    <div className="flex justify-between items-start mb-1">
                                                        <span className="text-xs font-bold text-gray-700">{log.maintenance_type}</span>
                                                        <span className="text-[10px] text-gray-400 font-mono">{new Date(log.date).toLocaleDateString()}</span>
                                                    </div>
                                                    <p className="text-xs text-gray-600">{log.description}</p>
                                                    {log.cost > 0 && <p className="text-[10px] text-gray-500 mt-1 font-mono">₹{log.cost}</p>}
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-gray-400 text-xs italic">No maintenance records found.</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="p-6 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
                            <button onClick={() => { setShowViewModal(false); openMaintenance(selectedAsset); }} className="px-5 py-2.5 bg-indigo-600 text-white hover:bg-indigo-700 rounded-xl font-medium transition-colors shadow-lg shadow-indigo-100 flex items-center gap-2">
                                <Wrench size={18} />
                                Add Maintenance Log
                            </button>
                            <button onClick={() => setShowViewModal(false)} className="px-5 py-2.5 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-xl font-medium transition-colors">
                                Close
                            </button>
                        </div>
                    </div>
                )
            }

            {/* Maintenance Modal */}
            {
                showMaintenanceModal && selectedAsset && (
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden max-h-[90vh] flex flex-col">
                            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                                    <Wrench size={20} className="text-indigo-600" />
                                    Maintenance & Upgrades
                                </h3>
                                <button onClick={() => setShowMaintenanceModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                                    {/* Left: New Maintenance Log Form */}
                                    <div>
                                        <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Log New Activity</h4>
                                        <form onSubmit={handleMaintenanceSubmit} className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Type</label>
                                                <select
                                                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                                    value={maintForm.type}
                                                    onChange={e => setMaintForm({ ...maintForm, type: e.target.value })}
                                                >
                                                    <option value="Repair">Going for Repair (Sets status: In Repair)</option>
                                                    <option value="Repair Completed">Repair Completed (Sets status: Working)</option>
                                                    <option value="Upgrade">Technical Upgrade</option>
                                                    <option value="Routine Check">Routine Check</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description</label>
                                                <textarea
                                                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none h-24 resize-none"
                                                    value={maintForm.description}
                                                    onChange={e => setMaintForm({ ...maintForm, description: e.target.value })}
                                                    placeholder="Describe the issue or upgrade details..."
                                                    required
                                                />
                                            </div>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Cost</label>
                                                    <input
                                                        type="number"
                                                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                                        value={maintForm.cost}
                                                        onChange={e => setMaintForm({ ...maintForm, cost: e.target.value })}
                                                        placeholder="Amount in ₹"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Vendor</label>
                                                    <input
                                                        type="text"
                                                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                                        value={maintForm.vendor}
                                                        onChange={e => setMaintForm({ ...maintForm, vendor: e.target.value })}
                                                        placeholder="e.g. Dell Service"
                                                    />
                                                </div>
                                            </div>

                                            {/* Upgrade Specs Editor */}
                                            {maintForm.type === 'Upgrade' && (
                                                <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 animate-in fade-in">
                                                    <h5 className="text-xs font-bold text-indigo-800 uppercase tracking-wider mb-2">Update Specifications</h5>
                                                    <div className="space-y-3">
                                                        {categories.find(c => c.name === selectedAsset.category)?.fields.map(field => (
                                                            <div key={field}>
                                                                <label className="block text-xs font-semibold text-indigo-700 mb-1 capitalize">{field.replace(/_/g, ' ')}</label>
                                                                <input
                                                                    type="text"
                                                                    className="w-full p-2 bg-white border border-indigo-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                                                    value={maintForm.new_specs[field] || ''}
                                                                    onChange={e => setMaintForm({
                                                                        ...maintForm,
                                                                        new_specs: { ...maintForm.new_specs, [field]: e.target.value }
                                                                    })}
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            <button type="submit" className="w-full py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium transition-colors shadow-lg shadow-indigo-200">
                                                Log Activity
                                            </button>
                                        </form>
                                    </div>

                                    {/* Right: History */}
                                    <div className="border-l border-gray-100 pl-8">
                                        <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Maintenance History</h4>
                                        <div className="space-y-4">
                                            {maintenanceLogs.length === 0 ? (
                                                <p className="text-gray-400 italic text-sm">No maintenance records found.</p>
                                            ) : (
                                                maintenanceLogs.map(log => (
                                                    <div key={log.id} className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                                                        <div className="flex justify-between items-start mb-2">
                                                            <span className={`px-2 py-0.5 rounded-lg text-xs font-bold ${log.maintenance_type === 'Repair' ? 'bg-red-100 text-red-700' :
                                                                log.maintenance_type === 'Upgrade' ? 'bg-green-100 text-green-700' :
                                                                    'bg-blue-100 text-blue-700'
                                                                }`}>
                                                                {log.maintenance_type}
                                                            </span>
                                                            <span className="text-xs text-gray-400 font-mono">{new Date(log.date).toLocaleDateString()}</span>
                                                        </div>
                                                        <p className="text-sm text-gray-800 mb-2">{log.description}</p>
                                                        <div className="flex justify-between items-center text-xs text-gray-500 border-t border-gray-200 pt-2 mt-2">
                                                            <span>By: {log.performed_by}</span>
                                                            {log.cost > 0 && <span className="font-mono font-medium text-gray-700">₹{log.cost}</span>}
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Add/Edit Modal */}
            {
                showModal && (
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden max-h-[90vh] flex flex-col">
                            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                <h3 className="text-xl font-bold text-gray-800">{modalMode === 'add' ? 'Add New Asset' : 'Edit Asset'}</h3>
                                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="p-6 overflow-y-auto custom-scrollbar">
                                {/* Core Info Section */}
                                <div className="mb-8">
                                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 border-b pb-2">Core Information</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">SKU ID</label>
                                            <input type="text" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                value={formData.sku_id} onChange={e => setFormData({ ...formData, sku_id: e.target.value })} required disabled={modalMode === 'edit'} />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Serial Number</label>
                                            <input type="text" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                value={formData.serial_number} onChange={e => setFormData({ ...formData, serial_number: e.target.value })} placeholder="e.g. SN12345678" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Category</label>
                                            {!isNewCategory ? (
                                                <select className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                    value={formData.category}
                                                    onChange={e => {
                                                        if (e.target.value === 'NEW') {
                                                            setIsNewCategory(true);
                                                            setFormData({ ...formData, category: '' });
                                                        } else {
                                                            setFormData({ ...formData, category: e.target.value });
                                                        }
                                                    }}
                                                    disabled={modalMode === 'edit'}>
                                                    <option value="">Select Category</option>
                                                    {categories.map(cat => (
                                                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                                                    ))}
                                                    <option value="NEW" className="font-bold text-blue-600">+ Add New Category</option>
                                                </select>
                                            ) : (
                                                <div className="space-y-3 p-3 bg-blue-50 rounded-xl border border-blue-100 animate-in slide-in-from-top-2">
                                                    <input
                                                        type="text"
                                                        placeholder="New Category Name (e.g. Projector)"
                                                        className="w-full p-2.5 bg-white border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                        value={tempNewCatName}
                                                        onChange={e => {
                                                            setTempNewCatName(e.target.value);
                                                            setFormData({ ...formData, category: e.target.value });
                                                        }}
                                                        required
                                                    />
                                                    <button type="button" onClick={() => { setIsNewCategory(false); setFormData({ ...formData, category: '' }); }} className="text-xs text-blue-600 hover:underline">Cancel</button>
                                                </div>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Status</label>
                                            <select className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                                                <option value="Working">Working</option>
                                                <option value="In Repair">In Repair</option>
                                                <option value="Obsolete">Obsolete</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Make (Brand)</label>
                                            <input type="text" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                value={formData.make} onChange={e => setFormData({ ...formData, make: e.target.value })} placeholder="e.g. Dell, HP" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Model</label>
                                            <input type="text" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                value={formData.model} onChange={e => setFormData({ ...formData, model: e.target.value })} placeholder="e.g. Optiplex 7050" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Location</label>
                                            <select className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                value={formData.location_id} onChange={e => setFormData({ ...formData, location_id: e.target.value })}>
                                                <option value="">Select Location</option>
                                                {locations.map(loc => (
                                                    <option key={loc.id} value={loc.id}>{loc.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Purchase Year</label>
                                            <input type="text" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                value={formData.purchase_year} onChange={e => setFormData({ ...formData, purchase_year: e.target.value })} placeholder="YYYY" />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Warranty Expiry</label>
                                            <input type="text" className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                value={formData.warranty_expiry} onChange={e => setFormData({ ...formData, warranty_expiry: e.target.value })} placeholder="YYYY-MM-DD" />
                                        </div>
                                    </div>
                                </div >

                                {/* Dynamic Specs Section */}
                                {formData.category && (
                                    <div className="mb-4">
                                        <div className="flex justify-between items-center mb-4 border-b pb-2">
                                            <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Technical Specifications</h4>
                                            {!isNewCategory && (
                                                <button
                                                    type="button"
                                                    onClick={() => setShowAddField(true)}
                                                    className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                                                >
                                                    <Plus size={14} /> Add Field
                                                </button>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in slide-in-from-bottom-2">
                                            {isNewCategory ? (
                                                <div className="md:col-span-3">
                                                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Define Fields (comma separated)</label>
                                                    <textarea
                                                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none h-24 resize-none"
                                                        value={tempNewCatFields}
                                                        onChange={e => {
                                                            setTempNewCatFields(e.target.value);
                                                            const fields = e.target.value.split(',').map(f => f.trim()).filter(f => f);
                                                            const newSpecs = {};
                                                            fields.forEach(f => {
                                                                newSpecs[f] = formData.specs[f] || '';
                                                            });
                                                            setFormData({ ...formData, specs: newSpecs });
                                                        }}
                                                        placeholder="e.g. lumens, resolution, lamp_hours"
                                                    />
                                                    {/* Preview generated fields */}
                                                    <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                                                        {tempNewCatFields.split(',').map(f => f.trim()).filter(f => f).map(field => (
                                                            <div key={field}>
                                                                <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-tighter">{field.replace(/_/g, ' ')}</label>
                                                                <input
                                                                    type="text"
                                                                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-sm outline-none"
                                                                    value={formData.specs[field] || ''}
                                                                    onChange={e => setFormData({
                                                                        ...formData,
                                                                        specs: { ...formData.specs, [field]: e.target.value }
                                                                    })}
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : (
                                                <>
                                                    {categories.find(c => c.name === formData.category)?.fields.map(field => (
                                                        <div key={field}>
                                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5 capitalize">{field.replace(/_/g, ' ')}</label>
                                                            <input
                                                                type="text"
                                                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                                value={formData.specs[field] || ''}
                                                                onChange={e => setFormData({
                                                                    ...formData,
                                                                    specs: { ...formData.specs, [field]: e.target.value }
                                                                })}
                                                                placeholder={`Enter ${field}`}
                                                            />
                                                        </div>
                                                    ))}
                                                    {/* Dynamically added custom fields (for this specific asset) */}
                                                    {Object.keys(formData.specs).filter(f => !categories.find(c => c.name === formData.category)?.fields.includes(f)).map(field => (
                                                        <div key={field}>
                                                            <label className="block text-sm font-semibold text-gray-700 mb-1.5 capitalize">{field.replace(/_/g, ' ')} <span className="text-[10px] text-blue-500 font-bold ml-1">(Custom)</span></label>
                                                            <input
                                                                type="text"
                                                                className="w-full p-2.5 bg-blue-50/30 border border-blue-100 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                                value={formData.specs[field] || ''}
                                                                onChange={e => setFormData({
                                                                    ...formData,
                                                                    specs: { ...formData.specs, [field]: e.target.value }
                                                                })}
                                                            />
                                                        </div>
                                                    ))}
                                                </>
                                            )}
                                        </div>

                                        {showAddField && (
                                            <div className="mt-6 p-4 bg-slate-50 border border-slate-200 rounded-2xl animate-in zoom-in-95">
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="text"
                                                        className="flex-1 p-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-400"
                                                        placeholder="New Field Name (e.g. Warranty ID)"
                                                        value={newCustomField}
                                                        onChange={e => setNewCustomField(e.target.value)}
                                                        autoFocus
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (newCustomField.trim()) {
                                                                setFormData({ ...formData, specs: { ...formData.specs, [newCustomField.trim()]: '' } });
                                                                setNewCustomField('');
                                                                setShowAddField(false);
                                                            }
                                                        }}
                                                        className="bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold"
                                                    >
                                                        Add
                                                    </button>
                                                    <button type="button" onClick={() => setShowAddField(false)} className="text-slate-400"><X size={18} /></button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="pt-6 flex justify-end gap-3 border-t border-gray-100">
                                    <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 rounded-xl font-medium transition-colors">Cancel</button>
                                    <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-200 transition-all font-medium flex items-center gap-2">
                                        <Save size={18} />
                                        Save Asset
                                    </button>
                                </div>
                            </form >
                        </div >
                    </div >
                )
            }

            {/* History Modal */}
            {
                showHistory && selectedAsset && (
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[80vh] flex flex-col">
                            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                <div>
                                    <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                                        <History size={20} className="text-blue-600" />
                                        Asset History
                                    </h3>
                                    <p className="text-sm text-gray-500 mt-1">Timeline for {selectedAsset.sku_id}</p>
                                </div>
                                <button onClick={() => setShowHistory(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="p-6 overflow-y-auto custom-scrollbar">
                                {assetLogs.length === 0 ? (
                                    <div className="text-center py-12 text-gray-400">
                                        <Clock size={48} className="mx-auto mb-3 opacity-20" />
                                        <p>No history records found for this asset.</p>
                                    </div>
                                ) : (
                                    <div className="relative border-l-2 border-blue-100 ml-3 space-y-8 py-2">
                                        {assetLogs.map((log, idx) => (
                                            <div key={log.id} className="relative pl-8">
                                                <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-white border-2 border-blue-500"></div>
                                                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 mb-1">
                                                    <span className="font-bold text-gray-800 text-sm">{log.action}</span>
                                                    <span className="text-xs text-gray-400 font-mono">{new Date(log.timestamp).toLocaleString()}</span>
                                                </div>

                                                <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">
                                                    {log.remarks && (
                                                        <div className="mb-2 pb-2 border-b border-gray-200/50">
                                                            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Reason</span>
                                                            <p className="text-gray-800 italic">"{log.remarks}"</p>
                                                        </div>
                                                    )}
                                                    {log.details && <p className="mb-1 text-xs text-gray-500">{log.details}</p>}
                                                    {log.old_location && log.new_location && (
                                                        <div className="flex items-center gap-2 text-xs mt-2">
                                                            <span className="text-gray-500">{log.old_location}</span>
                                                            <span className="text-blue-400">→</span>
                                                            <span className="font-medium text-gray-700">{log.new_location}</span>
                                                        </div>
                                                    )}
                                                    {log.old_status && log.new_status && (
                                                        <div className="flex items-center gap-2 text-xs mt-2">
                                                            <span className={`px-2 py-0.5 rounded-full bg-gray-200 text-gray-600`}>{log.old_status}</span>
                                                            <span className="text-blue-400">→</span>
                                                            <span className={`px-2 py-0.5 rounded-full ${log.new_status === 'Working' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                                {log.new_status}
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )
            }
            {/* Category Modal */}
            {
                showCatModal && (
                    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
                            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                                    <Settings size={20} className="text-blue-600" />
                                    {editingCategory ? 'Edit Category' : 'Manage Categories'}
                                </h3>
                                <button onClick={() => { setShowCatModal(false); handleCancelEdit(); }} className="text-gray-400 hover:text-gray-600 transition-colors">
                                    <X size={20} />
                                </button>
                            </div>
                            <div className="p-6">
                                <form onSubmit={handleAddCategory} className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Category Name</label>
                                        <input
                                            type="text"
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                            value={newCatName}
                                            onChange={e => setNewCatName(e.target.value)}
                                            placeholder="e.g. Projector"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Fields (comma separated)</label>
                                        <textarea
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none h-24 resize-none"
                                            value={newCatFields}
                                            onChange={e => setNewCatFields(e.target.value)}
                                            placeholder="e.g. lumens, resolution, lamp_hours"
                                        />
                                        <p className="text-xs text-gray-400 mt-1">Enter field names for specs, separated by commas.</p>
                                    </div>
                                    <div className="flex gap-2">
                                        {editingCategory && (
                                            <button type="button" onClick={handleCancelEdit} className="w-1/3 py-2.5 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 font-medium transition-colors">
                                                Cancel
                                            </button>
                                        )}
                                        <button type="submit" className={`flex-1 py-2.5 ${editingCategory ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'} text-white rounded-xl font-medium transition-colors`}>
                                            {editingCategory ? 'Update Category' : 'Add Category'}
                                        </button>
                                    </div>
                                </form>
                                <div className="mt-6 border-t border-gray-100 pt-4">
                                    <h4 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Existing Categories</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {categories.map(cat => (
                                            <div key={cat.id} className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-200">
                                                <span className="text-sm font-medium text-gray-700">{cat.name}</span>
                                                <div className="flex gap-1 ml-1">
                                                    <button onClick={() => handleEditCategory(cat)} className="text-blue-400 hover:text-blue-600"><Edit2 size={14} /></button>
                                                    {user?.role === 'Admin' && (
                                                        <button onClick={() => handlePurgeCategory(cat)} className="text-red-400 hover:text-red-600 ml-1" title="Purge Data (Admin Only)"><Trash2 size={14} /></button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }

            {/* Transfer Modal */}
            {showTransferModal && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="text-xl font-bold text-gray-800">
                                Transfer Asset
                            </h3>
                            <button
                                onClick={() => {
                                    setShowTransferModal(false);
                                    setSelectedAsset(null);
                                }}
                                className="text-gray-400 hover:text-gray-600 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <form onSubmit={handleTransfer} className="p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                    New Location
                                </label>
                                <select
                                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                    value={transferLocation}
                                    onChange={e => setTransferLocation(e.target.value)}
                                    required
                                >
                                    <option value="">Select Location</option>
                                    {locations.map(loc => (
                                        <option key={loc.id} value={loc.id}>
                                            {loc.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                                    Remarks / Reason
                                </label>
                                <textarea
                                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                                    rows="3"
                                    value={transferRemarks}
                                    onChange={e => setTransferRemarks(e.target.value)}
                                    placeholder="Enter reason for transfer..."
                                    required
                                />
                            </div>
                            <button
                                type="submit"
                                className="w-full py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium transition-colors"
                            >
                                Transfer Asset
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div >
    );
};

export default Assets;