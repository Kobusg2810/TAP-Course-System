import { db } from '../firebase';
import {
    collection,
    getDocs,
    getDoc,
    addDoc,
    updateDoc,
    doc,
    query,
    orderBy,
    writeBatch,
    deleteDoc,
    increment
} from 'firebase/firestore';
import { COURSE_STATUS, CONVERSION_STATUS } from '../utils/constants';

// collection references
const COURSES_COLLECTION = 'courses';
const TEMPLATES_COLLECTION = 'templates';

export const courseService = {
    // Bulk Action: Delete
    bulkDeleteCourses: async (courseIds) => {
        const batch = writeBatch(db);
        courseIds.forEach(id => {
            const ref = doc(db, COURSES_COLLECTION, id);
            batch.delete(ref);
        });
        await batch.commit();
        console.log(`Bulk deleted ${courseIds.length} courses.`);
        return courseIds.length;
    },

    // --- TEMPLATES (Firestore) ---
    getTemplates: async () => {
        try {
            const q = query(collection(db, TEMPLATES_COLLECTION));
            const querySnapshot = await getDocs(q);
            const templates = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            // Seed defaults if empty
            if (templates.length === 0) {
                return await courseService.seedDefaultTemplates();
            }
            return templates;
        } catch (error) {
            console.error("Error fetching templates:", error);
            return [];
        }
    },

    seedDefaultTemplates: async () => {
        const defaults = [
            {
                name: 'Standard Course Build',
                items: [
                    { title: 'Course Outline Created', role: 'Manager' },
                    { title: 'Content Scoping (Word)', role: 'Developer' },
                    { title: 'First Draft Review', role: 'Reviewer' },
                    { title: 'Media Assets Collected', role: 'Developer' },
                    { title: 'Moodle Upload', role: 'Developer' },
                    { title: 'Final QA', role: 'QA' }
                ]
            },
            {
                name: 'Moodle Migration',
                items: [
                    { title: 'Backup Moodle Course', role: 'Manager' },
                    { title: 'Extract Content', role: 'Developer' },
                    { title: 'Rebuild in New Format', role: 'Developer' },
                    { title: 'Link Check', role: 'QA' }
                ]
            }
        ];

        try {
            const batch = writeBatch(db);
            defaults.forEach(tmpl => {
                const docRef = doc(collection(db, TEMPLATES_COLLECTION));
                batch.set(docRef, tmpl);
            });
            await batch.commit();
            // Return with IDs after batch
            return courseService.getTemplates();
        } catch (e) {
            console.error("Error seeding templates:", e);
            return [];
        }
    },

    saveTemplate: async (template) => {
        try {
            if (template.id && !template.id.startsWith('tmpl_')) {
                // Update existing
                const docRef = doc(db, TEMPLATES_COLLECTION, template.id);
                await updateDoc(docRef, template);
                return template;
            } else {
                // Create new
                // Remove temp ID if it exists
                const { id, ...data } = template;
                const docRef = await addDoc(collection(db, TEMPLATES_COLLECTION), data);
                return { id: docRef.id, ...data };
            }
        } catch (e) {
            console.error("Error saving template:", e);
            throw e;
        }
    },

    deleteTemplate: async (id) => {
        try {
            // Note: Deletion unimplemented in UI, but here for completeness
            console.warn("Delete template not implemented in UI yet");
        } catch (e) {
            console.error("Error deleting template:", e);
        }
    },

    // --- COURSES (Firestore) ---

    createCourse: async (courseData, userId) => {
        console.log("Creating course (Firestore):", courseData);
        try {
            const newCourse = {
                ...courseData,
                status: COURSE_STATUS.DRAFT,
                conversion: {
                    onMoodle: false,
                    moodleUrl: '',
                    convertedStatus: CONVERSION_STATUS.NOT_STARTED,
                    newLmsUrl: ''
                },
                completenessScore: 0,
                // Ensure arrays are initialized
                tasks: courseData.tasks || [],
                units: [],
                questionBank: [],
                comments: [],
                auditLog: [{
                    action: 'CREATED',
                    user: userId || 'System',
                    date: new Date().toISOString(),
                    details: 'Course created'
                }],
                ownerUserId: userId,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            const docRef = await addDoc(collection(db, COURSES_COLLECTION), newCourse);
            return docRef.id;
        } catch (e) {
            console.error("Error adding course: ", e);
            throw e;
        }
    },

    bulkCreateCourses: async (courses) => {
        const batch = writeBatch(db);
        courses.forEach(course => {
            const docRef = doc(collection(db, COURSES_COLLECTION));
            const newCourse = {
                ...course,
                status: 'draft',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                tasks: [],
                conversion: { onMoodle: false }
            };
            batch.set(docRef, newCourse);
        });
        await batch.commit();
        return courses.length;
    },

    getAllCourses: async () => {
        try {
            console.log("Fetching courses from Firestore...");
            // Simple query first (no ordering) to avoid index issues
            const q = query(collection(db, COURSES_COLLECTION));
            const querySnapshot = await getDocs(q);
            console.log(`Fetched ${querySnapshot.size} courses.`);
            return querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
        } catch (e) {
            console.error("Error getting courses: ", e);
            throw e;
        }
    },

    getCourseById: async (courseId) => {
        try {
            const docRef = doc(db, COURSES_COLLECTION, courseId);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                const data = docSnap.data();
                // Return data with ID
                return { id: docSnap.id, ...data };
            } else {
                throw new Error("Course not found");
            }
        } catch (e) {
            console.error("Error getting course details: ", e);
            throw e;
        }
    },

    updateCourse: async (courseId, updates, user = 'System') => {
        try {
            const docRef = doc(db, COURSES_COLLECTION, courseId);

            // 1. Prepare Audit Log Entry if status changed
            // We need to fetch current status to compare, but for efficiency 
            // we might optimistically just append if we know it changed.
            // For now, let's just append the update time.

            const finalUpdates = {
                ...updates,
                updatedAt: new Date().toISOString()
            };

            // If we want to append to auditLog array using arrayUnion, we can
            // but for complex objects standard array updates are safer in simple apps.
            // Since we don't have the full previous state here easily without a fetch,
            // we will require the caller to pass the FULL new arrays (tasks, units) if they modified them.
            // For simple fields (status), updateDoc is fine.

            await updateDoc(docRef, finalUpdates);
        } catch (e) {
            console.error("Error updating course: ", e);
            throw e;
        }
    },

    logActivity: async (courseId, action, details, user = 'Current User') => {
        try {
            const docRef = doc(db, COURSES_COLLECTION, courseId);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                const currentLogs = docSnap.data().auditLog || [];
                const newEntry = {
                    id: 'log_' + Date.now(),
                    action,
                    user,
                    date: new Date().toISOString(),
                    details
                };
                await updateDoc(docRef, {
                    auditLog: [...currentLogs, newEntry]
                });
            }
        } catch (e) {
            console.error("Error logging activity:", e);
        }
    },

    // --- Bulk & Utils ---

    // Seed sample data for testing
    seedSampleCourses: async () => {
        // Prevent seeding if already exists? 
        // For now, just add a sample pack.
        const samples = [
            {
                title: 'Introduction to Python (Firestore)',
                code: 'PY101-Cloud',
                status: 'published',
                manager: 'Kobus',
                completenessScore: 100,
                conversion: { onMoodle: true, moodleUrl: 'http://moodle/py101' },
                tasks: []
            },
            {
                title: 'Clean Architecture',
                code: 'ARCH200',
                status: 'draft',
                manager: 'Jesaia',
                completenessScore: 0,
                conversion: { onMoodle: false },
                tasks: []
            }
        ];

        const batch = writeBatch(db);
        samples.forEach(s => {
            const docRef = doc(collection(db, COURSES_COLLECTION));
            batch.set(docRef, {
                ...s,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
        });
        await batch.commit();
        console.log("Seeded sample courses to Firestore");
        return samples.length;
    },

    // Backups (JSON) - Now implementation would involve fetching all and JSONifying
    getBackupData: async () => {
        const all = await courseService.getAllCourses();
        return JSON.stringify(all);
    },

    restoreBackup: async (inputData) => {
        // Handle if input is string or already parsed object
        const data = typeof inputData === 'string' ? JSON.parse(inputData) : inputData;

        if (!Array.isArray(data)) throw new Error("Invalid backup format (must be an array).");

        // Batch write properly
        const batch = writeBatch(db);
        data.forEach(item => {
            // Create new doc ref for each
            const docRef = doc(collection(db, COURSES_COLLECTION));
            // Strip ID to let Firestore generate new ones
            const { id, ...cleanData } = item;

            // Ensure essential fields exist
            const safeData = {
                ...cleanData,
                status: cleanData.status || 'draft',
                createdAt: new Date().toISOString()
            };

            batch.set(docRef, safeData);

            // Note: We are NOT restoring sub-collections in this simple version yet.
            // If the backup contains arrays, they will be saved as arrays on the main doc (legacy mode), 
            // which is fine for now as we transition.
        });
        await batch.commit();
    },

    // --- SUB-COLLECTIONS (Units, Tasks, Logs) ---

    // UNITS
    getUnits: async (courseId) => {
        try {
            const q = query(collection(db, COURSES_COLLECTION, courseId, 'units'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error("Error fetching units:", e);
            return [];
        }
    },

    addUnit: async (courseId, unitData) => {
        try {
            const newItem = { ...unitData, createdAt: new Date().toISOString() };
            const docRef = await addDoc(collection(db, COURSES_COLLECTION, courseId, 'units'), newItem);
            // Update Aggregate
            await updateDoc(doc(db, COURSES_COLLECTION, courseId), { 'stats.unitsCount': increment(1) });
            return { id: docRef.id, ...newItem };
        } catch (e) { console.error(e); throw e; }
    },

    updateUnit: async (courseId, unitId, updates) => {
        try {
            const ref = doc(db, COURSES_COLLECTION, courseId, 'units', unitId);
            await updateDoc(ref, { ...updates, updatedAt: new Date().toISOString() });
        } catch (e) { console.error(e); throw e; }
    },

    deleteUnit: async (courseId, unitId) => {
        try {
            await deleteDoc(doc(db, COURSES_COLLECTION, courseId, 'units', unitId));
            await updateDoc(doc(db, COURSES_COLLECTION, courseId), { 'stats.unitsCount': increment(-1) });
        } catch (e) { console.error(e); throw e; }
    },

    // TASKS
    getTasks: async (courseId) => {
        try {
            const q = query(collection(db, COURSES_COLLECTION, courseId, 'tasks'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error("Error fetching tasks:", e);
            return [];
        }
    },

    addTask: async (courseId, taskData) => {
        try {
            const newItem = { ...taskData, createdAt: new Date().toISOString() };
            const docRef = await addDoc(collection(db, COURSES_COLLECTION, courseId, 'tasks'), newItem);
            // Update Aggregate
            await updateDoc(doc(db, COURSES_COLLECTION, courseId), { 'stats.tasksCount': increment(1) });
            return { id: docRef.id, ...newItem };
        } catch (e) { console.error(e); throw e; }
    },

    updateTask: async (courseId, taskId, updates) => {
        try {
            const ref = doc(db, COURSES_COLLECTION, courseId, 'tasks', taskId);
            await updateDoc(ref, { ...updates, updatedAt: new Date().toISOString() });
        } catch (e) { console.error(e); throw e; }
    },

    // QUESTIONS (Bank)
    getQuestions: async (courseId) => {
        try {
            const q = query(collection(db, COURSES_COLLECTION, courseId, 'questions'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) { console.error(e); return []; }
    },

    addQuestion: async (courseId, questionData) => {
        try {
            const docRef = await addDoc(collection(db, COURSES_COLLECTION, courseId, 'questions'), questionData);
            // Update Aggregate
            await updateDoc(doc(db, COURSES_COLLECTION, courseId), { 'stats.questionsCount': increment(1) });
            return { id: docRef.id, ...questionData };
        } catch (e) { console.error(e); throw e; }
    },

    // TEMPLATES
    getTemplates: async () => {
        try {
            const q = query(collection(db, 'templates'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) { console.error(e); return []; }
    },

    saveTemplate: async (template) => {
        try {
            if (template.id) {
                const { id, ...data } = template;
                await updateDoc(doc(db, 'templates', id), data);
            } else {
                const { id, ...data } = template;
                await addDoc(collection(db, 'templates'), data);
            }
        } catch (e) { console.error(e); throw e; }
    },

    deleteTemplate: async (id) => {
        try {
            await deleteDoc(doc(db, 'templates', id));
        } catch (e) { console.error(e); throw e; }
    },

    // USERS (Admin)
    getUsers: async () => {
        try {
            const q = query(collection(db, 'users'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) { console.error(e); return []; }
    },

    updateUserRole: async (userId, role) => {
        try {
            await updateDoc(doc(db, 'users', userId), { role });
        } catch (e) { console.error(e); throw e; }
    },

    // AUDIT LOGS
    getAuditLogs: async (courseId) => {
        try {
            const q = query(collection(db, COURSES_COLLECTION, courseId, 'auditLogs'), orderBy('date', 'desc'));
            const snapshot = await getDocs(q);
            return snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error("Error fetching logs:", e);
            return [];
        }
    },

    logActivity: async (courseId, action, details, user = 'System') => {
        try {
            const newLog = {
                action,
                details,
                user,
                date: new Date().toISOString()
            };
            await addDoc(collection(db, COURSES_COLLECTION, courseId, 'auditLogs'), newLog);
        } catch (e) {
            console.error("Error logging activity:", e);
        }
    }
};
