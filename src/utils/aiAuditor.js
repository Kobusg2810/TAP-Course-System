export const auditCourse = (course) => {
    const issues = [];
    let score = 100;

    // 1. Metadata Checks
    if (!course.description || course.description.length < 50) {
        issues.push({ level: 'warning', text: 'Course description is too short (aim for 50+ chars).' });
        score -= 10;
    }

    if (!course.manager) {
        issues.push({ level: 'error', text: 'No Course Manager assigned.' });
        score -= 20;
    }

    // 2. Structure Checks
    if (!course.units || course.units.length < 3) {
        issues.push({ level: 'warning', text: 'Course has fewer than 3 units. Consider adding more modules.' });
        score -= 15;
    }

    // 3. Content Checks
    let unitsWithoutMedia = 0;
    if (course.units) {
        course.units.forEach(u => {
            if (!u.media || u.media.length === 0) unitsWithoutMedia++;
        });
    }
    if (unitsWithoutMedia > 0) {
        issues.push({ level: 'error', text: `${unitsWithoutMedia} unit(s) have no media/content links.` });
        score -= (10 * unitsWithoutMedia);
    }

    // 4. Assessment Checks
    const qCount = course.questionBank ? course.questionBank.length : 0;
    if (qCount === 0) {
        issues.push({ level: 'error', text: 'Question Bank is empty. No exams can be generated.' });
        score -= 25;
    } else if (qCount < 10) {
        issues.push({ level: 'warning', text: `Only ${qCount} questions in bank. Recommend 10+ for a valid exam.` });
        score -= 10;
    }

    // Clamp score
    score = Math.max(0, score);

    return {
        score,
        issues,
        passed: score > 70
    };
};
