import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';

const MainLayout = ({ children }) => {
    const { logout, currentUser } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/');
        } catch (error) {
            console.error("Failed to log out", error);
        }
    };

    const navItems = [
        { label: 'Dashboard', path: '/dashboard', icon: '📊' },
        { label: 'Courses', path: '/courses', icon: '📚' },
        { label: 'Templates', path: '/templates', icon: '📋' },
        { label: 'Users', path: '/users', icon: '👥' },
    ];

    return (
        <div style={{ display: 'flex', height: '100vh', backgroundColor: '#f4f6f9' }}>
            {/* Sidebar */}
            <aside style={{
                width: isSidebarOpen ? '250px' : '60px',
                backgroundColor: '#fff',
                boxShadow: '2px 0 5px rgba(0,0,0,0.05)',
                transition: 'width 0.3s ease',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
            }}>
                <div style={{ padding: '20px', display: 'flex', alignItems: 'center', justifyContent: isSidebarOpen ? 'space-between' : 'center' }}>
                    {isSidebarOpen && <h2 style={{ margin: 0, fontSize: '1.2rem', color: '#1976d2', fontWeight: 'bold' }}>TAP Project</h2>}
                    <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }}>
                        ☰
                    </button>
                </div>

                <nav style={{ flex: 1, marginTop: '20px' }}>
                    {navItems.map((item) => (
                        <div
                            key={item.path}
                            onClick={() => navigate(item.path)}
                            style={{
                                padding: '15px 20px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                backgroundColor: location.pathname === item.path ? '#e3f2fd' : 'transparent',
                                color: location.pathname === item.path ? '#1976d2' : '#555',
                                borderRight: location.pathname === item.path ? '3px solid #1976d2' : 'none'
                            }}
                        >
                            <span style={{ marginRight: isSidebarOpen ? '15px' : '0' }}>{item.icon}</span>
                            {isSidebarOpen && <span>{item.label}</span>}
                        </div>
                    ))}
                </nav>

                <div style={{ padding: '20px', borderTop: '1px solid #eee' }}>
                    <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: '#1976d2', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: isSidebarOpen ? '10px' : '0' }}>
                            {currentUser?.email?.charAt(0).toUpperCase()}
                        </div>
                        {isSidebarOpen && (
                            <div style={{ overflow: 'hidden' }}>
                                <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 'bold', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{currentUser?.email}</p>
                            </div>
                        )}
                    </div>
                    {isSidebarOpen && (
                        <button
                            onClick={handleLogout}
                            style={{ width: '100%', padding: '8px', backgroundColor: '#ffebee', color: '#c62828', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        >
                            Logout
                        </button>
                    )}
                </div>
            </aside>

            {/* Main Content */}
            <main style={{ flex: 1, overflowY: 'auto', padding: '0' }}>
                <header style={{ backgroundColor: '#fff', padding: '15px 30px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: '500' }}>{navItems.find(i => i.path === location.pathname)?.label || 'Dashboard'}</h1>
                </header>
                <div style={{ padding: '30px' }}>
                    {children}
                </div>
            </main>
        </div>
    );
};

export default MainLayout;
