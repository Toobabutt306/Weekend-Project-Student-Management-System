

/* ---------------------------------------------------------------------
   STATE
   --------------------------------------------------------------------- */
let students = [];              // array of student objects
let currentTab = "dashboard";   // active tab
let searchQuery = "";
let deptFilterValue = "all";
let sortMarksValue = "none";
let deleteTargetId = null;      // id pending delete confirmation
let editingId = null;           // id currently being edited (null = add mode)

let gradeChartInstance = null;
let deptChartInstance = null;
let subjectChartInstance = null;
let subjectChartInstance2 = null;

const STORAGE_KEY = "ledger_students_v1";
const THEME_KEY = "ledger_theme";
const AUTH_KEY = "ledger_auth_v1";

// Admin credentials for this assignment's login gate.
const ADMIN_EMAIL = "toobabutt30@gmail.com";
const ADMIN_PASSWORD = "merhaba4";

/* ---------------------------------------------------------------------
   AUTH
   --------------------------------------------------------------------- */
function isLoggedIn() {
  return localStorage.getItem(AUTH_KEY) === "true";
}

function showLoginScreen() {
  document.getElementById("loginScreen").classList.remove("hidden");
  document.getElementById("appShell").classList.add("hidden");
  document.body.classList.remove("app-active");
}

function showAppShell() {
  document.getElementById("loginScreen").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
  document.body.classList.add("app-active");
  document.getElementById("adminEmailLabel").textContent = ADMIN_EMAIL;
}

function handleLoginSubmit(e) {
  e.preventDefault();
  const emailInput = document.getElementById("loginEmail");
  const passwordInput = document.getElementById("loginPassword");
  const errorEl = document.getElementById("loginError");

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  emailInput.classList.remove("invalid");
  passwordInput.classList.remove("invalid");
  errorEl.textContent = "";

  if (!email || !password) {
    errorEl.textContent = "Enter both email and password.";
    if (!email) emailInput.classList.add("invalid");
    if (!password) passwordInput.classList.add("invalid");
    return;
  }

  if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASSWORD) {
    localStorage.setItem(AUTH_KEY, "true");
    document.getElementById("loginForm").reset();
    showAppShell();
    startApp();
  } else {
    errorEl.textContent = "Incorrect email or password.";
    emailInput.classList.add("invalid");
    passwordInput.classList.add("invalid");
  }
}

function handleLogout() {
  localStorage.removeItem(AUTH_KEY);
  document.getElementById("loginForm").reset();
  document.getElementById("loginError").textContent = "";
  showLoginScreen();
  showToast("Logged out");
}

function togglePasswordVisibility() {
  const input = document.getElementById("loginPassword");
  const isPassword = input.type === "password";
  input.type = isPassword ? "text" : "password";
}

/* ---------------------------------------------------------------------
   PERSISTENCE
   --------------------------------------------------------------------- */
function loadStudents() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      students = JSON.parse(raw);
      return;
    } catch (e) {
      console.warn("Corrupt local data, reseeding.", e);
    }
  }
  students = JSON.parse(JSON.stringify(SEED_STUDENTS));
  saveStudents();
}

function saveStudents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

/* ---------------------------------------------------------------------
   CALCULATIONS
   --------------------------------------------------------------------- */
function calcAverage(subjectsObj) {
  const values = SUBJECTS.map((s) => Number(subjectsObj[s]) || 0);
  const sum = values.reduce((acc, v) => acc + v, 0);
  return values.length ? sum / values.length : 0;
}

function getGrade(marks) {
  if (marks >= 90) return "A";
  if (marks >= 80) return "B";
  if (marks >= 70) return "C";
  if (marks >= 60) return "D";
  return "F";
}

function getStudentMarks(student) {
  return calcAverage(student.subjects);
}

function findTopperId() {
  if (students.length === 0) return null;
  let topper = students[0];
  for (let i = 1; i < students.length; i++) {
    if (getStudentMarks(students[i]) > getStudentMarks(topper)) {
      topper = students[i];
    }
  }
  return topper.id;
}

/* ---------------------------------------------------------------------
   FILTER / SEARCH / SORT PIPELINE
   --------------------------------------------------------------------- */
function getVisibleStudents() {
  let list = students.slice(); // copy

  // search by name
  if (searchQuery.trim() !== "") {
    const q = searchQuery.trim().toLowerCase();
    list = list.filter((s) => s.name.toLowerCase().includes(q));
  }

  // filter by department
  if (deptFilterValue !== "all") {
    list = list.filter((s) => s.department === deptFilterValue);
  }

  // sort by marks
  if (sortMarksValue === "asc") {
    list.sort((a, b) => getStudentMarks(a) - getStudentMarks(b));
  } else if (sortMarksValue === "desc") {
    list.sort((a, b) => getStudentMarks(b) - getStudentMarks(a));
  }

  return list;
}

/* ---------------------------------------------------------------------
   RENDER: DASHBOARD STATS
   --------------------------------------------------------------------- */
function renderStats() {
  const total = students.length;
  document.getElementById("statTotal").textContent = total;

  if (total === 0) {
    document.getElementById("statAvg").textContent = "0";
    document.getElementById("statHigh").textContent = "0";
    document.getElementById("statLow").textContent = "0";
    document.getElementById("statHighName").textContent = "—";
    document.getElementById("statLowName").textContent = "—";
    return;
  }

  const marksArr = students.map((s) => ({ id: s.id, name: s.name, marks: getStudentMarks(s) }));
  const sum = marksArr.reduce((acc, m) => acc + m.marks, 0);
  const avg = sum / marksArr.length;

  let highest = marksArr[0];
  let lowest = marksArr[0];
  for (let i = 1; i < marksArr.length; i++) {
    if (marksArr[i].marks > highest.marks) highest = marksArr[i];
    if (marksArr[i].marks < lowest.marks) lowest = marksArr[i];
  }

  document.getElementById("statAvg").textContent = avg.toFixed(1);
  document.getElementById("statHigh").textContent = highest.marks.toFixed(1);
  document.getElementById("statLow").textContent = lowest.marks.toFixed(1);
  document.getElementById("statHighName").textContent = highest.name;
  document.getElementById("statLowName").textContent = lowest.name;
}

/* ---------------------------------------------------------------------
   RENDER: CHARTS
   --------------------------------------------------------------------- */
function chartColors() {
  const isDark = document.documentElement.classList.contains("dark");
  return {
    text: isDark ? "#DDCB9E" : "#3A3025",
    grid: isDark ? "rgba(201,164,76,0.12)" : "rgba(18,16,13,0.08)",
    gold: "#C9A44C",
    pine: "#2F8570",
    pineDark: "#1C5347",
    clay: "#B2543C",
    clayLight: "#C76B4E",
    palette: ["#1C5347", "#C9A44C", "#2F8570", "#B78F3C", "#B2543C"],
  };
}

function renderGradeChart() {
  const ctx = document.getElementById("gradeChart");
  const counts = { A: 0, B: 0, C: 0, D: 0, F: 0 };
  students.forEach((s) => {
    const g = getGrade(getStudentMarks(s));
    counts[g]++;
  });
  const c = chartColors();

  if (gradeChartInstance) gradeChartInstance.destroy();
  gradeChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["A", "B", "C", "D", "F"],
      datasets: [{
        label: "Students",
        data: [counts.A, counts.B, counts.C, counts.D, counts.F],
        backgroundColor: [c.pineDark, c.gold, "#B78F3C", c.clayLight, c.clay],
        borderRadius: 6,
        maxBarThickness: 56,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { color: c.text, font: { family: "JetBrains Mono" } } },
        y: { beginAtZero: true, ticks: { precision: 0, color: c.text }, grid: { color: c.grid } },
      },
    },
  });
}

function renderDeptChart() {
  const ctx = document.getElementById("deptChart");
  const counts = {};
  DEPARTMENTS.forEach((d) => (counts[d] = 0));
  students.forEach((s) => {
    if (counts[s.department] === undefined) counts[s.department] = 0;
    counts[s.department]++;
  });
  const labels = Object.keys(counts).filter((k) => counts[k] > 0);
  const data = labels.map((l) => counts[l]);
  const c = chartColors();

  if (deptChartInstance) deptChartInstance.destroy();
  deptChartInstance = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: c.palette,
        borderColor: document.documentElement.classList.contains("dark") ? "#1A1611" : "#FFFFFF",
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: c.text, boxWidth: 10, font: { size: 11 } },
        },
      },
    },
  });
}

function subjectAverages() {
  const totals = {};
  SUBJECTS.forEach((s) => (totals[s] = 0));
  students.forEach((st) => {
    SUBJECTS.forEach((s) => (totals[s] += Number(st.subjects[s]) || 0));
  });
  const n = students.length || 1;
  return SUBJECTS.map((s) => (students.length ? totals[s] / n : 0));
}

function renderSubjectChart(canvasId, storeKey) {
  const ctx = document.getElementById(canvasId);
  const data = subjectAverages();
  const c = chartColors();

  // destroy any existing chart bound to this canvas before redrawing
  if (storeKey === "chart1" && subjectChartInstance) {
    subjectChartInstance.destroy();
    subjectChartInstance = null;
  }
  if (storeKey === "chart2" && subjectChartInstance2) {
    subjectChartInstance2.destroy();
    subjectChartInstance2 = null;
  }

  const instance = new Chart(ctx, {
    type: "bar",
    data: {
      labels: SUBJECTS,
      datasets: [{
        label: "Class average",
        data,
        backgroundColor: c.gold,
        borderRadius: 6,
        maxBarThickness: 64,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      plugins: { legend: { display: false } },
      scales: {
        x: { beginAtZero: true, max: 100, ticks: { color: c.text }, grid: { color: c.grid } },
        y: { ticks: { color: c.text, font: { family: "JetBrains Mono", size: 11 } }, grid: { display: false } },
      },
    },
  });

  if (storeKey === "chart1") subjectChartInstance = instance;
  else subjectChartInstance2 = instance;
}

function renderAllCharts() {
  renderGradeChart();
  renderDeptChart();
  renderSubjectChart("subjectChart", "chart1");
  renderSubjectChart("subjectChart2", "chart2");
}

/* ---------------------------------------------------------------------
   RENDER: STUDENTS TABLE
   --------------------------------------------------------------------- */
function renderStudentsTable() {
  const tbody = document.getElementById("studentsTableBody");
  const emptyState = document.getElementById("emptyState");
  const visible = getVisibleStudents();
  const topperId = findTopperId();

  document.getElementById("recordCount").textContent =
    visible.length + (visible.length === 1 ? " record" : " records");

  if (visible.length === 0) {
    tbody.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }
  emptyState.classList.add("hidden");

  let rowsHtml = "";
  for (let i = 0; i < visible.length; i++) {
    const s = visible[i];
    const marks = getStudentMarks(s);
    const grade = getGrade(marks);
    const isTopper = s.id === topperId && students.length > 1;

    rowsHtml += `
      <tr class="${isTopper ? "topper-row" : ""}">
        <td class="font-medium" data-label="Name">
          ${isTopper ? '<span title="Class topper" class="inline-block mr-1.5 text-ledger-400">&#9733;</span>' : ""}
          ${escapeHtml(s.name)}
        </td>
        <td class="font-mono text-xs" data-label="Roll No.">${escapeHtml(s.roll)}</td>
        <td data-label="Department">${escapeHtml(s.department)}</td>
        <td data-label="Semester">${escapeHtml(s.semester)}</td>
        <td class="text-ink-700/70 dark:text-ledger-300/60" data-label="Email">${escapeHtml(s.email)}</td>
        <td class="text-right font-mono" data-label="Marks">${marks.toFixed(1)}</td>
        <td class="text-center" data-label="Grade"><span class="grade-pill grade-${grade}">${grade}</span></td>
        <td data-label="">
          <div class="flex items-center justify-end gap-1">
            <button class="action-icon-btn" data-action="edit" data-id="${s.id}" title="Edit">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5Z"/></svg>
            </button>
            <button class="action-icon-btn danger" data-action="delete" data-id="${s.id}" title="Delete">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0-1 14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L4 6h16Z"/></svg>
            </button>
          </div>
        </td>
      </tr>`;
  }
  tbody.innerHTML = rowsHtml;
}

/* ---------------------------------------------------------------------
   RENDER: SUBJECT-WISE TABLE
   --------------------------------------------------------------------- */
function renderSubjectsTable() {
  const tbody = document.getElementById("subjectsTableBody");
  const topperId = findTopperId();
  let html = "";

  for (let i = 0; i < students.length; i++) {
    const s = students[i];
    const avg = getStudentMarks(s);
    const isTopper = s.id === topperId && students.length > 1;
    html += `
      <tr class="${isTopper ? "topper-row" : ""}">
        <td class="font-medium" data-label="Name">${escapeHtml(s.name)}</td>
        <td class="font-mono text-xs" data-label="Roll No.">${escapeHtml(s.roll)}</td>
        <td class="text-right font-mono" data-label="Programming">${s.subjects.Programming}</td>
        <td class="text-right font-mono" data-label="Database">${s.subjects.Database}</td>
        <td class="text-right font-mono" data-label="Networks">${s.subjects.Networks}</td>
        <td class="text-right font-mono" data-label="Communication">${s.subjects.Communication}</td>
        <td class="text-right font-mono font-semibold" data-label="Average">${avg.toFixed(1)}</td>
      </tr>`;
  }
  tbody.innerHTML = html || `<tr><td colspan="7" class="text-center py-10 text-ink-700/50 dark:text-ledger-300/40">No students yet</td></tr>`;
}

/* ---------------------------------------------------------------------
   FILTER DROPDOWN POPULATION
   --------------------------------------------------------------------- */
function populateDeptFilter() {
  const select = document.getElementById("deptFilter");
  const current = select.value || "all";
  const uniqueDepts = Array.from(new Set(students.map((s) => s.department))).sort();

  let html = `<option value="all">All Departments</option>`;
  uniqueDepts.forEach((d) => {
    html += `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`;
  });
  select.innerHTML = html;
  select.value = uniqueDepts.includes(current) ? current : "all";
  deptFilterValue = select.value;
}

/* ---------------------------------------------------------------------
   MASTER RENDER
   --------------------------------------------------------------------- */
function renderAll() {
  renderStats();
  populateDeptFilter();
  renderStudentsTable();
  renderSubjectsTable();
  renderAllCharts();
}

/* ---------------------------------------------------------------------
   UTIL
   --------------------------------------------------------------------- */
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = String(str);
  return div.innerHTML;
}

function uid() {
  return "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function showToast(message, type) {
  const toast = document.getElementById("toast");
  const msg = document.getElementById("toastMsg");
  const icon = document.getElementById("toastIcon");
  msg.textContent = message;
  icon.className = "w-2 h-2 rounded-full shrink-0 " + (type === "error" ? "bg-clay-500" : "bg-pine-500");
  toast.classList.remove("hidden");
  toast.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toast.classList.add("hidden");
    toast.classList.remove("show");
  }, 2600);
}

/* ---------------------------------------------------------------------
   TABS
   --------------------------------------------------------------------- */
const TAB_META = {
  dashboard: { title: "Dashboard", sub: "Weekend Project — TechTide Summer Internship 2026" },
  students: { title: "Student Records", sub: "Search, filter, sort, and manage every registration" },
  subjects: { title: "Subject-wise Marks", sub: "Per-subject performance feeding the overall average" },
};

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
  document.getElementById("tab-" + tab).classList.remove("hidden");

  document.querySelectorAll(".nav-btn[data-tab]").forEach((btn) => {
    btn.classList.toggle("active-nav", btn.dataset.tab === tab);
  });

  document.getElementById("pageTitle").textContent = TAB_META[tab].title;
  document.getElementById("pageSubtitle").textContent = TAB_META[tab].sub;

  if (tab === "dashboard") renderAllCharts();
  if (tab === "subjects") renderSubjectChart("subjectChart2", "chart2");

  // close mobile sidebar on nav
  if (window.innerWidth < 1024) closeMobileSidebar();
}

/* ---------------------------------------------------------------------
   MODAL: ADD / EDIT STUDENT
   --------------------------------------------------------------------- */
function openAddModal() {
  editingId = null;
  document.getElementById("modalTitle").textContent = "Add Student";
  document.getElementById("submitBtnText").textContent = "Add Student";
  document.getElementById("studentForm").reset();
  document.getElementById("studentId").value = "";
  clearFormErrors();
  updateComputedMarks();
  document.getElementById("studentModal").classList.remove("hidden");
  document.getElementById("studentModal").classList.add("flex");
}

function openEditModal(id) {
  const s = students.find((st) => st.id === id);
  if (!s) return;
  editingId = id;
  document.getElementById("modalTitle").textContent = "Edit Student";
  document.getElementById("submitBtnText").textContent = "Save Changes";
  clearFormErrors();

  document.getElementById("studentId").value = s.id;
  document.getElementById("fullName").value = s.name;
  document.getElementById("rollNumber").value = s.roll;
  document.getElementById("department").value = s.department;
  document.getElementById("semester").value = s.semester;
  document.getElementById("email").value = s.email;
  document.getElementById("subProgramming").value = s.subjects.Programming;
  document.getElementById("subDatabase").value = s.subjects.Database;
  document.getElementById("subNetworks").value = s.subjects.Networks;
  document.getElementById("subCommunication").value = s.subjects.Communication;

  updateComputedMarks();
  document.getElementById("studentModal").classList.remove("hidden");
  document.getElementById("studentModal").classList.add("flex");
}

function closeStudentModal() {
  document.getElementById("studentModal").classList.add("hidden");
  document.getElementById("studentModal").classList.remove("flex");
  editingId = null;
}

function updateComputedMarks() {
  const subjects = readSubjectInputs();
  const avg = calcAverage(subjects);
  const grade = getGrade(avg);
  document.getElementById("computedMarks").textContent = avg.toFixed(1);
  const gradeEl = document.getElementById("computedGrade");
  gradeEl.textContent = "Grade " + grade;
}

function readSubjectInputs() {
  return {
    Programming: document.getElementById("subProgramming").value,
    Database: document.getElementById("subDatabase").value,
    Networks: document.getElementById("subNetworks").value,
    Communication: document.getElementById("subCommunication").value,
  };
}

function clearFormErrors() {
  document.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));
  document.querySelectorAll(".field-input").forEach((el) => el.classList.remove("invalid"));
}

/* ---------------------------------------------------------------------
   VALIDATION
   --------------------------------------------------------------------- */
function setFieldError(fieldId, message) {
  const errorEl = document.querySelector(`[data-error="${fieldId}"]`);
  if (errorEl) errorEl.textContent = message;
  const inputEl = document.getElementById(fieldId);
  if (inputEl) inputEl.classList.add("invalid");
}

function validateForm() {
  clearFormErrors();
  let isValid = true;

  const name = document.getElementById("fullName").value.trim();
  const roll = document.getElementById("rollNumber").value.trim();
  const department = document.getElementById("department").value;
  const semester = document.getElementById("semester").value;
  const email = document.getElementById("email").value.trim();
  const subjects = readSubjectInputs();

  if (name.length < 2) {
    setFieldError("fullName", "Enter the student's full name.");
    isValid = false;
  }

  if (roll.length < 2) {
    setFieldError("rollNumber", "Roll number is required.");
    isValid = false;
  } else {
    const duplicate = students.find(
      (s) => s.roll.toLowerCase() === roll.toLowerCase() && s.id !== editingId
    );
    if (duplicate) {
      setFieldError("rollNumber", "This roll number is already registered.");
      isValid = false;
    }
  }

  if (!department) {
    setFieldError("department", "Select a department.");
    isValid = false;
  }

  if (!semester) {
    setFieldError("semester", "Select a semester.");
    isValid = false;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    setFieldError("email", "Enter a valid email address.");
    isValid = false;
  }

  for (let i = 0; i < SUBJECTS.length; i++) {
    const val = Number(subjects[SUBJECTS[i]]);
    if (subjects[SUBJECTS[i]] === "" || isNaN(val) || val < 0 || val > 100) {
      setFieldError("subjects", "Enter a valid score (0–100) for every subject.");
      isValid = false;
      break;
    }
  }

  return isValid ? { name, roll, department, semester, email, subjects } : null;
}

/* ---------------------------------------------------------------------
   FORM SUBMIT (ADD / EDIT)
   --------------------------------------------------------------------- */
function handleFormSubmit(e) {
  e.preventDefault();
  const data = validateForm();
  if (!data) return;

  const subjectsClean = {};
  SUBJECTS.forEach((s) => (subjectsClean[s] = Number(data.subjects[s])));

  if (editingId) {
    const idx = students.findIndex((s) => s.id === editingId);
    if (idx !== -1) {
      students[idx] = { ...students[idx], ...data, subjects: subjectsClean };
      showToast("Student record updated");
    }
  } else {
    students.push({ id: uid(), ...data, subjects: subjectsClean });
    showToast("Student added to the ledger");
  }

  saveStudents();
  closeStudentModal();
  renderAll();
}

/* ---------------------------------------------------------------------
   DELETE FLOW
   --------------------------------------------------------------------- */
function openDeleteModal(id) {
  const s = students.find((st) => st.id === id);
  if (!s) return;
  deleteTargetId = id;
  document.getElementById("deleteStudentName").textContent = s.name;
  document.getElementById("deleteModal").classList.remove("hidden");
  document.getElementById("deleteModal").classList.add("flex");
}

function closeDeleteModal() {
  document.getElementById("deleteModal").classList.add("hidden");
  document.getElementById("deleteModal").classList.remove("flex");
  deleteTargetId = null;
}

function confirmDelete() {
  if (!deleteTargetId) return;
  students = students.filter((s) => s.id !== deleteTargetId);
  saveStudents();
  closeDeleteModal();
  renderAll();
  showToast("Student record deleted", "error");
}

/* ---------------------------------------------------------------------
   EXPORT JSON
   --------------------------------------------------------------------- */
function exportStudentsJson() {
  const payload = students.map((s) => ({
    ...s,
    marks: Number(getStudentMarks(s).toFixed(1)),
    grade: getGrade(getStudentMarks(s)),
  }));
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "student-records.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast("Records exported as JSON");
}

/* ---------------------------------------------------------------------
   DARK MODE
   --------------------------------------------------------------------- */
function applyTheme(theme) {
  const root = document.documentElement;
  const sun = document.getElementById("sunIcon");
  const moon = document.getElementById("moonIcon");
  const label = document.getElementById("darkModeLabel");

  if (theme === "dark") {
    root.classList.add("dark");
    sun.classList.remove("hidden");
    moon.classList.add("hidden");
    label.textContent = "Light Mode";
  } else {
    root.classList.remove("dark");
    sun.classList.add("hidden");
    moon.classList.remove("hidden");
    label.textContent = "Dark Mode";
  }
  localStorage.setItem(THEME_KEY, theme);
  renderAllCharts(); // re-theme chart text colors
}

function toggleTheme() {
  const isDark = document.documentElement.classList.contains("dark");
  applyTheme(isDark ? "light" : "dark");
}

/* ---------------------------------------------------------------------
   SIDEBAR (collapse / mobile)
   --------------------------------------------------------------------- */
function toggleSidebarCollapse() {
  const sidebar = document.getElementById("sidebar");
  const mainWrap = document.getElementById("mainWrap");
  const icon = document.getElementById("collapseIcon");
  const collapsed = sidebar.classList.toggle("collapsed");
  mainWrap.classList.toggle("collapsed", collapsed);
  icon.style.transform = collapsed ? "rotate(180deg)" : "rotate(0deg)";
}

function openMobileSidebar() {
  document.getElementById("sidebar").classList.remove("-translate-x-full");
  document.getElementById("mobileOverlay").classList.remove("hidden");
}
function closeMobileSidebar() {
  document.getElementById("sidebar").classList.add("-translate-x-full");
  document.getElementById("mobileOverlay").classList.add("hidden");
}

/* ---------------------------------------------------------------------
   EVENT WIRING
   --------------------------------------------------------------------- */
function wireEvents() {
  // tab nav
  document.querySelectorAll(".nav-btn[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  // add student
  document.getElementById("addStudentBtn").addEventListener("click", openAddModal);
  document.getElementById("closeModalBtn").addEventListener("click", closeStudentModal);
  document.getElementById("cancelFormBtn").addEventListener("click", closeStudentModal);
  document.getElementById("modalOverlay").addEventListener("click", closeStudentModal);
  document.getElementById("studentForm").addEventListener("submit", handleFormSubmit);

  // live computed marks
  ["subProgramming", "subDatabase", "subNetworks", "subCommunication"].forEach((id) => {
    document.getElementById(id).addEventListener("input", updateComputedMarks);
  });

  // table row actions (event delegation)
  document.getElementById("studentsTableBody").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === "edit") openEditModal(id);
    if (btn.dataset.action === "delete") openDeleteModal(id);
  });

  // delete modal
  document.getElementById("cancelDeleteBtn").addEventListener("click", closeDeleteModal);
  document.getElementById("deleteOverlay").addEventListener("click", closeDeleteModal);
  document.getElementById("confirmDeleteBtn").addEventListener("click", confirmDelete);

  // search / filter / sort (desktop input + mobile input stay in sync)
  const searchInputs = [document.getElementById("searchInput"), document.getElementById("searchInputMobile")];
  searchInputs.forEach((input) => {
    if (!input) return;
    input.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      searchInputs.forEach((other) => {
        if (other && other !== e.target) other.value = searchQuery;
      });
      renderStudentsTable();
    });
  });

  // mobile search bar toggle
  const mobileSearchBtn = document.getElementById("mobileSearchBtn");
  const mobileSearchBar = document.getElementById("mobileSearchBar");
  if (mobileSearchBtn && mobileSearchBar) {
    mobileSearchBtn.addEventListener("click", () => {
      const isHidden = mobileSearchBar.classList.contains("hidden");
      mobileSearchBar.classList.toggle("hidden");
      if (isHidden) document.getElementById("searchInputMobile").focus();
    });
  }
  document.getElementById("deptFilter").addEventListener("change", (e) => {
    deptFilterValue = e.target.value;
    renderStudentsTable();
  });
  document.getElementById("sortMarks").addEventListener("change", (e) => {
    sortMarksValue = e.target.value;
    renderStudentsTable();
  });

  // export
  document.getElementById("exportBtn").addEventListener("click", exportStudentsJson);

  // dark mode
  document.getElementById("darkModeBtnTop").addEventListener("click", toggleTheme);
  document.getElementById("darkModeBtnSidebar").addEventListener("click", toggleTheme);

  // sidebar
  document.getElementById("collapseBtn").addEventListener("click", toggleSidebarCollapse);
  document.getElementById("menuBtn").addEventListener("click", openMobileSidebar);
  document.getElementById("mobileOverlay").addEventListener("click", closeMobileSidebar);

  // esc closes modals
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeStudentModal();
      closeDeleteModal();
    }
  });

  // logout
  document.getElementById("logoutBtn").addEventListener("click", handleLogout);
  document.getElementById("logoutBtnTop").addEventListener("click", handleLogout);
}

function wireLoginEvents() {
  document.getElementById("loginForm").addEventListener("submit", handleLoginSubmit);
  document.getElementById("togglePasswordBtn").addEventListener("click", togglePasswordVisibility);
}

/* ---------------------------------------------------------------------
   INIT
   --------------------------------------------------------------------- */
let appStarted = false;

function startApp() {
  if (appStarted) {
    // already wired once before (e.g. after a logout/login cycle) — just re-render
    renderAll();
    return;
  }
  appStarted = true;

  const savedTheme = localStorage.getItem(THEME_KEY) || "light";
  const root = document.documentElement;
  if (savedTheme === "dark") root.classList.add("dark");
  document.getElementById("sunIcon").classList.toggle("hidden", savedTheme !== "dark");
  document.getElementById("moonIcon").classList.toggle("hidden", savedTheme === "dark");
  document.getElementById("darkModeLabel").textContent = savedTheme === "dark" ? "Light Mode" : "Dark Mode";

  loadStudents();
  wireEvents();
  currentTab = "dashboard";
  document.getElementById("pageTitle").textContent = TAB_META.dashboard.title;
  document.getElementById("pageSubtitle").textContent = TAB_META.dashboard.sub;
  renderAll();
}

function init() {
  wireLoginEvents();
  if (isLoggedIn()) {
    showAppShell();
    startApp();
  } else {
    showLoginScreen();
  }
}

document.addEventListener("DOMContentLoaded", init);
