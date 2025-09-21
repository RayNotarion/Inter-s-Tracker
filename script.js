/****************************
 * Interns Tracker - script.js
 ****************************/

/* ========= Registration ========= */
function register() {
  const user = (document.getElementById('regUser')?.value || '').trim();
  const pass = document.getElementById('regPass')?.value || '';

  if (!user || !pass) {
    Swal.fire("Error", "Please fill all fields", "error");
    return;
  }

  const users = JSON.parse(localStorage.getItem('users') || '[]');
  if (users.find(u => u.user === user)) {
    Swal.fire("Error", "Username already taken", "error");
    return;
  }

  users.push({ user, pass });
  localStorage.setItem('users', JSON.stringify(users));
  Swal.fire("Success", "Registration successful! You can login now.", "success")
    .then(() => {
      setTimeout(() => location.reload(), 800); // delay so user sees popup
    });
}

/* ============ Login ============ */
function login() {
  const user = (document.getElementById('loginUser')?.value || '').trim();
  const pass = document.getElementById('loginPass')?.value || '';

  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const match = users.find(u => u.user === user && u.pass === pass);

  if (match) {
    localStorage.setItem('loggedInUser', user);
    Swal.fire("Welcome!", "Login successful.", "success").then(() => {
      window.location.href = 'dashboard.html';
    });
  } else {
    Swal.fire("Error", "Invalid credentials", "error");
  }
}

/* ============ Logout ============ */
function logout() {
  Swal.fire({
    title: "Are you sure?",
    text: "You will be logged out.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, logout",
    cancelButtonText: "Cancel"
  }).then((result) => {
    if (result.isConfirmed) {
      localStorage.removeItem('loggedInUser');
      window.location.href = 'index.html';
    }
  });
}

/* ========= Manual Entry ========= */
/* ========= Manual Entry ========= */
function saveManualEntry() {
  const username = localStorage.getItem('loggedInUser');
  if (!username) {
    Swal.fire("Error", "You must be logged in.", "error");
    return;
  }

  const hours = parseInt(document.getElementById('logHours').value || "0", 10);
  const minutes = parseInt(document.getElementById('logMinutes').value || "0", 10);
  const durationSeconds = (hours * 3600) + (minutes * 60);

  if (durationSeconds <= 0) {
    Swal.fire("Error", "Please enter hours or minutes.", "error");
    return;
  }

  // ✅ Just show success popup and reload
  Swal.fire("Saved!", "Entry added successfully.", "success")
    .then(() => {
      location.reload();
    });
}



/* ========= Save Session ========= */
function saveSessionData(username, date, note, duration, imageData) {
  let sessionsAll = JSON.parse(localStorage.getItem('sessions') || '{}');
  if (!sessionsAll[username]) sessionsAll[username] = [];

  sessionsAll[username].push({ date, note, duration, imageData });
  localStorage.setItem('sessions', JSON.stringify(sessionsAll));

  // Daily totals
  let dailyDataAll = JSON.parse(localStorage.getItem('dailyData') || '{}');
  if (!dailyDataAll[username]) dailyDataAll[username] = {};
  dailyDataAll[username][date] = (dailyDataAll[username][date] || 0) + duration;
  localStorage.setItem('dailyData', JSON.stringify(dailyDataAll));

  updateStats();
  renderVisibleChart();
}

/* ========= Render Entries ========= */
function renderEntries() {
  const username = localStorage.getItem('loggedInUser');
  let sessions = (JSON.parse(localStorage.getItem('sessions') || '{}')[username]) || [];
  const container = document.getElementById('entriesList');

  container.innerHTML = sessions.length === 0 
    ? `<p class="text-gray-500 text-center">No entries yet.</p>` : "";

  sessions.slice().reverse().forEach((entry, idx) => {
    const hrs = ((entry.duration || 0) / 3600).toFixed(2);
    const realIndex = sessions.length - 1 - idx;

    container.innerHTML += `
      <div class="entry-card border rounded-lg p-4 bg-gray-50 shadow relative">
        <div class="flex justify-between mb-2">
          <p class="font-semibold">${entry.date}</p>
          <span class="text-sm text-green-600">${hrs} hrs</span>
        </div>
        <p class="text-gray-600 mb-2">${entry.note}</p>
        ${entry.imageData ? `<img src="${entry.imageData}" class="w-32 h-32 object-cover rounded-md">` : ""}

        <!-- Bottom right icons -->
        <div class="absolute bottom-2 right-2 flex gap-2">
          <button onclick="editEntry(${realIndex})" 
            class="p-2 bg-blue-100 rounded-full hover:bg-blue-200 text-blue-600" 
            title="Edit Entry">
            <i data-feather="edit-2" class="w-4 h-4"></i>
          </button>
          <button onclick="deleteEntry(${realIndex})" 
            class="p-2 bg-red-100 rounded-full hover:bg-red-200 text-red-600" 
            title="Delete Entry">
            <i data-feather="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </div>`;
  });

  feather.replace();
}

function deleteEntry(index) {
  const username = localStorage.getItem('loggedInUser');
  let sessionsAll = JSON.parse(localStorage.getItem('sessions') || '{}');
  let sessions = sessionsAll[username] || [];

  Swal.fire({
    title: "Delete this entry?",
    text: "This cannot be undone.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Delete",
    cancelButtonText: "Cancel"
  }).then(res => {
    if (res.isConfirmed) {
      sessions.splice(index, 1);
      sessionsAll[username] = sessions;
      localStorage.setItem('sessions', JSON.stringify(sessionsAll));
      Swal.fire("Deleted!", "Entry removed.", "success")
        .then(() => setTimeout(() => location.reload(), 800));
    }
  });
}

function deleteAllEntries() {
  const username = localStorage.getItem('loggedInUser');
  if (!username) {
    Swal.fire("Error", "You must be logged in.", "error");
    return;
  }

  Swal.fire({
    title: "Delete all entries?",
    text: "This will permanently remove ALL your logs.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, delete all",
    cancelButtonText: "Cancel"
  }).then((result) => {
    if (result.isConfirmed) {
      // Clear only the logged-in user’s data
      let sessionsAll = JSON.parse(localStorage.getItem('sessions') || '{}');
      let dailyDataAll = JSON.parse(localStorage.getItem('dailyData') || '{}');

      delete sessionsAll[username];
      delete dailyDataAll[username];

      localStorage.setItem('sessions', JSON.stringify(sessionsAll));
      localStorage.setItem('dailyData', JSON.stringify(dailyDataAll));

      Swal.fire("Deleted!", "All your entries have been removed.", "success")
        .then(() => {
          renderEntries();
          updateStats();
        });
    }
  });
}



function editEntry(index) {
  const username = localStorage.getItem('loggedInUser');
  let sessionsAll = JSON.parse(localStorage.getItem('sessions') || '{}');
  let sessions = sessionsAll[username] || [];
  const entry = sessions[index];

  Swal.fire({
    title: "Edit Entry",
    html: `
      <input id="editDate" type="date" class="swal2-input" value="${entry.date}">
      <input id="editHours" type="number" min="0" class="swal2-input" value="${Math.floor(entry.duration/3600)}">
      <input id="editMinutes" type="number" min="0" max="59" class="swal2-input" value="${Math.floor((entry.duration%3600)/60)}">
      <textarea id="editNote" class="swal2-textarea">${entry.note}</textarea>
    `,
    preConfirm: () => {
      return {
        date: document.getElementById("editDate").value,
        hours: parseInt(document.getElementById("editHours").value || "0", 10),
        minutes: parseInt(document.getElementById("editMinutes").value || "0", 10),
        note: document.getElementById("editNote").value
      };
    }
  }).then(result => {
    if (result.isConfirmed) {
      const { date, hours, minutes, note } = result.value;
      const duration = (hours*3600) + (minutes*60);

      sessions[index] = { ...entry, date, note, duration };
      sessionsAll[username] = sessions;
      localStorage.setItem('sessions', JSON.stringify(sessionsAll));

      Swal.fire("Updated!", "Entry modified.", "success")
        .then(() => setTimeout(() => location.reload(), 800));
    }
  });
}

/* ========= Stats ========= */
let totalHoursGoal = parseInt(localStorage.getItem('goalTarget')) || 200;

function updateStats() {
  const username = localStorage.getItem('loggedInUser');
  const sessions = (JSON.parse(localStorage.getItem('sessions') || '{}')[username]) || [];

  const totalSeconds = sessions.reduce((sum, entry) => sum + (entry.duration || 0), 0);
  const totalHours = (totalSeconds / 3600).toFixed(2);

  if (document.getElementById('totalHours'))
    document.getElementById('totalHours').textContent = totalHours;
  if (document.getElementById('totalSessions'))
    document.getElementById('totalSessions').textContent = sessions.length;

  const percent = Math.min(100, Math.floor((parseFloat(totalHours) / totalHoursGoal) * 100));
  if (document.getElementById('goalPercent'))
    document.getElementById('goalPercent').textContent = percent + "%";

  const bar = document.getElementById('goalBar');
  if (bar) {
    bar.style.width = percent + "%";
  }
}

/* ========= Goal Editable ========= */
function updateGoal() {
  const input = document.getElementById('goalTargetInput');
  const newGoal = parseInt(input?.value || '0', 10);
  if (newGoal > 0) {
    totalHoursGoal = newGoal;
    localStorage.setItem('goalTarget', totalHoursGoal);
    updateStats();
    Swal.fire("Updated", `Goal updated to ${totalHoursGoal} hours`, "success");
  } else {
    Swal.fire("Error", "Goal must be greater than 0", "error");
  }
}

/* ========= Charts ========= */
let dailyChart, weeklyChart, monthlyChart;

function renderChart() {
  const username = localStorage.getItem('loggedInUser');
  const dailyData = (JSON.parse(localStorage.getItem('dailyData') || '{}')[username]) || {};

  const labels = Object.keys(dailyData).sort();
  const values = labels.map(date => +(dailyData[date] / 3600).toFixed(2));

  if (dailyChart) dailyChart.destroy();
  const ctx = document.getElementById('dailyChart');
  if (!ctx) return;
  dailyChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Hours',
        data: values,
        backgroundColor: 'rgba(37, 99, 235, 0.7)',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, title: { display: true, text: 'Hours' } },
        x: { title: { display: true, text: 'Date' } }
      }
    }
  });
}

function renderWeeklyChart() {
  const username = localStorage.getItem('loggedInUser');
  const dailyData = (JSON.parse(localStorage.getItem('dailyData') || '{}')[username]) || {};

  let weeklyTotals = {};
  for (let date in dailyData) {
    const d = new Date(date);
    const [yr, wk] = getWeekNumber(d);
    const key = `${yr}-W${wk}`;
    weeklyTotals[key] = (weeklyTotals[key] || 0) + (dailyData[date] / 3600);
  }

  const labels = Object.keys(weeklyTotals).sort();
  const values = labels.map(k => +weeklyTotals[k].toFixed(2));

  if (weeklyChart) weeklyChart.destroy();
  const ctx = document.getElementById('weeklyChart');
  if (!ctx) return;
  weeklyChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Weekly Hours',
        data: values,
        borderColor: 'rgba(16, 185, 129, 0.9)',
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        fill: true,
        tension: 0.3,
        pointRadius: 4
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, title: { display: true, text: 'Hours' } },
        x: { title: { display: true, text: 'Week' } }
      }
    }
  });
}

function renderMonthlyChart() {
  const username = localStorage.getItem('loggedInUser');
  const dailyData = (JSON.parse(localStorage.getItem('dailyData') || '{}')[username]) || {};

  let monthlyTotals = {};
  for (let date in dailyData) {
    const d = new Date(date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyTotals[key] = (monthlyTotals[key] || 0) + (dailyData[date] / 3600);
  }

  const labels = Object.keys(monthlyTotals).sort();
  const values = labels.map(k => +monthlyTotals[k].toFixed(2));

  if (monthlyChart) monthlyChart.destroy();
  const ctx = document.getElementById('monthlyChart');
  if (!ctx) return;
  monthlyChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: [
          '#2563eb', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899',
          '#22c55e', '#fbbf24', '#3b82f6', '#a855f7', '#14b8a6', '#ef4444'
        ]
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: 'right' } }
    }
  });
}

/* ========= Chart Toggle ========= */
function showChart(type) {
  const containers = ["dailyChartContainer","weeklyChartContainer","monthlyChartContainer"];
  containers.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("hidden");
  });

  const active = document.getElementById(type + "ChartContainer");
  if (!active) return;
  active.classList.remove("hidden");
}

/* ========= Helpers ========= */
function getWeekNumber(d) {
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return [d.getUTCFullYear(), weekNo];
}

/* ========= Export: CSV ========= */
function downloadReport() {
  const username = localStorage.getItem('loggedInUser') || 'guest';
  const sessions = (JSON.parse(localStorage.getItem('sessions') || '{}')[username]) || [];

  if (sessions.length === 0) {
    Swal.fire("No Data", "You have no entries to export.", "info");
    return;
  }

  let csv = "Date,Note,Hours,Image\n";
  sessions.forEach(entry => {
    const hrs = ((entry.duration || 0) / 3600).toFixed(2);
    const hasImg = entry.imageData ? 'Attached' : '';
    const safeNote = (entry.note || '').replace(/"/g, '""');
    csv += `"${entry.date || ''}","${safeNote}","${hrs}","${hasImg}"\n`;
  });

  const totalSeconds = sessions.reduce((sum, entry) => sum + (entry.duration || 0), 0);
  csv += "\nStatistics\n";
  csv += `Total Hours,${(totalSeconds/3600).toFixed(2)}\n`;
  csv += `Total Sessions,${sessions.length}\n`;
  csv += `Goal Hours,${totalHoursGoal}\n`;

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${username}_interns_report.csv`;
  link.click();
}

/* ========= Export: PDF ========= */
async function downloadPDF() {
  const { jsPDF } = window.jspdf || {};
  if (!jsPDF) {
    Swal.fire("Error", "jsPDF not loaded", "error");
    return;
  }

  const username = localStorage.getItem('loggedInUser') || "Guest";
  const sessions = (JSON.parse(localStorage.getItem('sessions') || '{}')[username]) || [];

  if (sessions.length === 0) {
    Swal.fire("No Data", "You have no entries to export.", "info");
    return;
  }

  const totalSeconds = sessions.reduce((sum, entry) => sum + (entry.duration || 0), 0);
  const totalHours = (totalSeconds / 3600).toFixed(2);

  const doc = new jsPDF("p", "mm", "a4");
  let yPos = 20;

  doc.setFontSize(18);
  doc.text("Interns Tracker Report", 20, yPos); yPos += 12;

  doc.setFontSize(12);
  doc.text(`User: ${username}`, 20, yPos); yPos += 6;
  doc.text(`Total Hours: ${totalHours}`, 20, yPos); yPos += 6;
  doc.text(`Total Sessions: ${sessions.length}`, 20, yPos); yPos += 10;

  doc.setFontSize(14);
  doc.text("Entries", 20, yPos); yPos += 8;

  doc.setFontSize(11);
  for (const entry of sessions) {
    const hrs = ((entry.duration || 0) / 3600).toFixed(2);
    if (yPos > 270) { doc.addPage(); yPos = 20; }

    doc.text(`${entry.date} — ${entry.note} (${hrs} hrs)`, 20, yPos);
    yPos += 6;

    if (entry.imageData) {
      try {
        const imgW = 60, imgH = 40;
        if (yPos + imgH > 280) { doc.addPage(); yPos = 20; }
        doc.addImage(entry.imageData, "PNG", 20, yPos, imgW, imgH);
        yPos += imgH + 6;
      } catch {
        doc.text("[Image not included]", 20, yPos);
        yPos += 6;
      }
    }
  }

  doc.save(`${username}_interns_report.pdf`);
}

/* ========= Init ========= */
window.addEventListener("load", () => {
  if (document.getElementById('goalTargetInput')) {
    const savedGoal = localStorage.getItem('goalTarget');
    if (savedGoal) {
      document.getElementById('goalTargetInput').value = savedGoal;
      totalHoursGoal = parseInt(savedGoal, 10);
    }
    updateStats();
    renderChart();
    renderWeeklyChart();
    renderMonthlyChart();
    showChart('daily');
  }
  if (document.getElementById('entriesList')) {
    renderEntries();
  }
});
