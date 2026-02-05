import React, { useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import { useAuth } from '../contexts/AuthContext';
import { courseService } from '../services/courseService';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

const Dashboard = () => {
    const { currentUser } = useAuth();
    const [userData, setUserData] = useState(null);
    const [stats, setStats] = useState({ total: 0, inProgress: 0, completed: 0 });
    const [myTasks, setMyTasks] = useState([]);
    const [analyticsData, setAnalyticsData] = useState({ statusData: [], workloadData: [] });

    useEffect(() => {
        const loadDashboardData = async () => {
            if (currentUser?.email) {
                // 1. Setup User Role (Mock)
                const mockRoles = {
                    'kobus@speccon.co.za': { role: 'admin', displayRole: 'Manager', displayName: 'Kobus (Admin)' },
                    'jesaia@speccon.co.za': { role: 'manager', displayRole: 'Manager', displayName: 'Jesaia (Manager)' },
                    'hein@speccon.co.za': { role: 'manager', displayRole: 'Manager', displayName: 'Hein (Manager)' },
                    'user@speccon.co.za': { role: 'developer', displayRole: 'Developer', displayName: 'Standard User (Dev)' }
                };
                const mockUser = mockRoles[currentUser.email.toLowerCase()] || { role: 'viewer', displayRole: 'Viewer', displayName: 'Guest' };
                setUserData(mockUser);

                // 2. Fetch all courses
                try {
                    const courses = await courseService.getAllCourses();

                    // 3. Calc Stats
                    const newStats = {
                        total: courses.length,
                        inProgress: courses.filter(c => c.status !== 'published' && c.status !== 'draft').length,
                        completed: courses.filter(c => c.status === 'published').length
                    };
                    setStats(newStats);

                    // --- Analytics Calculations ---
                    // A) Status Distribution
                    const statusCounts = {};
                    courses.forEach(c => {
                        const s = c.status || 'draft';
                        statusCounts[s] = (statusCounts[s] || 0) + 1;
                    });
                    const statusData = Object.keys(statusCounts).map(key => ({
                        name: key.charAt(0).toUpperCase() + key.slice(1),
                        value: statusCounts[key]
                    }));

                    // B) Manager Workload
                    const managerCounts = {};
                    courses.forEach(c => {
                        const m = c.manager || 'Unassigned';
                        managerCounts[m] = (managerCounts[m] || 0) + 1;
                    });
                    // Top 5 busiest managers
                    const workloadData = Object.keys(managerCounts)
                        .map(key => ({ name: key, count: managerCounts[key] }))
                        .sort((a, b) => b.count - a.count)
                        .slice(0, 5);

                    setAnalyticsData({ statusData, workloadData });
                    // ------------------------------

                    // 4. Find My Tasks
                    // Iterate all courses, find tasks where task.role === mockUser.displayRole AND !task.completed
                    const tasks = [];
                    courses.forEach(course => {
                        if (course.tasks) {
                            course.tasks.forEach(task => {
                                if (task.role === mockUser.displayRole && !task.completed) {
                                    tasks.push({
                                        ...task,
                                        courseId: course.id,
                                        courseTitle: course.title
                                    });
                                }
                            });
                        }
                    });
                    setMyTasks(tasks);

                } catch (err) {
                    console.error("Dashboard load failed", err);
                }
            }
        };
        loadDashboardData();
    }, [currentUser]);

    return (
        <MainLayout>
            <div style={{ marginBottom: '30px' }}>
                <h2 style={{ margin: '0 0 10px 0', color: '#333' }}>Welcome, {userData?.displayName?.split(' ')[0] || 'User'}!</h2>
                <p style={{ margin: 0, color: '#666' }}>Here is what's happening today.</p>
            </div>

            {/* Analytics Section */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                <div style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                    <h3 style={{ margin: '0 0 15px 0', fontSize: '1rem', color: '#555' }}>Course Status</h3>
                    <div style={{ height: '250px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={analyticsData.statusData}
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="value"
                                    label
                                >
                                    {analyticsData.statusData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                    <h3 style={{ margin: '0 0 15px 0', fontSize: '1rem', color: '#555' }}>Manager Workload (Top 5)</h3>
                    <div style={{ height: '250px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={analyticsData.workloadData}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Bar dataKey="count" fill="#82ca9d" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                <div style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)', borderLeft: '4px solid #1976d2' }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: '#666' }}>Total Courses</p>
                    <p style={{ margin: '5px 0 0 0', fontSize: '1.8rem', fontWeight: 'bold', color: '#333' }}>{stats.total}</p>
                </div>
                <div style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)', borderLeft: '4px solid #ff9800' }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: '#666' }}>In Progress</p>
                    <p style={{ margin: '5px 0 0 0', fontSize: '1.8rem', fontWeight: 'bold', color: '#333' }}>{stats.inProgress}</p>
                </div>
                <div style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)', borderLeft: '4px solid #4caf50' }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: '#666' }}>Published</p>
                    <p style={{ margin: '5px 0 0 0', fontSize: '1.8rem', fontWeight: 'bold', color: '#333' }}>{stats.completed}</p>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                {/* My To-Do List */}
                <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '20px', color: '#333', borderBottom: '1px solid #eee', paddingBottom: '10px' }}>
                        My To-Do List ({userData?.displayRole})
                    </h3>

                    {myTasks.length === 0 ? (
                        <p style={{ color: '#999', fontStyle: 'italic' }}>No pending tasks found for your role.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {myTasks.map((task, idx) => (
                                <div key={idx} style={{ padding: '10px', backgroundColor: '#f9f9f9', borderRadius: '6px', borderLeft: '3px solid #f44336' }}>
                                    <p style={{ margin: '0 0 5px 0', fontWeight: '500', color: '#333' }}>{task.title}</p>
                                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#666' }}>
                                        in <a href={`/courses/${task.courseId}`} style={{ color: '#1976d2', textDecoration: 'none', fontWeight: 'bold' }}>{task.courseTitle}</a>
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Recent Activity (Placeholder) */}
                <div style={{ backgroundColor: '#fff', padding: '25px', borderRadius: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '20px', color: '#333', borderBottom: '1px solid #eee', paddingBottom: '10px' }}>
                        Recent Activity
                    </h3>
                    <p style={{ color: '#999' }}>Activity feed coming soon...</p>
                </div>
            </div>
        </MainLayout>
    );
};

export default Dashboard;
