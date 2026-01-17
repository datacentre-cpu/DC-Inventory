import logo from '../assets/logo.png';

const InstitutionalHeader = () => {
    return (
        <div className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-6 py-4">
                <div className="flex items-center justify-center gap-6">
                    <img src={logo} alt="SVIT Logo" className="h-24 w-auto object-contain" />
                    <div className="text-left">
                        {/* Main Institution Name */}
                        <h1 className="text-2xl font-bold text-blue-900 mb-1 tracking-tight">
                            Sardar Vallabhbhai Patel Institute Of Technology-Vasad
                        </h1>

                        {/* System Name */}
                        <h2 className="text-lg font-semibold text-slate-600 mb-2">
                            SVIT Inventory System
                        </h2>

                        {/* Credits */}
                        <p className="text-sm italic text-slate-400">
                            Managed & Designed By: Gaurang Patel / Brijesh Pandya, DATACENTRE
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InstitutionalHeader;