import { useState, useEffect } from 'react';
import api from '../utils/api';
import { ChevronRight, ChevronDown, Building, Layers, MapPin, Plus, Upload, RefreshCw, Edit2, Trash2, Save, X } from 'lucide-react';

const Locations = () => {
    const [tree, setTree] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState({});
    const [showImport, setShowImport] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('add');
    const [selectedNode, setSelectedNode] = useState(null);

    // Smart Form Data
    const [existingDepts, setExistingDepts] = useState([]);
    const [existingFloors, setExistingFloors] = useState(['GF', 'FF', 'SF', 'TF']); // Defaults

    const [formData, setFormData] = useState({
        dept_code: '', dept_name: '', floor_code: '', room_code: '', room_type: 'Class', description: ''
    });
    const [isNewDept, setIsNewDept] = useState(false);
    const [isNewFloor, setIsNewFloor] = useState(false);

    const [importFile, setImportFile] = useState(null);
    const [importResult, setImportResult] = useState(null);

    useEffect(() => {
        fetchLocations();
    }, []);

    const fetchLocations = async () => {
        setLoading(true);
        try {
            const res = await api.get('/locations');
            setTree(res.data);

            // Extract existing metadata for dropdowns
            const depts = res.data.map(d => ({ code: d.code, name: d.name }));
            setExistingDepts(depts);

            // Extract floors (naive approach: just collect all unique floor codes found)
            const floors = new Set(['GF', 'FF', 'SF', 'TF']);
            res.data.forEach(d => {
                d.children?.forEach(f => floors.add(f.name));
            });
            setExistingFloors(Array.from(floors));

        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const toggleExpand = (id) => {
        setExpanded(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const handleImport = async (e) => {
        e.preventDefault();
        if (!importFile) return;
        const data = new FormData();
        data.append('file', importFile);
        try {
            const res = await api.post('/import/departments', data, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setImportResult({ success: true, message: res.data.message });
            fetchLocations();
            setShowImport(false);
        } catch (err) {
            const errorMsg = err.response?.data?.message || err.response?.data?.error || 'Import failed';
            const details = err.response?.data?.errors ? ': ' + err.response.data.errors.join(', ') : '';
            setImportResult({ success: false, message: `${errorMsg}${details}` });
        }
    };

    const handleDelete = async (node) => {
        const typeLabel = node.type === 'dept' ? 'Department' : node.type === 'floor' ? 'Floor' : 'Location';
        if (!window.confirm(`Are you sure you want to delete this ${typeLabel}? This action cannot be undone.`)) return;

        try {
            if (node.type === 'dept') {
                await api.delete(`/locations/departments/${node.id}`);
            } else if (node.type === 'floor') {
                await api.delete('/locations/floors', {
                    data: { dept_id: node.dept_id, floor_code: node.name }
                });
            } else {
                await api.delete(`/locations/${node.id}`);
            }
            fetchLocations();
        } catch (err) {
            alert(err.response?.data?.error || 'Failed to delete');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (modalMode === 'add_dept') {
                await api.post('/locations/departments', {
                    dept_code: formData.dept_code,
                    dept_name: formData.dept_name
                });
            } else if (modalMode === 'add') {
                await api.post('/locations', formData);
            } else {
                // Edit Mode
                if (selectedNode.type === 'dept') {
                    await api.put(`/locations/departments/${selectedNode.id}`, {
                        dept_name: formData.dept_name,
                        dept_code: formData.dept_code
                    });
                } else if (selectedNode.type === 'floor') {
                    await api.put('/locations/floors', {
                        dept_id: selectedNode.dept_id,
                        old_floor_code: selectedNode.name,
                        new_floor_code: formData.floor_code
                    });
                } else {
                    // Room
                    await api.put(`/locations/${selectedNode.id}`, formData);
                }
            }
            setShowModal(false);
            fetchLocations();
            resetForm();
        } catch (err) {
            alert(err.response?.data?.error || 'Operation failed');
        }
    };

    const resetForm = () => {
        setFormData({ dept_code: '', dept_name: '', floor_code: '', room_code: '', room_type: 'Class', description: '' });
        setIsNewDept(false);
        setIsNewFloor(false);
        setSelectedNode(null);
    };

    const openAdd = () => {
        setModalMode('add');
        resetForm();
        setShowModal(true);
    };

    const openAddDept = () => {
        setModalMode('add_dept');
        resetForm();
        setShowModal(true);
    };

    const openEdit = (node) => {
        setModalMode('edit');
        setSelectedNode(node);

        if (node.type === 'dept') {
            setFormData({
                dept_code: node.code,
                dept_name: node.name,
                floor_code: '', room_code: '', room_type: '', description: ''
            });
        } else if (node.type === 'floor') {
            setFormData({
                dept_code: '', dept_name: '',
                floor_code: node.name,
                room_code: '', room_type: '', description: ''
            });
        } else {
            // Room
            setFormData({
                dept_code: '', // Not editable
                dept_name: '',
                floor_code: '',
                room_code: node.name,
                room_type: node.type || 'Class',
                description: node.description || ''
            });
        }
        setShowModal(true);
    };

    const renderNode = (node, level = 0) => {
        const isExpanded = expanded[node.id || node.name];
        const hasChildren = node.children && node.children.length > 0;
        const paddingLeft = `${level * 1.5 + 1}rem`;
        const type = node.type || (level === 0 ? 'dept' : level === 1 ? 'floor' : 'room');

        return (
            <div key={node.id || node.name} className="transition-all duration-200">
                <div
                    className={`flex items-center p-3 hover:bg-blue-50/50 border-b border-gray-100 cursor-pointer group ${level === 0 ? 'bg-gray-50/80 font-semibold' : ''}`}
                    style={{ paddingLeft }}
                    onClick={() => hasChildren && toggleExpand(node.id || node.name)}
                >
                    <div className="mr-3 text-gray-400 w-4 transition-transform duration-200">
                        {hasChildren && (
                            isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />
                        )}
                    </div>

                    <div className={`mr-3 p-1.5 rounded-lg ${type === 'dept' ? 'bg-blue-100 text-blue-600' : type === 'floor' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'}`}>
                        {type === 'dept' && <Building size={16} />}
                        {type === 'floor' && <Layers size={16} />}
                        {type === 'room' || type === 'unknown' ? <MapPin size={16} /> : null}
                    </div>

                    <span className="text-sm flex-1 text-gray-700">
                        {node.name} {node.code ? <span className="text-gray-400 text-xs ml-1">({node.code})</span> : ''}
                    </span>

                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 mr-4">
                        {type === 'room' && (
                            <span className="text-xs bg-gray-200 px-2 py-1 rounded-full text-gray-600 font-medium">
                                {node.type}
                            </span>
                        )}
                        <button onClick={(e) => { e.stopPropagation(); openEdit(node); }} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md transition-colors" title="Edit">
                            <Edit2 size={14} />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleDelete(node); }} className="p-1.5 text-red-600 hover:bg-red-100 rounded-md transition-colors" title="Delete">
                            <Trash2 size={14} />
                        </button>
                    </div>
                </div>

                {isExpanded && hasChildren && (
                    <div className="animate-in slide-in-from-top-2 duration-200">
                        {node.children.map(child => renderNode(child, level + 1))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="max-w-6xl mx-auto p-6">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <div className="p-2 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-200">
                            <MapPin size={24} />
                        </div>
                        Location Management
                    </h2>
                    <p className="text-gray-500 mt-1 ml-14">Manage departments, floors, and rooms hierarchy.</p>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={fetchLocations}
                        className="p-2.5 text-gray-600 hover:bg-white hover:shadow-md rounded-xl transition-all border border-transparent hover:border-gray-200"
                        title="Sync/Refresh"
                    >
                        <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
                    </button>
                    <button
                        onClick={() => setShowImport(!showImport)}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-xl transition-all font-medium ${showImport ? 'bg-blue-100 text-blue-700' : 'bg-white text-gray-700 hover:shadow-md border border-gray-200'}`}
                    >
                        <Upload size={18} />
                        {showImport ? 'Hide Import' : 'Import'}
                    </button>
                    <button
                        onClick={openAddDept}
                        className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-5 py-2.5 rounded-xl hover:bg-indigo-100 transition-all font-medium border border-indigo-100"
                    >
                        <Building size={18} />
                        Add Department
                    </button>
                    <button
                        onClick={openAdd}
                        className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-200 transition-all font-medium"
                    >
                        <Plus size={18} />
                        Add Location
                    </button>
                </div>
            </div>

            {showImport && (
                <div className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-xl mb-8 border border-blue-100 animate-in fade-in slide-in-from-top-4">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <Upload size={20} className="text-blue-600" />
                        Import Locations (Excel)
                    </h3>
                    <form onSubmit={handleImport} className="flex gap-4 items-end">
                        <div className="flex-1">
                            <div className="relative">
                                <input
                                    type="file"
                                    accept=".xlsx"
                                    onChange={e => setImportFile(e.target.files[0])}
                                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer border border-gray-200 rounded-xl bg-gray-50/50"
                                />
                            </div>
                        </div>
                        <button type="submit" disabled={!importFile} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl disabled:bg-gray-300 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-blue-200 transition-all font-medium">
                            Upload File
                        </button>
                    </form>
                    {importResult && (
                        <div className={`mt-4 p-3 rounded-xl text-sm font-medium ${importResult.success ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
                            {importResult.message}
                        </div>
                    )}
                </div>
            )}

            {showModal && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden transform transition-all scale-100">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="text-xl font-bold text-gray-800">
                                {modalMode === 'add_dept' ? 'Add New Department' :
                                    modalMode === 'add' ? 'Add New Location' :
                                        selectedNode?.type === 'dept' ? 'Edit Department' :
                                            selectedNode?.type === 'floor' ? 'Edit Floor' : 'Edit Location'}
                            </h3>
                            <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            {/* --- ADD DEPARTMENT MODE --- */}
                            {modalMode === 'add_dept' && (
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Department Code</label>
                                        <input
                                            type="text"
                                            placeholder="Department Code (e.g. CE)"
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.dept_code}
                                            onChange={e => setFormData({ ...formData, dept_code: e.target.value.toUpperCase() })}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Department Name</label>
                                        <input
                                            type="text"
                                            placeholder="Department Name (e.g. Computer Engineering)"
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.dept_name}
                                            onChange={e => setFormData({ ...formData, dept_name: e.target.value })}
                                            required
                                        />
                                    </div>
                                </div>
                            )}

                            {/* --- ADD MODE --- */}
                            {modalMode === 'add' && (
                                <>
                                    {/* Department Selection */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Department</label>
                                        {!isNewDept ? (
                                            <div className="flex gap-2">
                                                <select
                                                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                                    value={formData.dept_code}
                                                    onChange={e => {
                                                        const code = e.target.value;
                                                        if (code === 'NEW') {
                                                            setIsNewDept(true);
                                                            setFormData({ ...formData, dept_code: '', dept_name: '' });
                                                        } else {
                                                            const dept = existingDepts.find(d => d.code === code);
                                                            setFormData({ ...formData, dept_code: code, dept_name: dept?.name || '' });
                                                        }
                                                    }}
                                                    required
                                                >
                                                    <option value="">Select Department</option>
                                                    {existingDepts.map(d => (
                                                        <option key={d.code} value={d.code}>{d.name} ({d.code})</option>
                                                    ))}
                                                    <option value="NEW" className="font-bold text-blue-600">+ Add New Department</option>
                                                </select>
                                            </div>
                                        ) : (
                                            <div className="space-y-3 p-3 bg-blue-50 rounded-xl border border-blue-100 animate-in slide-in-from-top-2">
                                                <input
                                                    type="text"
                                                    placeholder="Department Code (e.g. CE)"
                                                    className="w-full p-2.5 bg-white border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                    value={formData.dept_code}
                                                    onChange={e => setFormData({ ...formData, dept_code: e.target.value.toUpperCase() })}
                                                    required
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Department Name"
                                                    className="w-full p-2.5 bg-white border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                    value={formData.dept_name}
                                                    onChange={e => setFormData({ ...formData, dept_name: e.target.value })}
                                                    required
                                                />
                                                <button type="button" onClick={() => setIsNewDept(false)} className="text-xs text-blue-600 hover:underline">Cancel</button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Floor Selection */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Floor</label>
                                        {!isNewFloor ? (
                                            <select
                                                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                                value={formData.floor_code}
                                                onChange={e => {
                                                    if (e.target.value === 'NEW') setIsNewFloor(true);
                                                    else setFormData({ ...formData, floor_code: e.target.value });
                                                }}
                                                required
                                            >
                                                <option value="">Select Floor</option>
                                                {existingFloors.map(f => (
                                                    <option key={f} value={f}>{f}</option>
                                                ))}
                                                <option value="NEW" className="font-bold text-blue-600">+ Add New Floor</option>
                                            </select>
                                        ) : (
                                            <div className="flex gap-2 animate-in slide-in-from-top-2">
                                                <input
                                                    type="text"
                                                    placeholder="Floor Code (e.g. TF)"
                                                    className="w-full p-2.5 bg-white border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                                                    value={formData.floor_code}
                                                    onChange={e => setFormData({ ...formData, floor_code: e.target.value.toUpperCase() })}
                                                    required
                                                />
                                                <button type="button" onClick={() => setIsNewFloor(false)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"><X size={18} /></button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Room Code */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Room Code / Number</label>
                                        <input
                                            type="text"
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.room_code}
                                            onChange={e => setFormData({ ...formData, room_code: e.target.value })}
                                            required
                                            placeholder="e.g. LAB-1, 101"
                                        />
                                    </div>

                                    {/* Room Type */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Room Type</label>
                                        <select
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.room_type}
                                            onChange={e => setFormData({ ...formData, room_type: e.target.value })}
                                        >
                                            <option value="Class">Classroom</option>
                                            <option value="Lab">Laboratory</option>
                                            <option value="Office">Office</option>
                                            <option value="Staff Room">Staff Room</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>

                                    {/* Description */}
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description (Optional)</label>
                                        <input
                                            type="text"
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.description}
                                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                                            placeholder="e.g. Computer Lab 1"
                                        />
                                    </div>
                                </>
                            )}

                            {/* --- EDIT MODE: DEPARTMENT --- */}
                            {modalMode === 'edit' && selectedNode?.type === 'dept' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Department Code</label>
                                        <input
                                            type="text"
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.dept_code}
                                            onChange={e => setFormData({ ...formData, dept_code: e.target.value.toUpperCase() })}
                                            required
                                        />
                                        <p className="text-xs text-amber-600 mt-1">Warning: Changing code will update all locations in this department.</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Department Name</label>
                                        <input
                                            type="text"
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.dept_name}
                                            onChange={e => setFormData({ ...formData, dept_name: e.target.value })}
                                            required
                                        />
                                    </div>
                                </>
                            )}

                            {/* --- EDIT MODE: FLOOR --- */}
                            {modalMode === 'edit' && selectedNode?.type === 'floor' && (
                                <>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Floor Code</label>
                                        <input
                                            type="text"
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.floor_code}
                                            onChange={e => setFormData({ ...formData, floor_code: e.target.value.toUpperCase() })}
                                            required
                                        />
                                        <p className="text-xs text-amber-600 mt-1">Warning: Changing this will update all locations on this floor.</p>
                                    </div>
                                </>
                            )}

                            {/* --- EDIT MODE: ROOM --- */}
                            {modalMode === 'edit' && (!selectedNode?.type || selectedNode?.type === 'room' || selectedNode?.type === 'Class' || selectedNode?.type === 'Lab' || selectedNode?.type === 'Office') && (
                                <>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Room Code / Number</label>
                                        <input
                                            type="text"
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.room_code}
                                            onChange={e => setFormData({ ...formData, room_code: e.target.value })}
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Room Type</label>
                                        <select
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.room_type}
                                            onChange={e => setFormData({ ...formData, room_type: e.target.value })}
                                        >
                                            <option value="Class">Classroom</option>
                                            <option value="Lab">Laboratory</option>
                                            <option value="Office">Office</option>
                                            <option value="Staff Room">Staff Room</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description (Optional)</label>
                                        <input
                                            type="text"
                                            className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                                            value={formData.description}
                                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                                            placeholder="e.g. Computer Lab 1"
                                        />
                                    </div>
                                </>
                            )}

                            <div className="pt-4 flex justify-end gap-3">
                                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 text-gray-600 hover:bg-gray-100 rounded-xl font-medium transition-colors">Cancel</button>
                                <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-200 transition-all font-medium flex items-center gap-2">
                                    <Save size={18} />
                                    Save
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-gray-100 overflow-hidden min-h-[400px]">
                {loading ? (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                        <RefreshCw size={32} className="animate-spin mb-4" />
                        <p>Loading hierarchy...</p>
                    </div>
                ) : tree.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                        <MapPin size={48} className="mb-4 opacity-20" />
                        <p>No locations found. Import or add one to get started.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-50">
                        {tree.map(dept => renderNode(dept, 0))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Locations;