import { useState, useEffect } from 'react';
import api from '../utils/api';
import { Users as UsersIcon, Plus, Edit2, Trash2, X, Shield, User, Eye, EyeOff, CheckSquare, Square, Database, Download, Upload } from 'lucide-react';

const Users = () => {
    const [users, setUsers] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [modalMode, setModalMode] = useState('add');
    const [selectedUser, setSelectedUser] = useState(null);
    const [visiblePasswords, setVisiblePasswords] = useState({});

    const [formData, setFormData] = useState({
        username: '',
        email: '',
        password: '',
        role: 'Viewer',
        dept_code: '',
        authorized_departments: []
    });

    useEffect(() => {
        fetchUsers();
        fetchDepartments();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await api.get('/users');
            setUsers(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const fetchDepartments = async () => {
        try {
            const res = await api.get('/locations/departments');
            setDepartments(res.data);
        } catch (err) {
            console.error('Failed to fetch departments', err);
        }
    };

    const togglePasswordVisibility = (userId) => {
        setVisiblePasswords(prev => ({
            ...prev,
            [userId]: !prev[userId]
        }));
    };

    const toggleDepartment = (deptCode) => {
        setFormData(prev => {
            const authorized = prev.authorized_departments || [];
            if (authorized.includes(deptCode)) {
                return {
                    ...prev,
                    authorized_departments: authorized.filter(d => d !== deptCode)
                };
            } else {
                return {
                    ...prev,
                    authorized_departments: [...authorized, deptCode]
                };
            }
        });
    };

    const toggleAllDepartments = () => {
        const allDeptCodes = departments.map(d => d.code);
        const authorized = formData.authorized_departments || [];

        if (authorized.length === allDeptCodes.length) {
            // Deselect all
            setFormData(prev => ({ ...prev, authorized_departments: [] }));
        } else {
            // Select all
            setFormData(prev => ({ ...prev, authorized_departments: allDeptCodes }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const submitData = {
                username: formData.username,
                email: formData.email,
                role: formData.role,
                dept_code: formData.dept_code,
                authorized_departments: formData.authorized_departments || []
            };

            if (modalMode === 'add') {
                submitData.password = formData.password;
                await api.post('/users', submitData);
            } else {
                if (formData.password) submitData.password = formData.password;
                await api.put(`/users/${selectedUser.id}`, submitData);
            }
            setShowModal(false);
            fetchUsers();
            resetForm();
        } catch (err) {
            alert(err.response?.data?.error || 'Operation failed');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure?')) return;
        try {
            await api.delete(`/users/${id}`);
            fetchUsers();
        } catch (err) {
            alert('Failed to delete user');
        }
    };

    const openEdit = (user) => {
        setModalMode('edit');
        setSelectedUser(user);
        setFormData({
            username: user.username || '',
            email: user.email || '',
            password: '',
            role: user.role,
            dept_code: user.dept_code || '',
            authorized_departments: user.authorized_departments || []
        });
        setShowModal(true);
    };

    const resetForm = () => {
        setFormData({
            username: '',
            email: '',
            password: '',
            role: 'Viewer',
            dept_code: '',
            authorized_departments: []
        });
        setSelectedUser(null);
    };

    const handleBackup = async () => {
        try {
            const response = await api.get('/admin/backup', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            const date = new Date().toISOString().split('T')[0];
            link.setAttribute('download', `svit_inventory_backup_${date}.db`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            console.error('Backup failed', err);
            alert('Failed to download backup');
        }
    };

    const handleRestore = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!window.confirm('WARNING: This will overwrite the current database with the uploaded file. Current data will be replaced. A backup of the current state will be created on the server before replacement. Continue?')) {
            e.target.value = null;
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        try {
            setLoading(true);
            await api.post('/admin/restore', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            alert('Database restored successfully! The page will now reload.');
            window.location.reload();
        } catch (err) {
            console.error('Restore failed', err);
            alert(err.response?.data?.error || 'Restore failed');
            setLoading(false);
        } finally {
            e.target.value = null;
        }
    };

    if (loading) return <div className="text-center py-10">Loading...</div>;

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h2 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                        <div className="p-2 bg-purple-600 rounded-xl text-white shadow-lg shadow-purple-200">
                            <UsersIcon size={24} />
                        </div>
                        User Management
                    </h2>
                    <p className="text-gray-500 mt-1 ml-14">Manage system access and department permissions.</p>
                </div>
                <button
                    onClick={() => { setModalMode('add'); resetForm(); setShowModal(true); }}
                    className="flex items-center gap-2 bg-purple-600 text-white px-5 py-2.5 rounded-xl hover:bg-purple-700 hover:shadow-lg hover:shadow-purple-200 transition-all font-medium"
                >
                    <Plus size={18} />
                    Add User
                </button>
            </div>

            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden mb-8">
                <table className="min-w-full divide-y divide-gray-100">
                    <thead className="bg-gray-50/80">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">User</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Password</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Role</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">Authorized Departments</th>
                            <th className="px-6 py-4 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {users.map(user => (
                            <tr key={user.id} className="hover:bg-purple-50/30 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500">
                                            <User size={16} />
                                        </div>
                                        <div>
                                            <div className="font-medium text-gray-900">{user.username}</div>
                                            {user.email && <div className="text-xs text-gray-500">{user.email}</div>}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                                            {visiblePasswords[user.id] ? (user.visible_password || 'N/A') : '••••••••'}
                                        </span>
                                        <button
                                            onClick={() => togglePasswordVisibility(user.id)}
                                            className="text-gray-400 hover:text-gray-600"
                                        >
                                            {visiblePasswords[user.id] ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${user.role === 'Admin' ? 'bg-purple-100 text-purple-700' :
                                        user.role === 'Staff' ? 'bg-blue-100 text-blue-700' :
                                            'bg-gray-100 text-gray-700'
                                        }`}>
                                        {user.role}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">
                                    {user.role === 'Admin' ? (
                                        <span className="text-purple-600 font-semibold">All Departments</span>
                                    ) : (
                                        <div className="flex flex-wrap gap-1">
                                            {user.authorized_departments && user.authorized_departments.length > 0 ? (
                                                user.authorized_departments.map(dept => (
                                                    <span key={dept} className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full font-medium">
                                                        {dept}
                                                    </span>
                                                ))
                                            ) : (
                                                <span className="text-gray-400 italic">No departments assigned</span>
                                            )}
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <div className="flex justify-end gap-2">
                                        <button onClick={() => openEdit(user)} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors">
                                            <Edit2 size={16} />
                                        </button>
                                        <button onClick={() => handleDelete(user.id)} className="p-1.5 text-red-600 hover:bg-red-100 rounded-lg transition-colors">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* System Backup & Restore Section */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6">
                <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-4">
                    <Database size={20} className="text-indigo-600" />
                    System Maintenance
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="p-6 bg-indigo-50 rounded-xl border border-indigo-100">
                        <h4 className="font-bold text-indigo-900 mb-2 flex items-center gap-2">
                            <Download size={18} />
                            Backup Database
                        </h4>
                        <p className="text-sm text-indigo-700 mb-4">
                            Download a complete copy of the system database (`.db`).
                            Keep this file safe for recovery.
                        </p>
                        <button
                            onClick={handleBackup}
                            className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-indigo-700 transition-colors shadow-sm"
                        >
                            Download Backup
                        </button>
                    </div>

                    <div className="p-6 bg-amber-50 rounded-xl border border-amber-100">
                        <h4 className="font-bold text-amber-900 mb-2 flex items-center gap-2">
                            <Upload size={18} />
                            Restore Database
                        </h4>
                        <p className="text-sm text-amber-800 mb-4">
                            Upload a backup file to restore the system.
                            <b className="block mt-1">⚠️ This will overwrite current data!</b>
                        </p>
                        <label className="bg-white border border-amber-300 text-amber-700 px-4 py-2 rounded-lg text-sm font-bold hover:bg-amber-50 transition-colors shadow-sm cursor-pointer inline-block">
                            <span className="flex items-center gap-2">
                                <Upload size={16} />
                                Select Backup File
                            </span>
                            <input
                                type="file"
                                accept=".db"
                                onChange={handleRestore}
                                className="hidden"
                            />
                        </label>
                    </div>
                </div>
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden max-h-[90vh] flex flex-col">
                        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="text-xl font-bold text-gray-800">
                                {modalMode === 'add' ? 'Create New User' : 'Edit User'}
                            </h3>
                            <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100 rounded-lg transition-colors">
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Username</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                                    <input
                                        type="text"
                                        className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all font-medium"
                                        placeholder="USER-NAME"
                                        value={formData.username}
                                        onChange={e => setFormData({ ...formData, username: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>

                            {modalMode === 'add' ? (
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Password</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                            <Shield size={16} />
                                        </div>
                                        <input
                                            type="text"
                                            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all font-medium font-mono"
                                            placeholder="Enter password..."
                                            value={formData.password}
                                            onChange={e => setFormData({ ...formData, password: e.target.value })}
                                            required
                                        />
                                    </div>
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">New Password (leave blank to keep current)</label>
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                            <Shield size={16} />
                                        </div>
                                        <input
                                            type="text"
                                            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 outline-none transition-all font-medium font-mono"
                                            placeholder="Enter new password..."
                                            value={formData.password}
                                            onChange={e => setFormData({ ...formData, password: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-semibold text-gray-700 mb-1">Role</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {['Viewer', 'Staff', 'Admin'].map(r => (
                                        <button
                                            key={r}
                                            type="button"
                                            onClick={() => setFormData({ ...formData, role: r })}
                                            className={`py-2 px-3 rounded-lg text-sm font-bold border transition-all ${formData.role === r
                                                ? 'bg-purple-600 text-white border-purple-600 shadow-lg shadow-purple-200'
                                                : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                                }`}
                                        >
                                            {r}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Department Selection (Only for Non-Admins) */}
                            {formData.role !== 'Admin' && (
                                <div className="animate-in fade-in slide-in-from-top-2">
                                    <div className="flex justify-between items-center mb-1">
                                        <label className="block text-sm font-semibold text-gray-700">Authorized Departments</label>
                                        {formData.authorized_departments.length > 0 && (
                                            <span className="bg-purple-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                                                {formData.authorized_departments.length}
                                            </span>
                                        )}
                                    </div>
                                    <div className="border border-gray-200 rounded-xl p-3 max-h-48 overflow-y-auto bg-gray-50">
                                        {/* Select All Option */}
                                        <label className="flex items-center gap-2 p-2 hover:bg-purple-50 rounded-lg cursor-pointer group mb-2 border-b border-gray-200 pb-3">
                                            <input
                                                type="checkbox"
                                                className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-0 cursor-pointer"
                                                checked={formData.authorized_departments.length === departments.length && departments.length > 0}
                                                onChange={toggleAllDepartments}
                                            />
                                            <span className="text-sm font-bold text-purple-600">
                                                Select All Departments
                                            </span>
                                        </label>

                                        {/* Individual Department Checkboxes */}
                                        {departments.length > 0 ? (
                                            <div className="space-y-1.5">
                                                {departments.map(dept => (
                                                    <label key={dept.code} className="flex items-center gap-2 p-2 hover:bg-purple-50 rounded-lg cursor-pointer group">
                                                        <input
                                                            type="checkbox"
                                                            className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-0 cursor-pointer"
                                                            checked={formData.authorized_departments.includes(dept.code)}
                                                            onChange={() => toggleDepartment(dept.code)}
                                                        />
                                                        <div className="flex-1">
                                                            <div className={`text-sm font-medium ${formData.authorized_departments.includes(dept.code) ? 'text-purple-700' : 'text-gray-700'}`}>
                                                                {dept.code}
                                                            </div>
                                                            <div className="text-xs text-gray-500">{dept.name}</div>
                                                        </div>
                                                    </label>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-xs text-gray-400 italic text-center py-2">No departments available</p>
                                        )}
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1.5">
                                        {formData.role === 'Staff' ? 'Staff can view and edit assets in selected departments' : 'Viewers can only view assets in selected departments'}
                                    </p>
                                </div>
                            )}

                            {formData.role === 'Admin' && (
                                <div className="bg-purple-50 border border-purple-200 rounded-xl p-3">
                                    <p className="text-sm text-purple-700 font-medium">
                                        ℹ️ Admin users have access to all departments automatically.
                                    </p>
                                </div>
                            )}

                            <button type="submit" className="w-full py-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 font-medium transition-colors">
                                {modalMode === 'add' ? 'Create User' : 'Update User'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Users;