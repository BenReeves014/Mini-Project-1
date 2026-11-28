class Course {
  constructor(data = {}) {
    this._id = typeof data.id === "string" && data.id.trim() !== "" ? data.id.trim() : "N/A";
    this._title = typeof data.title === "string" && data.title.trim() !== "" ? data.title.trim() : "Untitled Course";
    this._department = typeof data.department === "string" && data.department.trim() !== "" ? data.department.trim() : "Unknown";
    this._level = typeof data.level === "number" && !isNaN(data.level) ? data.level : null;
    this._credits = typeof data.credits === "number" && !isNaN(data.credits) ? data.credits : null;
    this._instructor = typeof data.instructor === "string" && data.instructor.trim() !== "" ? data.instructor.trim() : "TBA";
    this._description = typeof data.description === "string" && data.description.trim() !== "" ? data.description.trim() : "No description available.";
    this._semester = typeof data.semester === "string" && data.semester.trim() !== "" ? data.semester.trim() : "Unknown";
  }

  get id() { return this._id; }
  get title() { return this._title; }
  get department() { return this._department; }
  get level() { return this._level; }
  get credits() { return this._credits; }
  get instructor() { return this._instructor; }
  get description() { return this._description; }
  get semester() { return this._semester; }

  get semesterSortKey() {
    const seasonOrder = {
      winter: 1,
      spring: 2,
      summer: 3,
      fall: 4
    };

    const parts = this._semester.split(" ");
    if (parts.length !== 2) return null;

    const season = seasonOrder[parts[0].toLowerCase()];
    const year = parseInt(parts[1], 10);

    if (!season || isNaN(year)) return null;
    return year * 10 + season;
  }

  toDetailsHTML() {
    return `
      <h3>${this._id}</h3>
      <p><strong>Title:</strong> ${this._title}</p>
      <p><strong>Department:</strong> ${this._department}</p>
      <p><strong>Level:</strong> ${this._level !== null ? this._level : "N/A"}</p>
      <p><strong>Credits:</strong> ${this._credits !== null ? this._credits : "N/A"}</p>
      <p><strong>Instructor:</strong> ${this._instructor}</p>
      <p><strong>Semester:</strong> ${this._semester}</p>
      <p class="details-description">${this._description}</p>
    `;
  }
}

let allCourses = [];
let selectedCourseId = null;

const fileInput = document.getElementById("fileInput");
const errorMessage = document.getElementById("errorMessage");
const filterDepartment = document.getElementById("filterDepartment");
const filterLevel = document.getElementById("filterLevel");
const filterCredits = document.getElementById("filterCredits");
const filterInstructor = document.getElementById("filterInstructor");
const sortSelect = document.getElementById("sortSelect");
const courseListEl = document.getElementById("courseList");
const courseDetailsEl = document.getElementById("courseDetails");

fileInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();

  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);

      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error("Invalid JSON file format.");
      }

      const validObjects = parsed.filter(
        (item) => item && typeof item === "object" && !Array.isArray(item)
      );
      if (validObjects.length === 0) {
        throw new Error("Invalid JSON file format.");
      }

      hideError();
      allCourses = validObjects.map((item) => new Course(item));
      selectedCourseId = null;

      populateFilterDropdowns(allCourses);
      resetDetailsPanel();
      updateDisplay();
    } catch (error) {
      allCourses = [];
      selectedCourseId = null;
      populateFilterDropdowns([]);
      resetDetailsPanel();
      courseListEl.innerHTML = "";
      showError("Invalid JSON file format.");
    }
  };

  reader.onerror = () => {
    showError("Invalid JSON file format.");
  };

  reader.readAsText(file);
});

function showError(msg) {
  errorMessage.textContent = msg;
  errorMessage.classList.remove("hidden");
}

function hideError() {
  errorMessage.textContent = "";
  errorMessage.classList.add("hidden");
}

function populateFilterDropdowns(courses) {
  const departments = new Set();
  const levels = new Set();
  const credits = new Set();
  const instructors = new Set();

  courses.forEach((course) => {
    if (course.department) departments.add(course.department);
    if (course.level !== null) levels.add(course.level);
    if (course.credits !== null) credits.add(course.credits);
    if (course.instructor) instructors.add(course.instructor);
  });

  fillSelect(filterDepartment, [...departments]);
  fillSelect(filterLevel, [...levels].sort((a, b) => a - b));
  fillSelect(filterCredits, [...credits].sort((a, b) => a - b));
  fillSelect(filterInstructor, [...instructors]);
}

function fillSelect(selectElement, values) {
  selectElement.innerHTML = `<option value="all">All</option>`;
  values.forEach((val) => {
    const option = document.createElement("option");
    option.value = String(val);
    option.textContent = String(val);
    selectElement.appendChild(option);
  });
}

filterDepartment.addEventListener("change", updateDisplay);
filterLevel.addEventListener("change", updateDisplay);
filterCredits.addEventListener("change", updateDisplay);
filterInstructor.addEventListener("change", updateDisplay);
sortSelect.addEventListener("change", updateDisplay);

function updateDisplay() {
  const deptVal = filterDepartment.value;
  const levelVal = filterLevel.value;
  const creditsVal = filterCredits.value;
  const instructorVal = filterInstructor.value;
  const sortVal = sortSelect.value;

  const filtered = allCourses.filter((course) => {
    const matchDept = deptVal === "all" || course.department === deptVal;
    const matchLevel = levelVal === "all" || String(course.level) === levelVal;
    const matchCredits = creditsVal === "all" || String(course.credits) === creditsVal;
    const matchInstructor = instructorVal === "all" || course.instructor === instructorVal;
    return matchDept && matchLevel && matchCredits && matchInstructor;
  });

  const sorted = [...filtered];
  if (sortVal !== "none") {
    sorted.sort((a, b) => compareCourses(a, b, sortVal));
  }

  renderCourseList(sorted);
}

function compareCourses(a, b, sortVal) {
  switch (sortVal) {
    case "id-asc":
      return a.id.localeCompare(b.id);
    case "id-desc":
      return b.id.localeCompare(a.id);
    case "title-asc":
      return a.title.localeCompare(b.title);
    case "title-desc":
      return b.title.localeCompare(a.title);
    case "semester-asc":
    case "semester-desc": {
      const keyA = a.semesterSortKey;
      const keyB = b.semesterSortKey;
      if (keyA === null && keyB === null) return 0;
      if (keyA === null) return 1;
      if (keyB === null) return -1;
      return sortVal === "semester-asc" ? keyA - keyB : keyB - keyA;
    }
    default:
      return 0;
  }
}

function renderCourseList(courses) {
  courseListEl.innerHTML = "";

  courses.forEach((course) => {
    const li = document.createElement("li");
    li.className = "course-item";
    li.textContent = course.id;

    if (course.id === selectedCourseId) {
      li.classList.add("active");
    }

    li.addEventListener("click", () => {
      selectedCourseId = course.id;
      const allItems = document.querySelectorAll(".course-item");
      allItems.forEach((item) => item.classList.remove("active"));
      li.classList.add("active");
      courseDetailsEl.innerHTML = course.toDetailsHTML();
    });

    courseListEl.appendChild(li);
  });
}

function resetDetailsPanel() {
  courseDetailsEl.innerHTML = `<p class="placeholder-text">Select a course to view details.</p>`;
}