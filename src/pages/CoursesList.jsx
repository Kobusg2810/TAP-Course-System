import React, { useEffect, useState } from 'react';
import MainLayout from '../components/MainLayout';
import CourseCard from '../components/CourseCard';
import CreateCourseModal from '../components/CreateCourseModal';
import { courseService } from '../services/courseService';
import * as XLSX from 'xlsx';

const CoursesList = () => {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [filter, setFilter] = useState('all');

    // Bulk Selection State
    const [selectedIds, setSelectedIds] = useState([]);
    const [isSelectionMode, setIsSelectionMode] = useState(false);

    const fetchCourses = async () => {
        setLoading(true);
        try {
            const data = await courseService.getAllCourses();
            setCourses(data);
            setError(null);
        } catch (err) {
            console.error(err);
            setError('Could not load courses. (If this is "Missing or insufficient permissions", please wait for the rules update!)');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCourses();
    }, []);

    const filteredCourses = courses.filter(course => {
        if (!course) return false;
        if (filter === 'all') return true;
        if (filter === 'missing-content') return (course.stats?.unitsCount || 0) === 0;
        if (filter === 'missing-exam') return (course.stats?.questionsCount || 0) < 20; // Example threshold
        return course.status === filter;
    });

    const handleExportCSV = () => {
        // 1. Headers
        const headers = ['ID', 'Title', 'Code', 'Status', 'Category', 'Completeness (%)', 'Moodle URL'];

        // 2. Data Rows
        const rows = courses.map(c => [
            c?.id || 'N/A',
            `"${c?.title || 'Untitled'}"`,
            c?.code || '-',
            c?.status || 'draft',
            c?.category || '',
            c?.completenessScore || 0,
            c?.conversion?.moodleUrl || ''
        ]);

        // 3. Construct CSV Content
        const csvContent = [
            headers.join(','),
            ...rows.map(r => r.join(','))
        ].join('\n');

        // 4. Trigger Download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'tap_courses_export.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleExportJSON = async () => {
        try {
            // Firestore fetch is async!
            const dataString = await courseService.getBackupData();
            // Data comes back as stringified JSON from service
            const blob = new Blob([dataString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `tap_backup_${new Date().toISOString().slice(0, 10)}.json`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (err) {
            alert("Export failed");
            console.error(err);
        }
    };

    const handleImportJSON = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        if (!window.confirm("⚠️ WARNING: This will overwrite ALL current course data.\n\nAre you sure you want to restore from this backup?")) {
            event.target.value = ''; // Reset input
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const json = JSON.parse(e.target.result);
                courseService.restoreBackup(json);
                alert("✅ Restore successful! application will reload.");
                window.location.reload();
            } catch (err) {
                alert("❌ Import failed: " + err.message);
            }
        };
        reader.readAsText(file);
    };

    const handleDownloadTemplate = () => {
        const headers = "Title,Code,Manager,Description";
        const example = "Intro to Python,CS101,John Doe,A beginner course on Python programming.";
        const csvContent = `${headers}\n${example}`;

        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', 'course_import_template.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleImportFile = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();

        // Callback for when file is read
        reader.onload = (e) => {
            try {
                let newCourses = [];
                const data = e.target.result;

                // Check if likely binary (Excel) or text (CSV) based on input type
                // But generally XLSX.read works with array buffer for both if hint is correct, or we can just try/catch

                const workbook = XLSX.read(data, { type: 'array' });
                const firstSheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[firstSheetName];

                // Convert to JSON
                // header: 1 means array of arrays, but we want object if possible
                // let's use default to get objects keyed by header
                const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

                // Expect row 0 to be headers: Title, Code, Manager
                if (jsonData.length < 2) throw new Error("File must have a header row and data.");

                // Process rows (start at index 1)
                for (let i = 1; i < jsonData.length; i++) {
                    const row = jsonData[i];
                    if (!row || row.length === 0) continue;

                    // Header map: 0=Title, 1=Code, 2=Manager
                    const title = row[0];
                    const code = row[1];
                    const manager = row[2];

                    if (title || code) {
                        newCourses.push({
                            title: title ? String(title).trim() : 'Untitled',
                            code: code ? String(code).trim() : 'NO_CODE',
                            manager: manager ? String(manager).trim() : 'Unassigned',
                        });
                    }
                }

                if (newCourses.length > 0) {
                    // We need to call bulkCreateCourses (which we will ensure exists)
                    courseService.bulkCreateCourses(newCourses).then(count => {
                        alert(`✅ Successfully imported ${count} courses from ${file.name}! Page will reload.`);
                        window.location.reload();
                    }).catch(err => {
                        alert("❌ Import error: " + err.message);
                    });
                } else {
                    alert("⚠️ No valid courses found in file.");
                }

            } catch (err) {
                alert("❌ Import failed: " + err.message);
                console.error(err);
            }
        };

        // Read as ArrayBuffer for maximum compatibility with XLSX
        reader.readAsArrayBuffer(file);
    };

    return (
        <MainLayout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                    <h2 style={{ margin: 0, color: '#333' }}>Course Catalogue</h2>
                    <p style={{ margin: '5px 0 0 0', color: '#666', fontSize: '0.9rem' }}>Manage and track all courses</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    {/* Hidden File Input for JSON Import */}
                    <input
                        type="file"
                        id="importInput"
                        accept=".json"
                        style={{ display: 'none' }}
                        onChange={handleImportJSON}
                    />
                    {/* Hidden File Input for CSV/Excel Import */}
                    <input
                        type="file"
                        id="importFileInput"
                        accept=".csv, .xlsx, .xls"
                        style={{ display: 'none' }}
                        onChange={handleImportFile}
                    />

                    <button
                        onClick={handleDownloadTemplate}
                        style={{
                            padding: '10px 15px',
                            backgroundColor: 'white',
                            color: '#666',
                            border: '1px dashed #999',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.9rem'
                        }}
                    >
                        📄 Template
                    </button>

                    <button
                        onClick={() => document.getElementById('importFileInput').click()}
                        style={{
                            padding: '10px 15px',
                            backgroundColor: '#fff3e0',
                            color: '#ef6c00',
                            border: '1px solid #ef6c00',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            fontWeight: 'bold'
                        }}
                    >
                        📄 Import Excel/CSV
                    </button>

                    <div style={{ width: '1px', backgroundColor: '#ddd', margin: '0 5px' }}></div>

                    <button
                        onClick={() => document.getElementById('importInput').click()}
                        style={{
                            padding: '10px 15px',
                            backgroundColor: 'white',
                            color: '#e65100', // Orange for caution
                            border: '1px solid #e65100',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            fontWeight: 'bold'
                        }}
                    >
                        ☁ Import Data
                    </button>

                    <button
                        onClick={async () => {
                            if (window.confirm("Add sample courses?")) {
                                try {
                                    const count = await courseService.seedSampleCourses();
                                    alert(`Added ${count} sample courses.`);
                                    window.location.reload();
                                } catch (e) {
                                    alert("Seeding failed: " + e.message);
                                }
                            }
                        }}
                        style={{
                            padding: '10px 15px',
                            backgroundColor: '#fff3e0',
                            color: '#795548',
                            border: '1px dashed #795548',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            marginLeft: '5px'
                        }}
                    >
                        🌱 Seed Data
                    </button>

                    <button
                        onClick={handleExportJSON}
                        style={{
                            padding: '10px 15px',
                            backgroundColor: 'white',
                            color: '#2e7d32', // Green for standard action
                            border: '1px solid #2e7d32',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.9rem'
                        }}
                    >
                        ⬇ Backup JSON
                    </button>

                    <div style={{ width: '1px', backgroundColor: '#ddd', margin: '0 5px' }}></div>

                    <button
                        onClick={() => {
                            if (window.confirm("⚠️ This will delete ALL courses created via CSV Import.\n\nUse this if your import looked wrong.\n\nContinue?")) {
                                const count = courseService.deleteImportedCourses();
                                alert(`Deleted ${count} imported courses.`);
                                window.location.reload();
                            }
                        }}
                        style={{
                            padding: '10px 15px',
                            backgroundColor: '#ffebee',
                            color: '#c62828',
                            border: '1px solid #c62828',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            fontWeight: 'bold'
                        }}
                    >
                        ↩ Undo Import
                    </button>

                    <button
                        onClick={handleExportCSV}
                        style={{
                            padding: '10px 15px',
                            backgroundColor: 'white',
                            color: '#1976d2',
                            border: '1px solid #1976d2',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.9rem'
                        }}
                    >
                        Export CSV
                    </button>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        style={{
                            padding: '10px 20px',
                            backgroundColor: '#1976d2',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer'
                        }}
                    >
                        <span>+</span> New Course
                    </button>
                    <button
                        onClick={() => setIsSelectionMode(!isSelectionMode)}
                        style={{
                            padding: '10px 15px',
                            backgroundColor: isSelectionMode ? '#333' : 'white',
                            color: isSelectionMode ? 'white' : '#666',
                            border: '1px solid #999',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.9rem'
                        }}
                    >
                        {isSelectionMode ? 'Done' : 'Select'}
                    </button>
                </div>
            </div >

            {/* Filters (Basic) */}
            <div style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.85rem', color: '#999', alignSelf: 'center' }}>Status:</span>
                    {
                        ['all', 'draft', 'in-progress', 'ready-for-qa', 'published'].map(f => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                style={{
                                    padding: '6px 12px',
                                    borderRadius: '20px',
                                    border: '1px solid #ddd',
                                    backgroundColor: filter === f ? '#e3f2fd' : 'white',
                                    color: filter === f ? '#1976d2' : '#666',
                                    cursor: 'pointer',
                                    fontSize: '0.85rem',
                                    textTransform: 'capitalize'
                                }}
                            >
                                {f.replace(/-/g, ' ')}
                            </button>
                        ))
                    }
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.85rem', color: '#999', alignSelf: 'center' }}>Attention:</span>
                    <button
                        onClick={() => setFilter('missing-content')}
                        style={{
                            padding: '6px 12px',
                            borderRadius: '20px',
                            border: '1px solid #ffcdd2',
                            backgroundColor: filter === 'missing-content' ? '#ffebee' : 'white',
                            color: filter === 'missing-content' ? '#c62828' : '#c62828',
                            cursor: 'pointer',
                            fontSize: '0.85rem'
                        }}
                    >
                        ⚠️ Missing Content
                    </button>
                    <button
                        onClick={() => setFilter('missing-exam')}
                        style={{
                            padding: '6px 12px',
                            borderRadius: '20px',
                            border: '1px solid #fff9c4',
                            backgroundColor: filter === 'missing-exam' ? '#fffde7' : 'white',
                            color: filter === 'missing-exam' ? '#f57f17' : '#f57f17',
                            cursor: 'pointer',
                            fontSize: '0.85rem'
                        }}
                    >
                        ⚠️ Missing Exam
                    </button>
                </div>
            </div>

            {error && (
                <div style={{ padding: '15px', backgroundColor: '#ffebee', color: '#c62828', borderRadius: '8px', marginBottom: '20px' }}>
                    {error}
                </div>
            )}

            {
                loading ? (
                    <p>Loading courses...</p>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                        {filteredCourses.map(course => (
                            <div key={course.id} style={{ position: 'relative' }}>
                                {isSelectionMode && (
                                    <div style={{ position: 'absolute', top: '10px', right: '10px', zIndex: 10 }}>
                                        <input
                                            type="checkbox"
                                            checked={selectedIds.includes(course.id)}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setSelectedIds([...selectedIds, course.id]);
                                                } else {
                                                    setSelectedIds(selectedIds.filter(id => id !== course.id));
                                                }
                                            }}
                                            style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                                        />
                                    </div>
                                )}
                                <CourseCard course={course} />
                            </div>
                        ))}
                        {!loading && filteredCourses.length === 0 && (
                            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: '#999', backgroundColor: '#f9f9f9', borderRadius: '8px' }}>
                                No courses found {filter !== 'all' && `for status "${filter}"`}.
                            </div>
                        )}
                    </div>
                )
            }

            {/* Bulk Action Bar */}
            {
                isSelectionMode && (
                    <div style={{
                        position: 'fixed', bottom: '20px', left: '50%', transform: 'translateX(-50%)',
                        backgroundColor: '#333', color: 'white', padding: '15px 25px', borderRadius: '50px',
                        display: 'flex', gap: '15px', alignItems: 'center', boxShadow: '0 4px 15px rgba(0,0,0,0.3)', zIndex: 1000
                    }}>
                        <span style={{ fontWeight: 'bold' }}>{selectedIds.length} selected</span>

                        <div style={{ width: '1px', height: '20px', backgroundColor: '#666' }}></div>

                        <select
                            onChange={async (e) => {
                                if (e.target.value) {
                                    if (window.confirm(`Assign ${selectedIds.length} courses to ${e.target.value}?`)) {
                                        await courseService.bulkUpdateCourses(selectedIds, { manager: e.target.value });
                                        window.location.reload();
                                    }
                                    e.target.value = "";
                                }
                            }}
                            style={{ padding: '8px', borderRadius: '4px', border: 'none' }}
                        >
                            <option value="">👤 Assign to...</option>
                            <option value="Kobus (Manager)">Kobus</option>
                            <option value="Jesaia (Manager)">Jesaia</option>
                            <option value="Unassigned">Unassigned</option>
                        </select>

                        <select
                            onChange={async (e) => {
                                if (e.target.value) {
                                    if (window.confirm(`Set status of ${selectedIds.length} courses to ${e.target.value}?`)) {
                                        await courseService.bulkUpdateCourses(selectedIds, { status: e.target.value });
                                        window.location.reload();
                                    }
                                    e.target.value = "";
                                }
                            }}
                            style={{ padding: '8px', borderRadius: '4px', border: 'none' }}
                        >
                            <option value="">🔄 Status...</option>
                            <option value="draft">Draft</option>
                            <option value="in-progress">In Progress</option>
                            <option value="ready-for-qa">Ready for QA</option>
                            <option value="published">Published</option>
                        </select>

                        <button
                            onClick={async () => {
                                if (window.confirm(`⚠️ DANGER: Are you sure you want to DELETE ${selectedIds.length} courses forever?\n\nThis cannot be undone.`)) {
                                    await courseService.bulkDeleteCourses(selectedIds);
                                    window.location.reload();
                                }
                            }}
                            style={{
                                padding: '8px 15px',
                                backgroundColor: '#c62828',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontWeight: 'bold'
                            }}
                        >
                            🗑️ Delete
                        </button>

                        <div style={{ width: '1px', height: '20px', backgroundColor: '#666' }}></div>

                        <button
                            onClick={() => { setIsSelectionMode(false); setSelectedIds([]); }}
                            style={{ background: 'none', border: 'none', color: '#aaa', cursor: 'pointer', textDecoration: 'underline' }}
                        >
                            Cancel
                        </button>
                    </div>
                )
            }

            {
                isModalOpen && (
                    <CreateCourseModal
                        onClose={() => setIsModalOpen(false)}
                        onCourseCreated={fetchCourses}
                    />
                )
            }
        </MainLayout >
    );
};

export default CoursesList;
