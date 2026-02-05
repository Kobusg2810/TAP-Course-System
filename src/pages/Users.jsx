import React, { useState, useEffect } from 'react';
import MainLayout from '../components/MainLayout';
import { courseService } from '../services/courseService';

const Users = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = async () => {
        try {
            const data = await courseService.getUsers();
            setUsers(data);
        } catch (error) {
            console.error("Failed to load users", error);
        } finally {
            setLoading(false);
        }
    };

    const handleRoleChange = async (userId, newRole) => {
        try {
            // Optimistic update
            setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
            await courseService.updateUserRole(userId, newRole);
        } catch (error) {
            console.error("Failed to update role", error);
            loadUsers(); // Revert on error
        }
    };

    if (loading) return <MainLayout><p>Loading users...</p></MainLayout>;

    return (
        <MainLayout>
            <div style={{ marginBottom: '20px' }}>
                <h2 style={{ margin: 0, color: '#333' }}>User Management</h2>
                <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '0.9rem' }}>Control access and roles for team members.</p>
            </div>

            <div style={{ backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead style={{ backgroundColor: '#f5f5f5' }}>
                        <tr>
                            <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>User</th>
                            <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Email</th>
                            <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Role</th>
                            <th style={{ padding: '15px', textAlign: 'left', borderBottom: '2px solid #ddd' }}>Last Active</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.length === 0 ? (
                            <tr>
                                <td colSpan="4" style={{ padding: '20px', textAlign: 'center', color: '#999' }}>No users found in database.</td>
                            </tr>
                        ) : (
                            users.map(user => (
                                <tr key={user.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '15px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <div style={{ width: '30px', height: '30px', borderRadius: '50%', backgroundColor: '#1976d2', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                                                {user.displayName ? user.displayName.charAt(0).toUpperCase() : '?'}
                                            </div>
                                            {user.displayName || 'Unknown'}
                                        </div>
                                    </td>
                                    <td style={{ padding: '15px', color: '#555' }}>{user.email}</td>
                                    <td style={{ padding: '15px' }}>
                                        <select
                                            value={user.role || 'Viewer'}
                                            onChange={(e) => handleRoleChange(user.id, e.target.value)}
                                            style={{
                                                padding: '6px 10px',
                                                borderRadius: '4px',
                                                border: '1px solid #ccc',
                                                backgroundColor: user.role === 'Admin' ? '#e8f5e9' : 'white'
                                            }}
                                        >
                                            <option value="Viewer">Viewer</option>
                                            <option value="Manager">Manager</option>
                                            <option value="Developer">Developer</option>
                                            <option value="Admin">Admin</option>
                                        </select>
                                    </td>
                                    <td style={{ padding: '15px', color: '#888', fontSize: '0.9rem' }}>
                                        {user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </MainLayout>
    );
};

export default Users;
