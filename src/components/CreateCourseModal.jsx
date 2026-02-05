import React, { useState, useEffect } from 'react';
import { courseService } from '../services/courseService';
import { useAuth } from '../contexts/AuthContext';

const CreateCourseModal = ({ onClose, onCourseCreated }) => {
    const { currentUser } = useAuth();
    const [formData, setFormData] = useState({
        title: '',
        code: '',
        description: '',
        category: 'General',
        templateId: ''
    });
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const tmpls = courseService.getTemplates();
        setTemplates(tmpls);
        if (tmpls.length > 0) {
            setFormData(prev => ({ ...prev, templateId: tmpls[0].id }));
        }
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            // Find selected template
            const selectedTemplate = templates.find(t => t.id === formData.templateId);
            let tasks = [];

            if (selectedTemplate && selectedTemplate.items) {
                tasks = selectedTemplate.items.map((item, index) => ({
                    id: `t_${Date.now()}_${index}`,
                    title: item.title,
                    role: item.role,
                    completed: false
                }));
            }

            // Create course with tasks
            await courseService.createCourse({ ...formData, tasks }, currentUser.uid);
            onCourseCreated();
            onClose();
        } catch (error) {
            alert('Error creating course: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
            <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '10px', width: '500px', maxWidth: '95%' }}>
                <h2 style={{ marginTop: 0 }}>Create New Course</h2>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.9rem', color: '#666' }}>Course Code</label>
                        <input
                            required
                            type="text"
                            placeholder="e.g. CS101"
                            value={formData.code}
                            onChange={e => setFormData({ ...formData, code: e.target.value })}
                            style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.9rem', color: '#666' }}>Course Title</label>
                        <input
                            required
                            type="text"
                            placeholder="e.g. Intro to Cyber Security"
                            value={formData.title}
                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                            style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.9rem', color: '#666' }}>Category</label>
                        <select
                            value={formData.category}
                            onChange={e => setFormData({ ...formData, category: e.target.value })}
                            style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc' }}
                        >
                            <option value="General">General</option>
                            <option value="IT">IT / Tech</option>
                            <option value="Business">Business</option>
                            <option value="Soft Skills">Soft Skills</option>
                        </select>
                    </div>



                    <div>
                        <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.9rem', color: '#666' }}>Task Checklist Template</label>
                        <select
                            value={formData.templateId}
                            onChange={e => setFormData({ ...formData, templateId: e.target.value })}
                            style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc' }}
                        >
                            {templates.map(t => (
                                <option key={t.id} value={t.id}>{t.name} ({t.items?.length || 0} tasks)</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label style={{ display: 'block', marginBottom: '5px', fontSize: '0.9rem', color: '#666' }}>Description</label>
                        <textarea
                            rows="3"
                            placeholder="Short description..."
                            value={formData.description}
                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                            style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc', resize: 'vertical' }}
                        />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            style={{ padding: '10px 20px', border: 'none', background: 'none', cursor: 'pointer', color: '#666' }}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            style={{ padding: '10px 20px', backgroundColor: '#1976d2', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', opacity: loading ? 0.7 : 1 }}
                        >
                            {loading ? 'Creating...' : 'Create Course'}
                        </button>
                    </div>
                </form>
            </div >
        </div >
    );
};

export default CreateCourseModal;
