import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import MainLayout from '../components/MainLayout';
import { courseService } from '../services/courseService';
import { auditCourse } from '../utils/aiAuditor';

const CourseDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');
    const [commentText, setCommentText] = useState('');
    const [isDecision, setIsDecision] = useState(false);

    useEffect(() => {
        const fetchCourseAndSubCollections = async () => {
            try {
                // 1. Fetch Main Course Doc
                const mainDoc = await courseService.getCourseById(id);

                // 2. Fetch Sub-collections in parallel
                const [units, tasks, logs, questions] = await Promise.all([
                    courseService.getUnits(id),
                    courseService.getTasks(id),
                    courseService.getAuditLogs(id),
                    courseService.getQuestions(id)
                ]);

                // 3. Merge into unified state object (for easier UI consumption)
                setCourse({
                    ...mainDoc,
                    units: units.sort((a, b) => a.createdAt?.localeCompare(b.createdAt)), // Optional sorting
                    tasks: tasks,
                    auditLog: logs,
                    questionBank: questions
                });

            } catch (error) {
                console.error("Failed to load course data", error);
            } finally {
                setLoading(false);
            }
        };
        fetchCourseAndSubCollections();
    }, [id]);

    if (loading) return <MainLayout><p>Loading course details...</p></MainLayout>;
    if (!course) return <MainLayout><p>Course not found.</p></MainLayout>;

    // --- HANDLERS (Refs to Service) ---

    // Status Change
    const handleStatusChange = async (newStatus) => {
        // Optimistic Update
        const optimisticLog = {
            id: 'temp_' + Date.now(),
            action: 'STATUS_CHANGE',
            user: 'Current User',
            date: new Date().toISOString(),
            details: `Changed status to '${newStatus}'`
        };

        setCourse(prev => ({
            ...prev,
            status: newStatus,
            auditLog: [optimisticLog, ...prev.auditLog]
        }));

        await courseService.updateCourse(course.id, { status: newStatus });
        await courseService.logActivity(course.id, 'STATUS_CHANGE', `Changed status to '${newStatus}'`);
    };

    const tabs = [
        { id: 'overview', label: 'Overview' },
        { id: 'units', label: 'Units & Media' },
        { id: 'tasks', label: 'Task Checklist' },
        { id: 'questions', label: 'Questions' },
        { id: 'comments', label: 'Comments & Decisions' },
        { id: 'history', label: 'History' },
    ];

    return (
        <MainLayout>
            {/* Header */}
            <div style={{ marginBottom: '20px', borderBottom: '1px solid #eee', paddingBottom: '20px' }}>
                <button
                    onClick={() => navigate('/courses')}
                    style={{ background: 'none', border: 'none', color: '#666', cursor: 'pointer', marginBottom: '10px', padding: 0 }}
                >
                    &larr; Back to Catalogue
                </button>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                            <h1 style={{ margin: '0 0 10px 0', color: '#333' }}>{course.title}</h1>
                            <button
                                onClick={() => {
                                    const result = auditCourse(course);
                                    let message = `AI AUDIT REPORT\n\nScore: ${result.score}/100\n\n`;
                                    if (result.issues.length === 0) {
                                        message += "✅ Perfect! No issues found.";
                                    } else {
                                        result.issues.forEach(issue => {
                                            const icon = issue.level === 'error' ? '❌' : '⚠️';
                                            message += `${icon} ${issue.text}\n`;
                                        });
                                    }
                                    alert(message);
                                }}
                                style={{
                                    padding: '6px 12px',
                                    background: 'linear-gradient(135deg, #6200ea, #b388ff)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '20px',
                                    cursor: 'pointer',
                                    fontWeight: 'bold',
                                    fontSize: '0.8rem',
                                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                }}
                            >
                                ✨ Run AI Audit
                            </button>
                        </div>
                        <div style={{ position: 'relative', display: 'inline-block' }}>
                            <select
                                value={course.status}
                                onChange={(e) => handleStatusChange(e.target.value)}
                                style={{
                                    padding: '6px 12px',
                                    borderRadius: '6px',
                                    border: '1px solid #1976d2',
                                    backgroundColor: '#e3f2fd',
                                    color: '#0d47a1',
                                    fontSize: '0.85rem',
                                    fontWeight: 'bold',
                                    textTransform: 'uppercase',
                                    cursor: 'pointer',
                                    outline: 'none',
                                    appearance: 'none', // Remove default arrow
                                    paddingRight: '25px'
                                }}
                            >
                                <option value="draft">DRAFT</option>
                                <option value="in-progress">IN PROGRESS</option>
                                <option value="ready-for-qa">READY FOR QA</option>
                                <option value="published">PUBLISHED</option>
                            </select>
                            <span style={{
                                position: 'absolute',
                                right: '10px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                pointerEvents: 'none',
                                color: '#1976d2',
                                fontSize: '0.7rem'
                            }}>▼</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', borderBottom: '1px solid #eee' }}>
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        style={{
                            padding: '10px 0',
                            background: 'none',
                            border: 'none',
                            borderBottom: activeTab === tab.id ? '2px solid #1976d2' : '2px solid transparent',
                            color: activeTab === tab.id ? '#1976d2' : '#666',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            fontWeight: activeTab === tab.id ? '500' : 'normal'
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div style={{ backgroundColor: 'white', padding: '30px', borderRadius: '8px', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
                {activeTab === 'overview' && (
                    <div>
                        <h3>Course Metadata</h3>
                        <p><strong>NQF Level:</strong> {course.nqfLevel}</p>
                        <p><strong>Credits:</strong> {course.credits}</p>
                        <p><strong>Duration:</strong> {course.duration}</p>
                        <p><strong>Manager:</strong> {course.manager}</p>
                    </div>
                )}

                {activeTab === 'units' && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ margin: 0 }}>Units & Media</h3>
                            <button
                                onClick={async () => {
                                    const title = prompt("Enter Unit Title (e.g., 'Module 1: Introduction')");
                                    if (title) {
                                        const newUnit = { title, media: [] }; // No ID yet
                                        const addedUnit = await courseService.addUnit(course.id, newUnit);
                                        // Update state with the real ID from Firestore
                                        const newUnits = [...(course.units || []), addedUnit];
                                        setCourse({ ...course, units: newUnits });
                                    }
                                }}
                                style={{ padding: '8px 16px', backgroundColor: '#1976d2', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                            >
                                + Add Unit
                            </button>
                        </div>

                        {(!course.units || course.units.length === 0) ? (
                            <div style={{ padding: '30px', textAlign: 'center', backgroundColor: '#f9f9f9', borderRadius: '8px', border: '1px dashed #ccc' }}>
                                <p style={{ color: '#666' }}>No units added yet.</p>
                                <p style={{ fontSize: '0.85rem', color: '#999' }}>Create a unit to start organizing your content.</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                {course.units.map(unit => (
                                    <div key={unit.id} style={{ border: '1px solid #e0e0e0', borderRadius: '8px', overflow: 'hidden' }}>
                                        <div style={{ padding: '15px', backgroundColor: '#f5f5f5', borderBottom: '1px solid #e0e0e0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <h4 style={{ margin: 0, color: '#333' }}>{unit.title}</h4>
                                            <button
                                                onClick={() => {
                                                    const name = prompt("Media Name (e.g., 'Google Doc Link')");
                                                    if (name) {
                                                        const url = prompt("Paste URL:");
                                                        if (url) {
                                                            const newMedia = { id: 'm_' + Date.now(), title: name, url, type: 'link' };
                                                            const updatedUnit = { ...unit, media: [...unit.media, newMedia] };

                                                            // Optimistic UI Update
                                                            const updatedUnits = course.units.map(u =>
                                                                u.id === unit.id ? updatedUnit : u
                                                            );
                                                            setCourse({ ...course, units: updatedUnits });

                                                            // Sub-collection Update
                                                            courseService.updateUnit(course.id, unit.id, { media: updatedUnit.media });
                                                        }
                                                    }
                                                }}
                                                style={{ fontSize: '0.8rem', color: '#1976d2', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}
                                            >
                                                + Add Media
                                            </button>
                                        </div>
                                        <div style={{ padding: '15px' }}>
                                            {unit.media.length === 0 && <p style={{ margin: 0, color: '#999', fontSize: '0.9rem', fontStyle: 'italic' }}>No media items.</p>}
                                            <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                                {unit.media.map(item => (
                                                    <li key={item.id} style={{ marginBottom: '5px' }}>
                                                        <a href={item.url} target="_blank" rel="noopener noreferrer" style={{ color: '#1976d2', textDecoration: 'none' }}>
                                                            {item.title}
                                                        </a>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'tasks' && (
                    <div>
                        <h3>Production Checklist</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {(!course.tasks || course.tasks.length === 0) ? (
                                <p style={{ color: '#999', fontStyle: 'italic' }}>No tasks assigned to this course yet.</p>
                            ) : (
                                course.tasks.map(task => (
                                    <div key={task.id} style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        padding: '15px',
                                        backgroundColor: '#f9f9f9',
                                        borderRadius: '6px',
                                        border: '1px solid #eee'
                                    }}>
                                        <input
                                            type="checkbox"
                                            checked={task.completed}
                                            onChange={() => {
                                                // Optimistic update for UI
                                                const updatedTasks = course.tasks.map(t =>
                                                    t.id === task.id ? { ...t, completed: !t.completed } : t
                                                );
                                                // Calculate new completeness
                                                const completedCount = updatedTasks.filter(t => t.completed).length;
                                                const newScore = Math.round((completedCount / updatedTasks.length) * 100);

                                                setCourse({ ...course, tasks: updatedTasks, completenessScore: newScore });

                                                setCourse({ ...course, tasks: updatedTasks, completenessScore: newScore });

                                                // Update in background (Split writes)
                                                courseService.updateTask(course.id, task.id, { completed: !task.completed });
                                                courseService.updateCourse(course.id, { completenessScore: newScore });
                                            }}
                                            style={{ width: '18px', height: '18px', marginRight: '15px', cursor: 'pointer' }}
                                        />
                                        <div>
                                            <p style={{ margin: 0, fontWeight: '500', color: task.completed ? '#aaa' : '#333', textDecoration: task.completed ? 'line-through' : 'none' }}>
                                                {task.title}
                                            </p>
                                            <span style={{ fontSize: '0.75rem', color: '#888', backgroundColor: '#eee', padding: '2px 6px', borderRadius: '4px' }}>
                                                {task.role}
                                            </span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}

                {activeTab === 'questions' && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ margin: 0 }}>Question Bank</h3>
                            <button
                                style={{ padding: '8px 16px', backgroundColor: '#1976d2', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                                onClick={async () => {
                                    // 1. Get Question Text
                                    const qText = prompt("Enter Question Text:");
                                    if (!qText) return;

                                    // 2. Get Question Type
                                    const qType = prompt("Type 'M' for Multiple Choice or 'T' for True/False:") || 'M';
                                    const isMC = qType.toUpperCase().startsWith('M');

                                    let options = [];
                                    let correct = '';

                                    if (isMC) {
                                        // 3a. Multiple Choice Logic
                                        const opt1 = prompt("Option A:") || "Option A";
                                        const opt2 = prompt("Option B:") || "Option B";
                                        const opt3 = prompt("Option C:") || "Option C";
                                        const opt4 = prompt("Option D:") || "Option D";
                                        options = [opt1, opt2, opt3, opt4];

                                        const letter = prompt("Correct Answer? (A, B, C, or D):") || "A";
                                        const idx = ['A', 'B', 'C', 'D'].indexOf(letter.toUpperCase());
                                        correct = idx !== -1 ? options[idx] : options[0];
                                    } else {
                                        // 3b. True/False Logic
                                        options = ["True", "False"];
                                        const answer = prompt("Correct Answer? (T for True, F for False):") || "T";
                                        correct = answer.toUpperCase().startsWith('T') ? "True" : "False";
                                    }

                                    // 4. Save
                                    const newQ = {
                                        text: qText,
                                        type: isMC ? 'multiple_choice' : 'true_false',
                                        options,
                                        correctAnswer: correct
                                    };

                                    const savedQ = await courseService.addQuestion(course.id, newQ);
                                    const newBank = [...(course.questionBank || []), savedQ];
                                    setCourse({ ...course, questionBank: newBank });
                                }}
                            >
                                + Add Question
                            </button>
                        </div>

                        {/* Exam Generator Button */}
                        <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#e3f2fd', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h4 style={{ margin: '0 0 5px 0', color: '#0d47a1' }}>Final Exam Generator</h4>
                                <p style={{ margin: 0, fontSize: '0.9rem', color: '#555' }}>
                                    Randomly select 20 questions for the final assessment.
                                </p>
                            </div>
                            <button
                                onClick={() => {
                                    if (!course.questionBank || course.questionBank.length === 0) {
                                        alert("Add some questions first!");
                                        return;
                                    }

                                    // Shuffle and Slice
                                    const shuffled = [...course.questionBank].sort(() => 0.5 - Math.random());
                                    const selected = shuffled.slice(0, 20); // User requested 20

                                    // Open Print Window
                                    const printWindow = window.open('', '_blank');
                                    printWindow.document.write(`
                                        <html>
                                        <head>
                                            <title>Final Exam - ${course.title}</title>
                                            <style>
                                                body { font-family: sans-serif; padding: 40px; }
                                                h1 { border-bottom: 2px solid #333; padding-bottom: 10px; }
                                                .question { margin-bottom: 30px; page-break-inside: avoid; }
                                                .options { padding-left: 20px; }
                                                .key { margin-top: 50px; border-top: 2px dashed #999; padding-top: 20px; page-break-before: always; }
                                            </style>
                                        </head>
                                        <body>
                                            <h1>Final Exam: ${course.title}</h1>
                                            <p><strong>Date:</strong> ${new Date().toLocaleDateString()} | <strong>Questions:</strong> ${selected.length}</p>
                                            <hr/>
                                            
                                            ${selected.map((q, i) => `
                                                <div class="question">
                                                    <p><strong>${i + 1}. ${q.text}</strong></p>
                                                    <ul class="options" style="list-style-type: ${q.type === 'multiple_choice' ? 'upper-alpha' : 'none'}">
                                                        ${q.options.map(opt => `<li>${opt}</li>`).join('')}
                                                    </ul>
                                                </div>
                                            `).join('')}

                                            <div class="key">
                                                <h2>Answer Key (Instructor Only)</h2>
                                                <ul>
                                                    ${selected.map((q, i) => `<li><strong>${i + 1}:</strong> ${q.correctAnswer}</li>`).join('')}
                                                </ul>
                                            </div>
                                        </body>
                                        </html>
                                    `);
                                    printWindow.document.close();
                                }}
                                style={{ padding: '10px 20px', backgroundColor: '#0d47a1', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                            >
                                Generate Exam (20 Qs)
                            </button>
                        </div>

                        {(!course.questionBank || course.questionBank.length === 0) ? (
                            <div style={{ padding: '30px', textAlign: 'center', backgroundColor: '#f9f9f9', borderRadius: '8px', border: '1px dashed #ccc' }}>
                                <p style={{ color: '#666' }}>No questions in the bank yet.</p>
                                <p style={{ fontSize: '0.85rem', color: '#999' }}>Add questions to start building an exam.</p>
                            </div>
                        ) : (
                            <div style={{ display: 'grid', gap: '15px' }}>
                                {course.questionBank.map((q, index) => (
                                    <div key={q.id} style={{ padding: '15px', border: '1px solid #eee', borderRadius: '8px', backgroundColor: '#fff' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <h4 style={{ margin: '0 0 10px 0' }}>{index + 1}. {q.text}</h4>
                                            <span style={{ fontSize: '0.8rem', color: '#666', backgroundColor: '#eee', padding: '2px 8px', borderRadius: '12px', height: 'fit-content' }}>
                                                {q.type === 'multiple_choice' ? 'Multiple Choice' : 'True/False'}
                                            </span>
                                        </div>
                                        <ul style={{ margin: '0 0 10px 0', paddingLeft: '20px', color: '#555' }}>
                                            {q.options.map(opt => (
                                                <li key={opt} style={{
                                                    color: opt === q.correctAnswer ? '#2e7d32' : 'inherit',
                                                    fontWeight: opt === q.correctAnswer ? 'bold' : 'normal'
                                                }}>
                                                    {opt}
                                                    {opt === q.correctAnswer && " ✓"}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'comments' && (
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h3 style={{ margin: 0 }}>Project Discussion & Decisions</h3>
                        </div>

                        {/* Comment List */}
                        <div style={{ marginBottom: '30px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            {(!course.comments || course.comments.length === 0) ? (
                                <p style={{ color: '#999', fontStyle: 'italic', textAlign: 'center', padding: '20px' }}>No comments yet. Start the discussion!</p>
                            ) : (
                                course.comments.map(comment => (
                                    <div key={comment.id} style={{
                                        padding: '15px',
                                        borderRadius: '8px',
                                        backgroundColor: comment.isDecision ? '#fff8e1' : '#f5f5f5',
                                        border: comment.isDecision ? '1px solid #ffcc80' : '1px solid #eee',
                                        borderLeft: comment.isDecision ? '5px solid #ffb74d' : '5px solid #ddd'
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                                            <span style={{ fontWeight: 'bold', color: '#333' }}>
                                                {comment.author}
                                                <span style={{ fontWeight: 'normal', color: '#666', fontSize: '0.85rem', marginLeft: '8px' }}>({comment.role})</span>
                                            </span>
                                            <span style={{ fontSize: '0.8rem', color: '#888' }}>
                                                {new Date(comment.date).toLocaleString()}
                                            </span>
                                        </div>
                                        {comment.isDecision && (
                                            <div style={{
                                                display: 'inline-block',
                                                marginBottom: '8px',
                                                padding: '2px 8px',
                                                borderRadius: '4px',
                                                backgroundColor: '#ffb74d',
                                                color: '#fff',
                                                fontSize: '0.75rem',
                                                fontWeight: 'bold',
                                                textTransform: 'uppercase'
                                            }}>
                                                ★ Decision
                                            </div>
                                        )}
                                        <p style={{ margin: 0, color: '#444', lineHeight: '1.5' }}>{comment.text}</p>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Add Comment Form */}
                        <div style={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px', padding: '20px' }}>
                            <h4 style={{ margin: '0 0 15px 0' }}>Post a Comment</h4>
                            <textarea
                                value={commentText}
                                onChange={(e) => setCommentText(e.target.value)}
                                rows="3"
                                placeholder="Type your feedback or decision here..."
                                style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc', marginBottom: '10px', fontFamily: 'inherit' }}
                            />
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', userSelect: 'none' }}>
                                    <input
                                        type="checkbox"
                                        checked={isDecision}
                                        onChange={(e) => setIsDecision(e.target.checked)}
                                        style={{ marginRight: '8px' }}
                                    />
                                    <span style={{ color: '#555', fontSize: '0.9rem' }}>Mark as formal <strong>Decision</strong></span>
                                </label>
                                <button
                                    onClick={() => {
                                        if (!commentText.trim()) return;

                                        const newComment = {
                                            id: 'c_' + Date.now(),
                                            text: commentText.trim(),
                                            author: 'Current User', // TODO: Use auth context
                                            role: 'Reviewer', // TODO: Use real role
                                            date: new Date().toISOString(),
                                            isDecision: isDecision
                                        };

                                        const newComments = [...(course.comments || []), newComment];
                                        setCourse({ ...course, comments: newComments });
                                        courseService.updateCourse(course.id, { comments: newComments });

                                        // Reset form
                                        setCommentText('');
                                        setIsDecision(false);
                                    }}
                                    style={{
                                        padding: '8px 20px',
                                        backgroundColor: '#1976d2',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontWeight: 'bold',
                                        opacity: commentText.trim() ? 1 : 0.6,
                                        pointerEvents: commentText.trim() ? 'auto' : 'none'
                                    }}
                                >
                                    Post Comment
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'history' && (
                    <div>
                        <h3 style={{ marginBottom: '20px' }}>Audit Trail</h3>
                        {(!course.auditLog || course.auditLog.length === 0) ? (
                            <p style={{ color: '#999', fontStyle: 'italic' }}>No history recorded yet.</p>
                        ) : (
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                                <thead>
                                    <tr style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}>
                                        <th style={{ padding: '10px', borderBottom: '2px solid #ddd' }}>Date</th>
                                        <th style={{ padding: '10px', borderBottom: '2px solid #ddd' }}>User</th>
                                        <th style={{ padding: '10px', borderBottom: '2px solid #ddd' }}>Action</th>
                                        <th style={{ padding: '10px', borderBottom: '2px solid #ddd' }}>Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {[...course.auditLog].reverse().map(log => (
                                        <tr key={log.id} style={{ borderBottom: '1px solid #eee' }}>
                                            <td style={{ padding: '10px', color: '#666' }}>{new Date(log.date).toLocaleString()}</td>
                                            <td style={{ padding: '10px', fontWeight: '500' }}>{log.user}</td>
                                            <td style={{ padding: '10px' }}>
                                                <span style={{
                                                    padding: '2px 6px',
                                                    borderRadius: '4px',
                                                    fontSize: '0.75rem',
                                                    backgroundColor: log.action === 'STATUS_CHANGE' ? '#e3f2fd' : '#f5f5f5',
                                                    color: log.action === 'STATUS_CHANGE' ? '#1976d2' : '#333'
                                                }}>
                                                    {log.action}
                                                </span>
                                            </td>
                                            <td style={{ padding: '10px', color: '#444' }}>{log.details}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                )}
            </div>
        </MainLayout>
    );
};

export default CourseDetail;
