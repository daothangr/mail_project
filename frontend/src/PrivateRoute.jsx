import { Navigate, Outlet } from 'react-router-dom';

const PrivateRoute = ({ isAuthenticated }) => {
    const token = localStorage.getItem('auth-token');
    return token ? <Outlet /> : <Navigate to="/login" />;
};

export default PrivateRoute;
