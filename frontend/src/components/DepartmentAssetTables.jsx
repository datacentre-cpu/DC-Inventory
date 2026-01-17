import { useState, useEffect } from 'react';
import api from '../utils/api';
import { Box, TrendingUp, Calendar } from 'lucide-react';

const DepartmentAssetTables = () => {
    const [assets, setAssets] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAssets();
    }, []);

    const fetchAssets = async () => {
        try {
            const res = await api.get('/assets');
            setAssets(res.data);
        } catch (err) {
            console.error('Failed to fetch assets', err);
        } finally {
            setLoading(false);
        }
    };

    // Get unique categories
    const categories = [...new Set(assets.map(a => a.category))].filter(Boolean).sort();

    // Department-wise breakdown
    const getDepartmentStats = () => {
        const stats = {};

        assets.forEach(asset => {
            const dept = asset.department_code || 'Unassigned';
            if (!stats[dept]) {
                stats[dept] = {};
                categories.forEach(cat => stats[dept][cat] = 0);
            }
            if (asset.category) {
                stats[dept][asset.category] = (stats[dept][asset.category] || 0) + 1;
            }
        });

        return stats;
    };

    // Year-wise breakdown
    const getYearStats = () => {
        const stats = {};

        assets.forEach(asset => {
            const year = asset.purchase_year || 'NA';
            if (!stats[year]) {
                stats[year] = {};
                categories.forEach(cat => stats[year][cat] = 0);
            }
            if (asset.category) {
                stats[year][asset.category] = (stats[year][asset.category] || 0) + 1;
            }
        });

        return stats;
    };

    const deptStats = getDepartmentStats();
    const yearStats = getYearStats();

    // Calculate totals
    const calculateTotals = (stats) => {
        const totals = {};
        categories.forEach(cat => totals[cat] = 0);

        Object.values(stats).forEach(row => {
            categories.forEach(cat => {
                totals[cat] += row[cat] || 0;
            });
        });

        return totals;
    };

    const deptTotals = calculateTotals(deptStats);
    const yearTotals = calculateTotals(yearStats);

    if (loading) {
        return <div className="text-center py-8">Loading...</div>;
    }

    return (
        <div className="space-y-8">
            {/* Department-wise Table */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <Box size={20} className="text-indigo-600" />
                        Department-wise Asset Distribution by Category
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">Breakdown of assets across departments and categories</p>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider sticky left-0 bg-gray-50 z-10">
                                    Sr. No.
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider sticky left-16 bg-gray-50 z-10">
                                    Department
                                </th>
                                {categories.map(cat => (
                                    <th key={cat} className="px-4 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">
                                        {cat}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                            {Object.entries(deptStats).sort((a, b) => a[0].localeCompare(b[0])).map(([dept, stats], index) => (
                                <tr key={dept} className="hover:bg-indigo-50/30 transition-colors">
                                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 sticky left-0 bg-white">
                                        {index + 1}
                                    </td>
                                    <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 sticky left-16 bg-white">
                                        {dept}
                                    </td>
                                    {categories.map(cat => (
                                        <td key={cat} className="px-4 py-3 whitespace-nowrap text-center text-sm text-gray-700">
                                            {stats[cat] > 0 ? (
                                                <span className="font-semibold">{stats[cat]}</span>
                                            ) : (
                                                <span className="text-gray-300">-</span>
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                            {/* Total Row */}
                            <tr className="bg-yellow-100 font-bold border-t-2 border-yellow-300">
                                <td className="px-4 py-3 whitespace-nowrap text-sm sticky left-0 bg-yellow-100"></td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm font-bold text-gray-900 sticky left-16 bg-yellow-100">
                                    Total
                                </td>
                                {categories.map(cat => (
                                    <td key={cat} className="px-4 py-3 whitespace-nowrap text-center text-sm font-bold text-gray-900">
                                        {deptTotals[cat] || 0}
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Year-wise Table */}
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-cyan-50">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <Calendar size={20} className="text-blue-600" />
                        Year-wise Purchase Distribution by Category
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">Asset purchases across years and categories</p>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider sticky left-0 bg-gray-50 z-10">
                                    Sr. No.
                                </th>
                                <th className="px-4 py-3 text-left text-xs font-bold text-gray-600 uppercase tracking-wider sticky left-16 bg-gray-50 z-10">
                                    Year
                                </th>
                                {categories.map(cat => (
                                    <th key={cat} className="px-4 py-3 text-center text-xs font-bold text-gray-600 uppercase tracking-wider">
                                        {cat}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-100">
                            {Object.entries(yearStats)
                                .sort((a, b) => {
                                    if (a[0] === 'NA') return 1;
                                    if (b[0] === 'NA') return -1;
                                    return parseInt(a[0]) - parseInt(b[0]);
                                })
                                .map(([year, stats], index) => (
                                    <tr key={year} className="hover:bg-blue-50/30 transition-colors">
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600 sticky left-0 bg-white">
                                            {index + 1}
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 sticky left-16 bg-white">
                                            {year}
                                        </td>
                                        {categories.map(cat => (
                                            <td key={cat} className="px-4 py-3 whitespace-nowrap text-center text-sm text-gray-700">
                                                {stats[cat] > 0 ? (
                                                    <span className="font-semibold">{stats[cat]}</span>
                                                ) : (
                                                    <span className="text-gray-300">-</span>
                                                )}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            {/* Total Row */}
                            <tr className="bg-yellow-100 font-bold border-t-2 border-yellow-300">
                                <td className="px-4 py-3 whitespace-nowrap text-sm sticky left-0 bg-yellow-100"></td>
                                <td className="px-4 py-3 whitespace-nowrap text-sm font-bold text-gray-900 sticky left-16 bg-yellow-100">
                                    Total
                                </td>
                                {categories.map(cat => (
                                    <td key={cat} className="px-4 py-3 whitespace-nowrap text-center text-sm font-bold text-gray-900">
                                        {yearTotals[cat] || 0}
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default DepartmentAssetTables;