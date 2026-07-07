// Single Source of Truth - Application State Architecture
let state = {
    currentSemesterCourses: [
        { id: 1, name: '', credits: '', gradePoints: '' }
    ],
    pastSemesters: [],
    theme: 'light'
};

// --- Initialization & LocalStorage Parsing ---
function init() {
    const savedState = localStorage.getItem('gpa_dashboard_state');
    if (savedState) {
        state = JSON.parse(savedState);
        document.documentElement.setAttribute('data-theme', state.theme || 'light');
    }
    setupEventListeners();
    renderTabs();
    renderSGPA();
    renderCGPA();
    calculateGlobalMetrics();
}

// --- DOM Event Listeners Mapping ---
function setupEventListeners() {
    // Tab switching architecture
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            
            e.target.classList.add('active');
            document.getElementById(e.target.dataset.tab).classList.add('active');
        });
    });

    // Dark Mode Toggle Switch
    document.getElementById('theme-toggle').addEventListener('click', () => {
        const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', nextTheme);
        state.theme = nextTheme;
        saveState();
    });

    // SGPA Actions
    document.getElementById('add-course-btn').addEventListener('click', () => {
        state.currentSemesterCourses.push({ id: Date.now(), name: '', credits: '', gradePoints: '' });
        renderSGPA();
        saveState();
    });

    document.getElementById('save-sgpa-btn').addEventListener('click', pushCurrentSemToHistory);

    // CGPA Actions
    document.getElementById('add-semester-btn').addEventListener('click', () => {
        state.pastSemesters.push({ id: Date.now(), name: `Semester ${state.pastSemesters.length + 1}`, gpa: '', credits: '' });
        renderCGPA();
        saveState();
    });

    // What-If Form Submission Trigger
    document.getElementById('whatif-form').addEventListener('submit', runWhatIfSimulation);

    // Data Clearance
    document.getElementById('reset-data-btn').addEventListener('click', () => {
        if(confirm("Are you sure you want to scrub all metrics off local memory?")) {
            localStorage.clear();
            location.reload();
        }
    });
}

// --- Core Rendering Controllers (State -> UI sync) ---
function renderSGPA() {
    const container = document.getElementById('course-rows-container');
    container.innerHTML = '';

    state.currentSemesterCourses.forEach((course) => {
        const row = document.createElement('div');
        row.className = 'course-row';
        row.innerHTML = `
            <input type="text" class="course-name" data-id="${course.id}" placeholder="Course Title" value="${course.name}">
            <input type="number" class="course-credits" data-id="${course.id}" min="1" placeholder="Credits" value="${course.credits}">
            <select class="course-grade" data-id="${course.id}">
                <option value="">Grade</option>
                <option value="10" ${course.gradePoints == 10 ? 'selected' : ''}>O (10)</option>
                <option value="9" ${course.gradePoints == 9 ? 'selected' : ''}>A+ (9)</option>
                <option value="8" ${course.gradePoints == 8 ? 'selected' : ''}>A (8)</option>
                <option value="7" ${course.gradePoints == 7 ? 'selected' : ''}>B+ (7)</option>
                <option value="6" ${course.gradePoints == 6 ? 'selected' : ''}>B (6)</option>
                <option value="0" ${course.gradePoints == 0 && course.gradePoints !== '' ? 'selected' : ''}>F (0)</option>
            </select>
            <button class="btn btn-danger delete-course" data-id="${course.id}">×</button>
        `;
        container.appendChild(row);
    });

    attachRowChangeListeners('.course-row', 'currentSemesterCourses');
}

function renderCGPA() {
    const container = document.getElementById('semester-rows-container');
    container.innerHTML = '';

    state.pastSemesters.forEach((sem) => {
        const row = document.createElement('div');
        row.className = 'semester-row';
        row.innerHTML = `
            <input type="text" class="sem-name" data-id="${sem.id}" value="${sem.name}">
            <input type="number" class="sem-gpa" data-id="${sem.id}" step="0.01" min="0" max="10" placeholder="GPA" value="${sem.gpa}">
            <input type="number" class="sem-credits" data-id="${sem.id}" min="1" placeholder="Total Credits" value="${sem.credits}">
            <button class="btn btn-danger delete-sem" data-id="${sem.id}">×</button>
        `;
        container.appendChild(row);
    });

    attachRowChangeListeners('.semester-row', 'pastSemesters');
}

// Data Binding Engine for Dynamic Input Arrays
function attachRowChangeListeners(rowSelector, stateKey) {
    document.querySelectorAll(rowSelector).forEach(row => {
        row.addEventListener('input', (e) => {
            const id = parseInt(e.target.dataset.id);
            const record = state[stateKey].find(item => item.id === id);
            
            if (e.target.classList.contains('course-name') || e.target.classList.contains('sem-name')) {
                record.name = e.target.value;
            } else if (e.target.classList.contains('course-credits') || e.target.classList.contains('sem-credits')) {
                record.credits = parseFloat(e.target.value) || '';
            } else if (e.target.classList.contains('course-grade')) {
                record.gradePoints = e.target.value !== "" ? parseFloat(e.target.value) : '';
            } else if (e.target.classList.contains('sem-gpa')) {
                record.gpa = parseFloat(e.target.value) || '';
            }
            saveState();
            calculateGlobalMetrics();
        });

        // Delete Handler Setup
        const delBtn = row.querySelector('.btn-danger');
        delBtn.addEventListener('click', () => {
            const id = parseInt(delBtn.dataset.id);
            state[stateKey] = state[stateKey].filter(item => item.id !== id);
            saveState();
            rowSelector === '.course-row' ? renderSGPA() : renderCGPA();
            calculateGlobalMetrics();
        });
    });
}

// --- Core Arithmetic Calculations (Business Logic) ---
function calculateGlobalMetrics() {
    // 1. Calculate Current Sem SGPA
    let totalSGPACredits = 0;
    let qualityPoints = 0;
    
    state.currentSemesterCourses.forEach(c => {
        if(c.credits && c.gradePoints !== '') {
            totalSGPACredits += c.credits;
            qualityPoints += (c.gradePoints * c.credits);
        }
    });

    const currentSGPA = totalSGPACredits > 0 ? (qualityPoints / totalSGPACredits) : 0;
    document.getElementById('display-sgpa').innerText = currentSGPA.toFixed(2);

    // 2. Calculate Cumulative Global CGPA
    let cumulativeTotalCredits = 0;
    let cumulativeQualityPoints = 0;

    state.pastSemesters.forEach(s => {
        if(s.gpa && s.credits) {
            cumulativeTotalCredits += s.credits;
            cumulativeQualityPoints += (s.gpa * s.credits);
        }
    });

    const standardCGPA = cumulativeTotalCredits > 0 ? (cumulativeQualityPoints / cumulativeTotalCredits) : 0;
    
    document.getElementById('display-cgpa').innerText = standardCGPA.toFixed(2);
    document.getElementById('display-credits').innerText = cumulativeTotalCredits;
}

function pushCurrentSemToHistory() {
    const currentSGPA = parseFloat(document.getElementById('display-sgpa').innerText);
    let totalSGPACredits = 0;
    
    state.currentSemesterCourses.forEach(c => { if(c.credits) totalSGPACredits += c.credits; });

    if(currentSGPA === 0 || totalSGPACredits === 0) {
        alert("Cannot push empty or evaluation-free configurations to metrics database.");
        return;
    }

    state.pastSemesters.push({
        id: Date.now(),
        name: `Semester ${state.pastSemesters.length + 1} (Saved)`,
        gpa: currentSGPA.toFixed(2),
        credits: totalSGPACredits
    });

    // Flush current scratchpad setup
    state.currentSemesterCourses = [{ id: Date.now(), name: '', credits: '', gradePoints: '' }];
    
    renderSGPA();
    renderCGPA();
    calculateGlobalMetrics();
    saveState();
}

// Phase 2.3: Predictive Logic Engine Simulation
function runWhatIfSimulation(e) {
    e.preventDefault();
    
    const targetCGPA = parseFloat(document.getElementById('target-cgpa').value);
    const remainingSemesters = parseInt(document.getElementById('remaining-sems').value);
    const avgCreditsPerSem = parseFloat(document.getElementById('avg-credits').value);

    let currentEarnedCredits = 0;
    let currentQualityPoints = 0;

    state.pastSemesters.forEach(s => {
        if(s.gpa && s.credits) {
            currentEarnedCredits += s.credits;
            currentQualityPoints += (s.gpa * s.credits);
        }
    });

    const remainingCredits = remainingSemesters * avgCreditsPerSem;
    
    // Guard Clause: Prevent Division by Zero if input configurations are invalid
    if (remainingCredits <= 0) {
        alert("Remaining credits must be greater than zero to simulate.");
        return;
    }

    const totalTargetCredits = currentEarnedCredits + remainingCredits;
    const totalRequiredQualityPoints = targetCGPA * totalTargetCredits;
    
    const neededQualityPointsFromFuture = totalRequiredQualityPoints - currentQualityPoints;
    const requiredFutureGPA = neededQualityPointsFromFuture / remainingCredits;

    const outputDiv = document.getElementById('whatif-output');
    outputDiv.style.display = "block";
    outputDiv.className = "simulation-result-box"; // Best practice: Handle styles via CSS classes

    // --- Cleaned up & Finalized Business Logic Outcomes ---
    if (requiredFutureGPA > 10.0) {
        outputDiv.style.backgroundColor = "rgba(229, 62, 98, 0.2)";
        outputDiv.style.color = "var(--danger, #e53e3e)";
        outputDiv.innerText = `Simulation Alert: Mathematically Unattainable. You would need to maintain a GPA of ${requiredFutureGPA.toFixed(2)} across your remaining terms.`;
    } 
    else if (requiredFutureGPA <= 0) {
        outputDiv.style.backgroundColor = "rgba(56, 161, 105, 0.2)";
        outputDiv.style.color = "rgb(47, 133, 90)";
        outputDiv.innerText = `Target Secured! Your target CGPA of ${targetCGPA.toFixed(2)} is mathematically locked in based on past performance, even with a 0.00 average going forward.`;
    } 
    else {
        outputDiv.style.backgroundColor = "rgba(66, 153, 225, 0.2)";
        outputDiv.style.color = "rgb(43, 108, 176)";
        outputDiv.innerText = `Target Attainable: You need to maintain an average GPA of ${requiredFutureGPA.toFixed(2)} over the next ${remainingSemesters} semesters.`;
    }
}

// Utility function to synchronize State data to Local Storage cleanly
function saveState() {
    localStorage.setItem('gpa_dashboard_state', JSON.stringify(state));
}

// Ensure execution triggers only after DOM tree layout assembly completes
document.addEventListener('DOMContentLoaded', init);