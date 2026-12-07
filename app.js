/* Aplikasi Nilai Siswa SMP — logika aplikasi, tanpa dependensi.
 * Data siswa dan nilai disimpan di localStorage browser ini saja.
 * Fungsi utama: kelola siswa, input nilai, rekap otomatis, ekspor CSV.
 */
"use strict";

var SUBJECTS = [
  "Matematika",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "IPA",
  "IPS",
  "PAI (Pendidikan Agama Islam)",
  "PKN (Pendidikan Pancasila)",
  "Informatika",
  "Seni Budaya",
  "PJOK",
  "Prakarya",
  "Bahasa Daerah"
];

var KKM = 75;

var STORAGE_KEYS = {
  students: "aplikasi-nilai-smp:siswa",
  grades: "aplikasi-nilai-smp:nilai",
  initialized: "aplikasi-nilai-smp:initialized"
};

/* Data contoh: 3 siswa dengan beberapa nilai, ditandai sample: true
 * supaya jelas ini contoh dan bisa dibedakan dari data asli. */
var SAMPLE_STUDENTS = [
  { id: "contoh-1", nis: "1001", name: "Andini Pratiwi", className: "7A",
    gender: "Perempuan", sample: true },
  { id: "contoh-2", nis: "1002", name: "Bagas Saputra", className: "8B",
    gender: "Laki-laki", sample: true },
  { id: "contoh-3", nis: "1003", name: "Citra Lestari", className: "9A",
    gender: "Perempuan", sample: true }
];

var SAMPLE_GRADES = [
  { id: "contoh-n1", studentId: "contoh-1", subject: "Matematika",
    type: "UH", score: 88 },
  { id: "contoh-n2", studentId: "contoh-1", subject: "Bahasa Indonesia",
    type: "Tugas", score: 92 },
  { id: "contoh-n3", studentId: "contoh-1", subject: "IPA",
    type: "UTS", score: 79 },
  { id: "contoh-n4", studentId: "contoh-2", subject: "Matematika",
    type: "UH", score: 64 },
  { id: "contoh-n5", studentId: "contoh-2", subject: "Bahasa Inggris",
    type: "Tugas", score: 73 },
  { id: "contoh-n6", studentId: "contoh-2", subject: "PJOK",
    type: "Tugas", score: 90 },
  { id: "contoh-n7", studentId: "contoh-3", subject: "IPS",
    type: "UTS", score: 85 },
  { id: "contoh-n8", studentId: "contoh-3", subject: "PAI (Pendidikan Agama Islam)",
    type: "UAS", score: 95 },
  { id: "contoh-n9", studentId: "contoh-3", subject: "Matematika",
    type: "UAS", score: 81 }
];

var students = [];
var grades = [];
var editingStudentId = null;
var editingGradeId = null;

function loadData() {
  var initialized = localStorage.getItem(STORAGE_KEYS.initialized);
  if (!initialized) {
    students = SAMPLE_STUDENTS.slice();
    grades = SAMPLE_GRADES.slice();
    saveData();
    localStorage.setItem(STORAGE_KEYS.initialized, "1");
    return;
  }
  try {
    students = JSON.parse(localStorage.getItem(STORAGE_KEYS.students)) || [];
    grades = JSON.parse(localStorage.getItem(STORAGE_KEYS.grades)) || [];
  } catch (e) {
    students = [];
    grades = [];
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(students));
  localStorage.setItem(STORAGE_KEYS.grades, JSON.stringify(grades));
}

function makeId(prefix) {
  return prefix + "-" + Date.now().toString(36) + "-" +
    Math.floor(Math.random() * 100000).toString(36);
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function classOptions() {
  var options = [];
  [7, 8, 9].forEach(function (grade) {
    ["A", "B", "C", "D", "E"].forEach(function (letter) {
      options.push(grade + letter);
    });
  });
  return options;
}

function fillSelect(select, values, firstLabel) {
  var html = "";
  if (firstLabel) {
    html += '<option value="">' + escapeHtml(firstLabel) + "</option>";
  }
  values.forEach(function (value) {
    html += '<option value="' + escapeHtml(value) + '">' +
      escapeHtml(value) + "</option>";
  });
  select.innerHTML = html;
}

function predicate(average) {
  if (average >= 90) return "A";
  if (average >= 80) return "B";
  if (average >= 70) return "C";
  return "D";
}

function statusTag(average) {
  if (average >= KKM) {
    return '<span class="tag tag-ok">Tuntas</span>';
  }
  return '<span class="tag tag-bad">Belum Tuntas</span>';
}

function formatScore(value) {
  return (Math.round(value * 10) / 10).toString().replace(".", ",");
}

function findStudent(id) {
  for (var i = 0; i < students.length; i++) {
    if (students[i].id === id) return students[i];
  }
  return null;
}

function renderStudentOptions() {
  var select = document.getElementById("gradeStudent");
  var current = select.value;
  if (students.length === 0) {
    select.innerHTML = '<option value="">— belum ada siswa —</option>';
    return;
  }
  select.innerHTML = students.map(function (student) {
    return '<option value="' + escapeHtml(student.id) + '">' +
      escapeHtml(student.name) + " (" + escapeHtml(student.className) +
      ")</option>";
  }).join("");
  if (findStudent(current)) select.value = current;
}

function renderStudents() {
  var query = document.getElementById("studentSearch").value
    .trim().toLowerCase();
  var classFilter = document.getElementById("studentClassFilter").value;
  var rows = students.filter(function (student) {
    var matchesQuery = !query ||
      student.name.toLowerCase().indexOf(query) !== -1 ||
      student.nis.toLowerCase().indexOf(query) !== -1;
    var matchesClass = !classFilter || student.className === classFilter;
    return matchesQuery && matchesClass;
  });
  var body = document.getElementById("studentTableBody");
  body.innerHTML = rows.map(function (student) {
    return "<tr>" +
      "<td>" + escapeHtml(student.nis) + "</td>" +
      "<td>" + escapeHtml(student.name) + "</td>" +
      "<td>" + escapeHtml(student.className) + "</td>" +
      "<td>" + escapeHtml(student.gender) + "</td>" +
      "<td>" + (student.sample
        ? '<span class="tag tag-sample">Contoh</span>' : "Data asli") + "</td>" +
      "<td>" +
      '<button type="button" class="btn btn-small" data-edit-student="' +
        escapeHtml(student.id) + '">Edit</button>' +
      '<button type="button" class="btn btn-small" data-delete-student="' +
        escapeHtml(student.id) + '">Hapus</button>' +
      "</td></tr>";
  }).join("");
  document.getElementById("studentEmpty").hidden = rows.length > 0;
}

function renderGrades() {
  var query = document.getElementById("gradeSearch").value
    .trim().toLowerCase();
  var subjectFilter = document.getElementById("gradeSubjectFilter").value;
  var classFilter = document.getElementById("gradeClassFilter").value;
  var rows = grades.filter(function (grade) {
    var student = findStudent(grade.studentId);
    if (!student) return false;
    var matchesQuery = !query ||
      student.name.toLowerCase().indexOf(query) !== -1;
    var matchesSubject = !subjectFilter || grade.subject === subjectFilter;
    var matchesClass = !classFilter || student.className === classFilter;
    return matchesQuery && matchesSubject && matchesClass;
  });
  var body = document.getElementById("gradeTableBody");
  body.innerHTML = rows.map(function (grade) {
    var student = findStudent(grade.studentId);
    return "<tr>" +
      "<td>" + escapeHtml(student.name) + "</td>" +
      "<td>" + escapeHtml(student.className) + "</td>" +
      "<td>" + escapeHtml(grade.subject) + "</td>" +
      "<td>" + escapeHtml(grade.type) + "</td>" +
      "<td>" + formatScore(grade.score) + "</td>" +
      "<td>" +
      '<button type="button" class="btn btn-small" data-edit-grade="' +
        escapeHtml(grade.id) + '">Edit</button>' +
      '<button type="button" class="btn btn-small" data-delete-grade="' +
        escapeHtml(grade.id) + '">Hapus</button>' +
      "</td></tr>";
  }).join("");
  document.getElementById("gradeEmpty").hidden = rows.length > 0;
}

function averageOf(list) {
  var total = list.reduce(function (sum, grade) { return sum + grade.score; }, 0);
  return total / list.length;
}

function renderSummary() {
  var summaryBody = document.getElementById("summaryTableBody");
  var subjectBody = document.getElementById("subjectSummaryTableBody");
  var summaryRows = [];
  var subjectRows = [];

  students.forEach(function (student) {
    var own = grades.filter(function (grade) {
      return grade.studentId === student.id;
    });
    if (own.length === 0) return;
    var overall = averageOf(own);
    summaryRows.push("<tr>" +
      "<td>" + escapeHtml(student.name) + "</td>" +
      "<td>" + escapeHtml(student.className) + "</td>" +
      "<td>" + own.length + "</td>" +
      "<td>" + formatScore(overall) + "</td>" +
      '<td><span class="tag tag-grade">' + predicate(overall) + "</span></td>" +
      "<td>" + statusTag(overall) + "</td></tr>");

    SUBJECTS.forEach(function (subject) {
      var perSubject = own.filter(function (grade) {
        return grade.subject === subject;
      });
      if (perSubject.length === 0) return;
      var avg = averageOf(perSubject);
      subjectRows.push("<tr>" +
        "<td>" + escapeHtml(student.name) + "</td>" +
        "<td>" + escapeHtml(subject) + "</td>" +
        "<td>" + perSubject.length + "</td>" +
        "<td>" + formatScore(avg) + "</td>" +
        '<td><span class="tag tag-grade">' + predicate(avg) + "</span></td>" +
        "<td>" + statusTag(avg) + "</td></tr>");
    });
  });

  summaryBody.innerHTML = summaryRows.join("");
  subjectBody.innerHTML = subjectRows.join("");
  document.getElementById("summaryEmpty").hidden = summaryRows.length > 0;
  document.getElementById("subjectSummaryEmpty").hidden =
    subjectRows.length > 0;
  var hasSample = students.some(function (s) { return s.sample; });
  document.getElementById("sampleNotice").hidden = !hasSample;
}

function renderAll() {
  renderStudentOptions();
  renderStudents();
  renderGrades();
  renderSummary();
}

function resetStudentForm() {
  editingStudentId = null;
  document.getElementById("studentForm").reset();
  document.getElementById("studentSubmit").textContent = "Tambah Siswa";
  document.getElementById("studentCancelEdit").hidden = true;
}

function resetGradeForm() {
  editingGradeId = null;
  document.getElementById("gradeForm").reset();
  document.getElementById("gradeSubmit").textContent = "Tambah Nilai";
  document.getElementById("gradeCancelEdit").hidden = true;
}

function onStudentSubmit(event) {
  event.preventDefault();
  var nis = document.getElementById("studentNis").value.trim();
  var name = document.getElementById("studentName").value.trim();
  var className = document.getElementById("studentClass").value;
  var gender = document.getElementById("studentGender").value;
  if (!nis || !name || !className) return;

  var duplicate = students.some(function (student) {
    return student.nis === nis && student.id !== editingStudentId;
  });
  if (duplicate) {
    alert("NIS " + nis + " sudah dipakai siswa lain.");
    return;
  }

  if (editingStudentId) {
    var existing = findStudent(editingStudentId);
    if (existing) {
      existing.nis = nis;
      existing.name = name;
      existing.className = className;
      existing.gender = gender;
    }
  } else {
    students.push({
      id: makeId("siswa"), nis: nis, name: name,
      className: className, gender: gender, sample: false
    });
  }
  saveData();
  resetStudentForm();
  renderAll();
}

function onGradeSubmit(event) {
  event.preventDefault();
  var studentId = document.getElementById("gradeStudent").value;
  var subject = document.getElementById("gradeSubject").value;
  var type = document.getElementById("gradeType").value;
  var score = parseFloat(document.getElementById("gradeScore").value);
  if (!findStudent(studentId) || !subject) return;
  if (isNaN(score) || score < 0 || score > 100) {
    alert("Nilai harus berupa angka 0–100.");
    return;
  }

  if (editingGradeId) {
    for (var i = 0; i < grades.length; i++) {
      if (grades[i].id === editingGradeId) {
        grades[i].studentId = studentId;
        grades[i].subject = subject;
        grades[i].type = type;
        grades[i].score = score;
      }
    }
  } else {
    grades.push({
      id: makeId("nilai"), studentId: studentId,
      subject: subject, type: type, score: score
    });
  }
  saveData();
  resetGradeForm();
  renderAll();
}

function onTableClick(event) {
  var target = event.target;
  var editStudentId = target.getAttribute("data-edit-student");
  var deleteStudentId = target.getAttribute("data-delete-student");
  var editGradeId = target.getAttribute("data-edit-grade");
  var deleteGradeId = target.getAttribute("data-delete-grade");

  if (editStudentId) {
    var student = findStudent(editStudentId);
    if (!student) return;
    editingStudentId = student.id;
    document.getElementById("studentNis").value = student.nis;
    document.getElementById("studentName").value = student.name;
    document.getElementById("studentClass").value = student.className;
    document.getElementById("studentGender").value = student.gender;
    document.getElementById("studentSubmit").textContent = "Simpan Perubahan";
    document.getElementById("studentCancelEdit").hidden = false;
    document.getElementById("studentNis").focus();
  }
  if (deleteStudentId) {
    var victim = findStudent(deleteStudentId);
    if (!victim) return;
    if (!confirm("Hapus siswa " + victim.name +
      "? Semua nilainya juga ikut terhapus.")) return;
    students = students.filter(function (s) { return s.id !== deleteStudentId; });
    grades = grades.filter(function (g) { return g.studentId !== deleteStudentId; });
    if (editingStudentId === deleteStudentId) resetStudentForm();
    saveData();
    renderAll();
  }
  if (editGradeId) {
    var grade = null;
    grades.forEach(function (g) { if (g.id === editGradeId) grade = g; });
    if (!grade) return;
    editingGradeId = grade.id;
    document.getElementById("gradeStudent").value = grade.studentId;
    document.getElementById("gradeSubject").value = grade.subject;
    document.getElementById("gradeType").value = grade.type;
    document.getElementById("gradeScore").value = grade.score;
    document.getElementById("gradeSubmit").textContent = "Simpan Perubahan";
    document.getElementById("gradeCancelEdit").hidden = false;
    document.getElementById("gradeScore").focus();
  }
  if (deleteGradeId) {
    if (!confirm("Hapus nilai ini?")) return;
    grades = grades.filter(function (g) { return g.id !== deleteGradeId; });
    if (editingGradeId === deleteGradeId) resetGradeForm();
    saveData();
    renderAll();
  }
}

function csvCell(value) {
  var text = String(value);
  if (/[",\n]/.test(text)) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

function exportCsv() {
  if (grades.length === 0) {
    alert("Belum ada data nilai untuk diekspor.");
    return;
  }
  var lines = [["NIS", "Nama", "Kelas", "Mata Pelajaran",
    "Jenis Penilaian", "Nilai"].join(",")];
  grades.forEach(function (grade) {
    var student = findStudent(grade.studentId);
    if (!student) return;
    lines.push([
      csvCell(student.nis), csvCell(student.name),
      csvCell(student.className), csvCell(grade.subject),
      csvCell(grade.type), grade.score
    ].join(","));
  });
  var blob = new Blob(["\ufeff" + lines.join("\n")],
    { type: "text/csv;charset=utf-8" });
  var link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "data-nilai-smp.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

function clearAll() {
  if (!confirm("Hapus SEMUA data siswa dan nilai yang tersimpan " +
    "di browser ini? Tindakan ini tidak bisa dibatalkan.")) return;
  students = [];
  grades = [];
  saveData();
  localStorage.setItem(STORAGE_KEYS.initialized, "1");
  resetStudentForm();
  resetGradeForm();
  renderAll();
}

function init() {
  fillSelect(document.getElementById("studentClass"), classOptions());
  fillSelect(document.getElementById("studentClassFilter"),
    classOptions(), "Semua Kelas");
  fillSelect(document.getElementById("gradeClassFilter"),
    classOptions(), "Semua Kelas");
  fillSelect(document.getElementById("gradeSubject"), SUBJECTS);
  fillSelect(document.getElementById("gradeSubjectFilter"),
    SUBJECTS, "Semua Mata Pelajaran");

  loadData();
  renderAll();

  document.getElementById("studentForm")
    .addEventListener("submit", onStudentSubmit);
  document.getElementById("gradeForm")
    .addEventListener("submit", onGradeSubmit);
  document.getElementById("studentCancelEdit")
    .addEventListener("click", resetStudentForm);
  document.getElementById("gradeCancelEdit")
    .addEventListener("click", resetGradeForm);
  document.addEventListener("click", onTableClick);

  ["studentSearch", "studentClassFilter", "gradeSearch",
    "gradeSubjectFilter", "gradeClassFilter"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", renderAll);
    document.getElementById(id).addEventListener("change", renderAll);
  });

  document.getElementById("exportCsv").addEventListener("click", exportCsv);
  document.getElementById("clearAll").addEventListener("click", clearAll);
}

document.addEventListener("DOMContentLoaded", init);
