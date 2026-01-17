import { useState } from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Box, MapPin, Upload, LogOut, Users, FileText, Menu, X } from 'lucide-react';
import InstitutionalHeader from './InstitutionalHeader';
import logo from '../assets/logo.png';

const Layout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { path: '/', label: 'Dashboard', icon: LayoutDashboard },
        { path: '/assets', label: 'Assets', icon: Box },
        { path: '/locations', label: 'Locations', icon: MapPin, roles: ['Admin'] },
        { path: '/advanced-reports', label: 'Advanced Reports', icon: FileText },
        { path: '/users', label: 'Users', icon: Users, roles: ['Admin'] },
    ];

    const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);

    const SidebarContent = () => (
        <>
            <div className="p-6 border-b">
                <div className="flex justify-between items-center bg-white mb-4">
                    <img src={logo} alt="SVIT Logo" className="h-12 w-auto object-contain" />
                    <button onClick={toggleMobileMenu} className="lg:hidden text-gray-500 hover:text-gray-700">
                        <X size={24} />
                    </button>
                </div>
                <h1 className="text-xl font-bold text-blue-600 mb-1">SVIT Inventory</h1>
                <p className="text-sm text-gray-500">{user?.role}</p>

                {/* Access Level Badge */}
                {user && user.role !== 'Admin' && user.authorized_departments && user.authorized_departments.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Access Level</p>
                        <div className="flex flex-wrap gap-1">
                            {user.authorized_departments.map(dept => (
                                <span key={dept} className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full font-medium">
                                    {dept}
                                </span>
                            ))}
                        </div>
                    </div>
                )}
                {user && user.role === 'Admin' && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Access Level</p>
                        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 text-xs rounded-full font-bold">
                            All Departments
                        </span>
                    </div>
                )}
            </div>

            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                {navItems.map(item => {
                    if (item.roles && !item.roles.includes(user?.role)) return null;
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path;

                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={`flex items-center gap-3 p-3 rounded-xl transition-all ${isActive
                                ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                                : 'text-gray-600 hover:bg-gray-50'
                                }`}
                        >
                            <Icon size={20} />
                            <span className="font-semibold">{item.label}</span>
                        </Link>
                    );
                })}
            </nav>

            <div className="p-4 border-t">
                <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 p-3 w-full text-red-600 hover:bg-red-50 rounded-xl transition-colors font-semibold"
                >
                    <LogOut size={20} />
                    <span>Logout</span>
                </button>
            </div>
        </>
    );

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex w-72 bg-white shadow-xl flex-col z-20">
                <SidebarContent />
            </aside>

            {/* Mobile Sidebar Overlay */}
            {isMobileMenuOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm"
                    onClick={toggleMobileMenu}
                />
            )}

            {/* Mobile Sidebar */}
            <aside className={`fixed inset-y-0 left-0 w-72 bg-white z-50 transform transition-transform duration-300 lg:hidden ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
                }`}>
                <SidebarContent />
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Mobile Header Toggle */}
                <header className="lg:hidden bg-white border-b px-4 py-3 flex items-center justify-between sticky top-0 z-30">
                    <button onClick={toggleMobileMenu} className="p-2 -ml-2 text-gray-500 hover:text-blue-600 transition-colors">
                        <Menu size={24} />
                    </button>
                    <div className="flex items-center gap-2">
                        <img src={logo} alt="SVIT Logo" className="h-8 w-auto object-contain" />
                        <h1 className="text-lg font-bold text-blue-600 truncate">SVIT Inventory</h1>
                    </div>
                    <div className="w-10"></div> {/* Spacer for symmetry */}
                </header>

                <InstitutionalHeader className="hidden lg:block" />

                <main className="flex-1 overflow-auto p-4 md:p-8">
                    <div className="max-w-[1600px] mx-auto">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Layout;