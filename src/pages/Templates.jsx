import React, { useState, useEffect } from 'react';
import MainLayout from '../components/MainLayout';
import { courseService } from '../services/courseService';

const Templates = () => {
    const [templates, setTemplates] = useState([]);
    const [editingTemplate, setEditingTemplate] = useState(null);

    useEffect(() => {
        loadTemplates();
    }, []);

    const loadTemplates = async () => {
        try {
            const data = await courseService.getTemplates();
            console.log("Loaded templates:", data);
            setTemplates(Array.isArray(data) ? data : []);
        } catch (error) {
            console.error("Failed to load templates", error);
            setTemplates([]);
        }
    };

    const handleCreate = () => {
        setEditingTemplate({
            id: '',
            name: 'New Template',
            items: [{ title: 'New Task', role: 'Manager' }]
        });
    };

    const handleEdit = (tmpl) => {
        setEditingTemplate({ ...tmpl });
    };

    const handleDelete = (id) => {
        if (window.confirm('Are you sure you want to delete this template?')) {
            courseService.deleteTemplate(id);
            loadTemplates();
        }
    };

    const handleSave = () => {
        courseService.saveTemplate(editingTemplate);
        setEditingTemplate(null);
        loadTemplates();
    };

    const handleAddItem = () => {
        setEditingTemplate({
            ...editingTemplate,
            items: [...editingTemplate.items, { title: '', role: 'Manager' }]
        });
    };

    const handleRemoveItem = (index) => {
        const newItems = [...editingTemplate.items];
        newItems.splice(index, 1);
        setEditingTemplate({ ...editingTemplate, items: newItems });
    };

    const handleItemChange = (index, field, value) => {
        const newItems = [...editingTemplate.items];
        newItems[index] = { ...newItems[index], [field]: value };
        setEditingTemplate({ ...editingTemplate, items: newItems });
    };

    return (
        <MainLayout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                    <h2 style={{ margin: 0, color: '#333' }}>Task Templates</h2>
                    <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '0.9rem' }}>Manage checklists for new courses</p>
                </div>
                {!editingTemplate && (
                    <button
                        onClick={handleCreate}
                        style={{
                            padding: '10px 20px',
                            backgroundColor: '#1976d2',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        + Create Template
                    </button>
                )}
            </div>

            {editingTemplate ? (
                <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                    <h3 style={{ marginTop: 0 }}>{editingTemplate.id ? 'Edit Template' : 'New Template'}</h3>

                    <div style={{ marginBottom: '20px' }}>
                        <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Template Name</label>
                        <input
                            type="text"
                            value={editingTemplate.name}
                            onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                            style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ddd' }}
                        />
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                            <label style={{ fontWeight: 'bold' }}>Tasks Checklist</label>
                            <button
                                onClick={handleAddItem}
                                style={{
                                    padding: '5px 10px',
                                    backgroundColor: '#e3f2fd',
                                    color: '#1976d2',
                                    border: 'none',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    fontSize: '0.8rem'
                                }}
                            >
                                + Add Task
                            </button>
                        </div>

                        {(editingTemplate.items || []).map((item, index) => (
                            <div key={index} style={{ display: 'flex', gap: '10px', marginBottom: '10px' }}>
                                <input
                                    type="text"
                                    placeholder="Task Title"
                                    value={item.title}
                                    onChange={(e) => handleItemChange(index, 'title', e.target.value)}
                                    style={{ flex: 2, padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                                />
                                <select
                                    value={item.role}
                                    onChange={(e) => handleItemChange(index, 'role', e.target.value)}
                                    style={{ flex: 1, padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                                >
                                    <option value="Manager">Manager</option>
                                    <option value="Developer">Developer</option>
                                    <option value="Reviewer">Reviewer</option>
                                    <option value="QA">QA</option>
                                </select>
                                <button
                                    onClick={() => handleRemoveItem(index)}
                                    style={{
                                        padding: '8px',
                                        backgroundColor: '#ffebee',
                                        color: '#c62828',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    🗑️
                                </button>
                            </div>
                        ))}
                    </div>

                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                        <button
                            onClick={() => setEditingTemplate(null)}
                            style={{ padding: '10px 20px', border: '1px solid #ddd', background: 'white', borderRadius: '4px', cursor: 'pointer' }}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleSave}
                            style={{ padding: '10px 20px', backgroundColor: '#2e7d32', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        >
                            Save Template
                        </button>
                    </div>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                    {templates.map(tmpl => (
                        <div key={tmpl.id} style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px', border: '1px solid #eee' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    <h3 style={{ margin: '0 0 10px 0', fontSize: '1.1rem' }}>{tmpl.name}</h3>
                                    <span style={{ fontSize: '0.85rem', color: '#666', backgroundColor: '#f5f5f5', padding: '4px 8px', borderRadius: '12px' }}>
                                        {tmpl.items?.length || 0} tasks
                                    </span>
                                </div>
                                <div style={{ display: 'flex', gap: '5px' }}>
                                    <button
                                        onClick={() => handleEdit(tmpl)}
                                        style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.2rem' }}
                                        title="Edit"
                                    >
                                        ✏️
                                    </button>
                                    <button
                                        onClick={() => handleDelete(tmpl.id)}
                                        style={{ border: 'none', background: 'none', cursor: 'pointer', fontSize: '1.2rem' }}
                                        title="Delete"
                                    >
                                        🗑️
                                    </button>
                                </div>
                            </div>
                            <div style={{ marginTop: '15px', borderTop: '1px solid #eee', paddingTop: '10px' }}>
                                <p style={{ margin: 0, fontSize: '0.85rem', color: '#888' }}>
                                    Example: {tmpl.items?.[0]?.title}...
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </MainLayout>
    );
};

export default Templates;
