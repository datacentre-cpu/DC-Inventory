import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Assets from './pages/Assets';
import Locations from './pages/Locations';
import Import from './pages/Import';
import Users from './pages/Users';
import Reports from './pages/Reports'; // Added Reports import
import AdvancedReports from './pages/AdvancedReports'; // Advanced Reports

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  return user ? children : <Navigate to="/login" />;
};

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="assets" element={<Assets />} />
        <Route path="locations" element={<Locations />} />
        <Route path="users" element={<Users />} />
        <Route path="import" element={<Import />} />
        <Route path="reports" element={<Reports />} /> {/* Added Reports route */}
        <Route path="advanced-reports" element={<AdvancedReports />} /> {/* Advanced Reports */}
      </Route>
    </Routes>
  );
}

export default App;