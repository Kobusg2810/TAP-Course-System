import React from 'react';
import { Link } from 'react-router-dom';
import { COURSE_STATUS, CONVERSION_STATUS } from '../utils/constants';

const CourseCard = ({ course }) => {
    // const navigate = useNavigate(); // Not needed with Link

    const getStatusColor = (status) => {
        switch (status) {
            case COURSE_STATUS.PUBLISHED: return '#4caf50'; // Green
            case COURSE_STATUS.APPROVED: return '#8bc34a'; // Light Green
            case COURSE_STATUS.QA_IN_PROGRESS: return '#ff9800'; // Orange
            case COURSE_STATUS.READY_FOR_QA: return '#ffc107'; // Amber
            case COURSE_STATUS.IN_PROGRESS: return '#2196f3'; // Blue
            default: return '#9e9e9e'; // Grey
        }
    };

    return (
        <Link
            to={`/courses/${course.id}`}
            style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
        >
            <div
                style={{
                    backgroundColor: 'white',
                    borderRadius: '8px',
                    padding: '20px',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
                    cursor: 'pointer',
                    borderLeft: `5px solid ${getStatusColor(course.status)}`,
                    transition: 'transform 0.2s',
                    position: 'relative',
                    zIndex: 1
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h3 style={{ margin: '0 0 5px 0', fontSize: '1.1rem', color: '#333' }}>{course.title}</h3>
                        <p style={{ margin: 0, fontSize: '0.85rem', color: '#777' }}>{course.code}</p>
                        <div style={{ padding: '5px', marginTop: '5px' }}>
                            {/* Stats Indicators */}
                            <div style={{ display: 'flex', gap: '8px', fontSize: '0.75rem', color: '#666' }}>
                                <span title="Units" style={{ color: (course.stats?.unitsCount || 0) === 0 ? 'red' : 'inherit' }}>
                                    📦 {course.stats?.unitsCount || 0}
                                </span>
                                <span title="Tasks" style={{ color: (course.stats?.tasksCount || 0) === 0 ? '#ff9800' : 'inherit' }}>
                                    ✅ {course.stats?.tasksCount || 0}
                                </span>
                                <span title="Questions" style={{ color: (course.stats?.questionsCount || 0) === 0 ? '#ff9800' : 'inherit' }}>
                                    ❓ {course.stats?.questionsCount || 0}
                                </span>
                            </div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '5px' }}>
                        <span style={{
                            fontSize: '0.75rem',
                            padding: '4px 8px',
                            borderRadius: '12px',
                            backgroundColor: '#eee',
                            color: '#555'
                        }}>
                            {course.category || 'No Category'}
                        </span>
                        {/* Next Action Chip */}
                        {(() => {
                            const units = course.stats?.unitsCount || 0;
                            const tasks = course.stats?.tasksCount || 0;
                            let action = { label: 'View', color: '#eee', text: '#555' };

                            if (course.status === 'draft') {
                                if (units === 0) action = { label: 'Add Content', color: '#ffebee', text: '#c62828' };
                                else if (tasks === 0) action = { label: 'Plan Tasks', color: '#fff3e0', text: '#ef6c00' };
                                else action = { label: 'Start Dev', color: '#e3f2fd', text: '#1976d2' };
                            } else if (course.status === 'in-progress') {
                                if ((course.completenessScore || 0) < 100) action = { label: 'Work Items', color: '#e3f2fd', text: '#1976d2' };
                                else action = { label: 'Ready for QA', color: '#e8f5e9', text: '#2e7d32' };
                            }

                            return (
                                <span style={{
                                    fontSize: '0.7rem',
                                    fontWeight: 'bold',
                                    padding: '2px 8px',
                                    borderRadius: '4px',
                                    backgroundColor: action.color,
                                    color: action.text
                                }}>
                                    {action.label} &rarr;
                                </span>
                            );
                        })()}
                    </div>
                </div>

                <div style={{ marginTop: '15px', display: 'flex', gap: '15px' }}>
                    <div style={{ flex: 1 }}>
                        <p style={{ margin: '0 0 5px 0', fontSize: '0.75rem', color: '#999' }}>Status</p>
                        <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: '500' }}>{course.status}</p>
                    </div>
                    <div style={{ flex: 1 }}>
                        <p style={{ margin: '0 0 5px 0', fontSize: '0.75rem', color: '#999' }}>Conversion</p>
                        <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: '500', color: course.conversion?.onMoodle ? '#4caf50' : '#f44336' }}>
                            {course.conversion?.onMoodle ? 'On Moodle' : 'Not Uploaded'}
                        </p>
                    </div>
                </div>

                <div style={{ marginTop: '15px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                        <span style={{ fontSize: '0.75rem', color: '#666' }}>Completeness</span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#1976d2' }}>{course.completenessScore || 0}%</span>
                    </div>
                    <div style={{ width: '100%', height: '6px', backgroundColor: '#e0e0e0', borderRadius: '3px' }}>
                        <div style={{
                            width: `${course.completenessScore || 0}%`,
                            height: '100%',
                            backgroundColor: '#1976d2',
                            borderRadius: '3px'
                        }} />
                    </div>
                </div>
            </div>
        </Link>
    );
};

export default CourseCard;
