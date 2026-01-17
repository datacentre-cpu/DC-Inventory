import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Box, AlertTriangle, CheckCircle, XCircle, Activity, TrendingUp, Search, Zap, Cpu, Network, Printer, Monitor } from 'lucide-react';
import DepartmentAssetTables from '../components/DepartmentAssetTables';

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [assets, setAssets] = useState([]);
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [quickSearchSKU, setQuickSearchSKU] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const [assetsRes, locationsRes] = await Promise.all([
                api.get('/assets'),
                api.get('/locations')
            ]);

            const assetsData = assetsRes.data;
            setAssets(assetsData);
            setLocations(locationsRes.data);

            // Calculate stats
            const statusCounts = assetsData.reduce((acc, curr) => {
                acc[curr.status] = (acc[curr.status] || 0) + 1;
                return acc;
            }, {});

            const categoryCounts = assetsData.reduce((acc, curr) => {
                acc[curr.category] = (acc[curr.category] || 0) + 1;
                return acc;
            }, {});

            // Department/Location counts
            const locationCounts = {};
            assetsData.forEach(asset => {
                const loc = asset.location_path || 'Unassigned';
                const dept = loc.split(' > ')[0] || 'Unassigned';
                locationCounts[dept] = (locationCounts[dept] || 0) + 1;
            });

            // Recent activity (last 7 days)
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            const recentAssets = assetsData.filter(asset => {
                const createdDate = new Date(asset.created_at || asset.purchase_year);
                return createdDate >= sevenDaysAgo;
            });

            // System health percentage
            const workingCount = statusCounts['Working'] || 0;
            const healthPercentage = assetsData.length > 0 ? ((workingCount / assetsData.length) * 100).toFixed(1) : 0;

            setStats({
                total: assetsData.length,
                healthPercentage,
                recentActivity: recentAssets.length,
                status: [
                    { name: 'Working', value: statusCounts['Working'] || 0, color: '#22c55e' },
                    { name: 'In Repair', value: statusCounts['In Repair'] || 0, color: '#eab308' },
                    { name: 'Obsolete', value: statusCounts['Obsolete'] || 0, color: '#ef4444' }
                ],
                category: Object.keys(categoryCounts).map(key => ({
                    name: key,
                    count: categoryCounts[key]
                })),
                departments: Object.entries(locationCounts)
                    .map(([name, count]) => ({ name, count }))
                    .sort((a, b) => b.count - a.count)
                    .slice(0, 10)
            });
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleCardClick = (status) => {
        navigate('/assets', { state: { statusFilter: status } });
    };

    const handleQuickSearch = (e) => {
        e.preventDefault();
        if (quickSearchSKU.trim()) {
            navigate('/assets', { state: { searchTerm: quickSearchSKU.trim() } });
        }
    };

    const getCategoryIcon = (category) => {
        const icons = {
            'Computer': <Cpu size={20} className="text-indigo-600" />,
            'Switch': <Network size={20} className="text-blue-600" />,
            'Printer': <Printer size={20} className="text-green-600" />,
            'Monitor': <Monitor size={20} className="text-purple-600" />
        };
        return icons[category] || <Box size={20} className="text-slate-600" />;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
                    <p className="text-slate-600">Loading dashboard...</p>
                </div>
            </div>
        );
    }

    if (!stats) return <div>No data available</div>;

    return (
        <div className="min-h-screen bg-slate-50 p-6">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-slate-800 mb-2">Dashboard Overview</h1>
                <p className="text-sm text-slate-500">SVIT Centralized Inventory System</p>
            </div>

            {/* KPI Tiles */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {/* Total Assets */}
                <div
                    className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 cursor-pointer hover:shadow-lg transition-all group"
                    onClick={() => navigate('/assets')}
                >
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Assets</p>
                            <h3 className="text-4xl font-bold text-slate-800 mt-2">{stats.total}</h3>
                        </div>
                        <div className="bg-indigo-100 p-3 rounded-xl group-hover:bg-indigo-200 transition-colors">
                            <Box className="text-indigo-600 h-6 w-6" />
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-4">
                        {stats.category.slice(0, 4).map(cat => (
                            <div key={cat.name} className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded-lg">
                                {getCategoryIcon(cat.name)}
                                <span className="text-xs font-medium text-slate-600">{cat.count}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* System Health */}
                <div className="bg-gradient-to-br from-green-500 to-emerald-600 p-6 rounded-2xl shadow-lg text-white">
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <p className="text-xs font-semibold text-green-100 uppercase tracking-wider">System Health</p>
                            <h3 className="text-4xl font-bold mt-2">{stats.healthPercentage}%</h3>
                        </div>
                        <div className="bg-white/20 p-3 rounded-xl backdrop-blur-sm">
                            <Activity className="h-6 w-6" />
                        </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                        <CheckCircle size={16} />
                        <span className="text-green-100">{stats.status[0].value} assets working</span>
                    </div>
                </div>

                {/* Recent Activity */}
                <div
                    className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 cursor-pointer hover:shadow-lg transition-all group"
                    onClick={() => navigate('/assets')}
                >
                    <div className="flex justify-between items-start mb-4">
                        <div>
                            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Recent Activity</p>
                            <h3 className="text-4xl font-bold text-slate-800 mt-2">{stats.recentActivity}</h3>
                        </div>
                        <div className="bg-blue-100 p-3 rounded-xl group-hover:bg-blue-200 transition-colors">
                            <TrendingUp className="text-blue-600 h-6 w-6" />
                        </div>
                    </div>
                    <p className="text-xs text-slate-500">Assets added/transferred (Last 7 days)</p>
                </div>

                {/* Quick Action Zone */}
                <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-2xl shadow-lg text-white">
                    <div className="flex items-center gap-2 mb-4">
                        <Zap className="h-5 w-5" />
                        <p className="text-xs font-semibold uppercase tracking-wider">Quick Search</p>
                    </div>
                    <form onSubmit={handleQuickSearch} className="space-y-3">
                        <input
                            type="text"
                            placeholder="Enter SKU ID..."
                            value={quickSearchSKU}
                            onChange={(e) => setQuickSearchSKU(e.target.value)}
                            className="w-full px-4 py-2 rounded-lg text-slate-800 text-sm focus:ring-2 focus:ring-white/50 outline-none"
                        />
                        <button
                            type="submit"
                            className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-sm py-2 rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-2"
                        >
                            <Search size={16} />
                            Find Asset
                        </button>
                    </form>
                </div>
            </div>

            {/* Visual Analytics */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                {/* Distribution Chart */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Box size={20} className="text-indigo-600" />
                        Asset Distribution
                    </h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={stats.category}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={50}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="count"
                                    label={(entry) => entry.name}
                                >
                                    {stats.category.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'][index % 5]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Status Map */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                    <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <Activity size={20} className="text-green-600" />
                        Status Overview
                    </h3>
                    <div className="space-y-4 mt-6">
                        {stats.status.map(status => {
                            const percentage = stats.total > 0 ? ((status.value / stats.total) * 100).toFixed(1) : 0;
                            return (
                                <div key={status.name}>
                                    <div className="flex justify-between items-center mb-2">
                                        <span className="text-sm font-semibold text-slate-700">{status.name}</span>
                                        <span className="text-xs font-bold text-slate-600">{status.value} ({percentage}%)</span>
                                    </div>
                                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full transition-all duration-500"
                                            style={{ width: `${percentage}%`, backgroundColor: status.color }}
                                        ></div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Department Load */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                    <h3 className="text-lg font-bold text-slate-800 mb-4">Department Load</h3>
                    <div className="h-64 overflow-y-auto">
                        <ResponsiveContainer width="100%" height={Math.max(250, stats.departments.length * 40)}>
                            <BarChart data={stats.departments} layout="vertical">
                                <XAxis type="number" />
                                <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                                <Tooltip />
                                <Bar dataKey="count" fill="#6366f1" radius={[0, 8, 8, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Department & Year-wise Tables */}
            <div className="mt-8">
                <DepartmentAssetTables />
            </div>
        </div>
    );
};

export default Dashboard;