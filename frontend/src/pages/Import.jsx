import { useState } from 'react';
import api from '../utils/api';
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, Download } from 'lucide-react';

const Import = () => {
    const [category, setCategory] = useState('Computer');
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState(null);

    const categories = [
        { id: 'departments', label: 'Departments (Locations)' },
        { id: 'Computer', label: 'Computers' },
        { id: 'NetworkSwitch', label: 'Network Switches' },
        { id: 'PrinterScanner', label: 'Printers & Scanners' },
        { id: 'SmartBoard', label: 'Smart Boards' }
    ];

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
        setResult(null);
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file) return;

        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await api.post(`/import/${category}`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setResult({ success: true, message: res.data.message, errors: res.data.errors });
        } catch (err) {
            setResult({
                success: false,
                message: err.response?.data?.error || 'Upload failed',
                errors: err.response?.data?.errors || []
            });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                <Upload className="text-blue-600" />
                Import Assets
            </h2>

            <div className="bg-white p-6 rounded-lg shadow-md">
                <div className="mb-6">
                    <label className="block text-sm font-medium mb-2">Select Category</label>
                    <div className="flex gap-2 flex-wrap">
                        {categories.map(cat => (
                            <button
                                key={cat.id}
                                onClick={() => setCategory(cat.id)}
                                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${category === cat.id
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                    }`}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center bg-gray-50">
                    <FileSpreadsheet className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-gray-600 mb-4">
                        Upload Excel file for <strong>{category}</strong>
                    </p>

                    <input
                        type="file"
                        accept=".xlsx, .xls"
                        onChange={handleFileChange}
                        className="hidden"
                        id="file-upload"
                    />
                    <label
                        htmlFor="file-upload"
                        className="cursor-pointer bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-50 inline-flex items-center gap-2"
                    >
                        <Upload size={16} />
                        Choose File
                    </label>
                    {file && <p className="mt-2 text-sm text-blue-600 font-medium">{file.name}</p>}
                </div>

                <div className="mt-6 flex justify-end">
                    <button
                        onClick={handleUpload}
                        disabled={!file || uploading}
                        className={`px-6 py-2 rounded-md text-white font-medium ${!file || uploading
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-700'
                            }`}
                    >
                        {uploading ? 'Importing...' : 'Start Import'}
                    </button>
                </div>

                {result && (
                    <div className={`mt-6 p-4 rounded-md ${result.success ? 'bg-green-50' : 'bg-red-50'}`}>
                        <div className="flex items-start gap-3">
                            {result.success ? <CheckCircle className="text-green-600 mt-1" /> : <AlertCircle className="text-red-600 mt-1" />}
                            <div>
                                <h4 className={`font-bold ${result.success ? 'text-green-800' : 'text-red-800'}`}>
                                    {result.message}
                                </h4>
                                {result.errors && result.errors.length > 0 && (
                                    <ul className="mt-2 text-sm list-disc list-inside text-gray-700 max-h-40 overflow-y-auto">
                                        {result.errors.map((err, i) => (
                                            <li key={i}>{err}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Import;