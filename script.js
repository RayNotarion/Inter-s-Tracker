// script.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-app.js";
import { getDatabase, ref, set, get, update, push, remove } from "https://www.gstatic.com/firebasejs/12.4.0/firebase-database.js";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBJRXVMCmctwNz7NUcryhEqID5b62mU-XQ",
  authDomain: "intern-tracker-ddcc6.firebaseapp.com",
  databaseURL: "https://intern-tracker-ddcc6-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "intern-tracker-ddcc6",
  storageBucket: "intern-tracker-ddcc6.firebasestorage.app",
  messagingSenderId: "933618712763",
  appId: "1:933618712763:web:bafa3c3eb3b6a047a2699e",
  measurementId: "G-6ELT3KK65X"
};

// ====== Initialize Firebase ======
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

/* ========= Registration ========= */
window.register = async function () {
  const user = (document.getElementById('regUser')?.value || '').trim();
  const pass = document.getElementById('regPass')?.value || '';
  const confirm = document.getElementById('regConfirm')?.value || '';

  if (!user || !pass || !confirm) {
    Swal.fire("Error", "Please fill all fields", "error");
    return;
  }

  if (pass !== confirm) {
    Swal.fire("Error", "Passwords do not match", "error");
    return;
  }

  const userRef = ref(db, 'users/' + user);
  const snapshot = await get(userRef);
  if (snapshot.exists()) {
    Swal.fire("Error", "Username already taken", "error");
    return;
  }

  await set(userRef, { username: user, password: pass });
  Swal.fire("Success", "Account created! You can now login.", "success")
    .then(() => window.location.href = "login.html");
};

/* ========= Login ========= */
window.login = async function () {
  const user = (document.getElementById('loginUser')?.value || '').trim();
  const pass = document.getElementById('loginPass')?.value || '';

  if (!user || !pass) {
    Swal.fire("Error", "Please fill all fields", "error");
    return;
  }

  const userRef = ref(db, 'users/' + user);
  const snapshot = await get(userRef);
  if (!snapshot.exists()) {
    Swal.fire("Error", "User not found", "error");
    return;
  }

  const data = snapshot.val();
  if (data.password === pass) {
    localStorage.setItem('loggedInUser', user);
    Swal.fire("Welcome!", "Login successful.", "success")
      .then(() => window.location.href = "dashboard.html");
  } else {
    Swal.fire("Error", "Invalid credentials", "error");
  }
};

/* ========= Logout ========= */
window.logout = function () {
  Swal.fire({
    title: "Logout?",
    text: "You will be logged out.",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Yes, logout"
  }).then(res => {
    if (res.isConfirmed) {
      localStorage.removeItem('loggedInUser');
      window.location.href = "index.html";
    }
  });
};

/* ========= Manual Entry ========= */
window.saveManualEntry = function () {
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

  const note = document.getElementById('logNote').value || "No notes";
  const imageFile = document.getElementById('logImage').files[0];
  const dateInput = document.getElementById('logDate');
  const date = dateInput && dateInput.value ? dateInput.value : new Date().toISOString().split('T')[0];

  if (imageFile) {
    const reader = new FileReader();
    reader.onloadend = () => {
      saveSessionData(username, date, note, durationSeconds, reader.result);
    };
    reader.readAsDataURL(imageFile);
  } else {
    saveSessionData(username, date, note, durationSeconds, "");
  }
};

async function saveSessionData(username, date, note, duration, imageData) {
  const newEntryRef = push(ref(db, `sessions/${username}`));
  await set(newEntryRef, { date, note, duration, imageData });

  const dailyRef = ref(db, `dailyData/${username}/${date}`);
  const snapshot = await get(dailyRef);
  const current = snapshot.exists() ? snapshot.val() : 0;
  await set(dailyRef, current + duration);

  Swal.fire("Saved!", "Entry added successfully.", "success")
    .then(() => setTimeout(() => location.reload(), 800));
}

/* ========= Render Entries ========= */
window.renderEntries = async function () {
  const username = localStorage.getItem('loggedInUser');
  const container = document.getElementById('entriesList');
  if (!username || !container) return;

  const snapshot = await get(ref(db, `sessions/${username}`));
  if (!snapshot.exists()) {
    container.innerHTML = `<p class="text-gray-500 text-center">No entries yet.</p>`;
    return;
  }

  const sessions = Object.entries(snapshot.val() || {}).map(([id, val]) => ({ id, ...val }));
  container.innerHTML = '';
  sessions.reverse().forEach(entry => {
    const hrs = ((entry.duration || 0) / 3600).toFixed(2);
    container.innerHTML += `
      <div class="entry-card border rounded-lg p-4 bg-gray-50 shadow relative">
        <div class="flex justify-between mb-2">
          <p class="font-semibold">${entry.date}</p>
          <span class="text-sm text-green-600">${hrs} hrs</span>
        </div>
        <p class="text-gray-600 mb-2">${entry.note}</p>
        ${entry.imageData ? `<img src="${entry.imageData}" class="w-32 h-32 object-cover rounded-md">` : ""}
        <div class="absolute bottom-2 right-2 flex gap-2">
          <button onclick="editEntry('${entry.id}')" class="p-2 bg-blue-100 rounded-full hover:bg-blue-200 text-blue-600"><i data-feather='edit-2' class='w-4 h-4'></i></button>
          <button onclick="deleteEntry('${entry.id}')" class="p-2 bg-red-100 rounded-full hover:bg-red-200 text-red-600"><i data-feather='trash-2' class='w-4 h-4'></i></button>
        </div>
      </div>`;
  });
  feather.replace();
};

/* ========= Edit Entry ========= */
window.editEntry = async function (entryId) {
  const username = localStorage.getItem('loggedInUser');
  const entryRef = ref(db, `sessions/${username}/${entryId}`);
  const snapshot = await get(entryRef);
  if (!snapshot.exists()) return;

  const entry = snapshot.val();
  Swal.fire({
    title: "Edit Entry",
    html: `
      <input id="editDate" type="date" class="swal2-input" value="${entry.date}">
      <input id="editHours" type="number" min="0" class="swal2-input" value="${Math.floor(entry.duration/3600)}">
      <input id="editMinutes" type="number" min="0" max="59" class="swal2-input" value="${Math.floor((entry.duration%3600)/60)}">
      <textarea id="editNote" class="swal2-textarea">${entry.note}</textarea>
    `,
    preConfirm: () => ({
      date: document.getElementById("editDate").value,
      hours: parseInt(document.getElementById("editHours").value || "0", 10),
      minutes: parseInt(document.getElementById("editMinutes").value || "0", 10),
      note: document.getElementById("editNote").value
    })
  }).then(async result => {
    if (result.isConfirmed) {
      const { date, hours, minutes, note } = result.value;
      const duration = (hours * 3600) + (minutes * 60);
      await update(entryRef, { date, note, duration });
      Swal.fire("Updated!", "Entry modified.", "success")
        .then(() => setTimeout(() => location.reload(), 800));
    }
  });
};

/* ========= Delete Entry ========= */
window.deleteEntry = async function (entryId) {
  const username = localStorage.getItem('loggedInUser');
  await remove(ref(db, `sessions/${username}/${entryId}`));
  Swal.fire("Deleted!", "Entry removed.", "success")
    .then(() => setTimeout(() => location.reload(), 800));
};

/* ========= Delete All Entries ========= */
window.deleteAllEntries = async function () {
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
    confirmButtonText: "Yes, delete all"
  }).then(async res => {
    if (res.isConfirmed) {
      await remove(ref(db, `sessions/${username}`));
      await remove(ref(db, `dailyData/${username}`));
      Swal.fire("Deleted!", "All entries removed.", "success")
        .then(() => renderEntries());
    }
  });
};

/* ========= Init ========= */
window.addEventListener("load", () => {
  if (document.getElementById('entriesList')) renderEntries();
});
