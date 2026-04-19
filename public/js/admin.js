// ===== ADMIN.JS =====

let currentPage = "dashboard";
let rsvpData = [];
let guestData = [];
let pendingDeleteFn = null;

// Init
document.addEventListener("DOMContentLoaded", () => {
  showPage("dashboard");
  // Create overlay for mobile
  const overlay = document.createElement("div");
  overlay.className = "sidebar-overlay";
  overlay.id = "sidebarOverlay";
  overlay.onclick = closeSidebar;
  document.body.appendChild(overlay);

  // Update link
  document.getElementById("linkText").textContent = window.location.origin + "/?to=Nama+Tamu";
});

// Navigation
function showPage(page) {
  document.querySelectorAll(".page-content").forEach((p) => p.classList.add("d-none"));
  document.getElementById("page-" + page).classList.remove("d-none");

  document.querySelectorAll(".nav-item").forEach((n) => n.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach((n) => {
    if (n.getAttribute("onclick") && n.getAttribute("onclick").includes(page)) {
      n.classList.add("active");
    }
  });

  const titles = {
    dashboard: "Dashboard",
    settings: "Pengaturan Undangan",
    rsvp: "Data RSVP",
    wishes: "Ucapan & Doa",
    guests: "Daftar Tamu",
  };
  document.getElementById("pageTitle").textContent = titles[page] || page;
  currentPage = page;

  // Load data
  if (page === "dashboard") loadStats();
  if (page === "settings") loadSettings();
  if (page === "rsvp") loadRSVP();
  if (page === "wishes") loadWishes();
  if (page === "guests") loadGuests();

  // Close mobile sidebar
  if (window.innerWidth < 768) closeSidebar();
}

// Sidebar toggle
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");

  if (window.innerWidth < 768) {
    sidebar.classList.toggle("open");
    overlay.classList.toggle("show");
  } else {
    sidebar.classList.toggle("hidden");
    document.getElementById("mainContent").classList.toggle("full");
  }
}

function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("show");
}

// ===== DASHBOARD =====
async function loadStats() {
  try {
    const res = await fetch("/api/stats");
    const stats = await res.json();
    document.getElementById("stat-total-rsvp").textContent = stats.total_rsvp;
    document.getElementById("stat-attended").textContent = stats.attended;
    document.getElementById("stat-not-attended").textContent = stats.not_attended;
    document.getElementById("stat-wishes").textContent = stats.total_wishes;
    document.getElementById("stat-total-guests").textContent = stats.total_guests;
    document.getElementById("stat-guests-list").textContent = stats.total_guests_list;
  } catch (err) {
    console.error(err);
  }
}

function copyLink() {
  const text = document.getElementById("linkText").textContent;
  navigator.clipboard.writeText(text).then(() => {
    showToast("Link berhasil disalin!", "success");
  });
}

// ===== SETTINGS =====
async function loadSettings() {
  try {
    const res = await fetch("/api/settings");
    const s = await res.json();

    const fields = [
      "groom_name",
      "groom_full_name",
      "bride_name",
      "bride_full_name",
      "groom_parents",
      "bride_parents",
      "akad_date",
      "akad_time",
      "reception_date",
      "reception_time",
      "reception_end_time",
      "venue",
      "venue_address",
      "maps_url",
      "love_story",
    ];

    fields.forEach((f) => {
      const el = document.getElementById("s_" + f);
      if (el) el.value = s[f] || "";
    });

    document.getElementById("s_primary_color").value = s.primary_color || "#8B5E3C";
    document.getElementById("s_primary_color_text").value = s.primary_color || "#8B5E3C";
    document.getElementById("s_secondary_color").value = s.secondary_color || "#D4AF37";
    document.getElementById("s_secondary_color_text").value = s.secondary_color || "#D4AF37";
    document.getElementById("s_music_enabled").checked = s.music_enabled || false;

    // Sync color pickers
    document.getElementById("s_primary_color").oninput = function () {
      document.getElementById("s_primary_color_text").value = this.value;
    };
    document.getElementById("s_secondary_color").oninput = function () {
      document.getElementById("s_secondary_color_text").value = this.value;
    };
  } catch (err) {
    console.error(err);
  }
}

async function saveSettings(e) {
  e.preventDefault();
  const form = document.getElementById("settingsForm");
  const data = {};

  const fields = [
    "groom_name",
    "groom_full_name",
    "bride_name",
    "bride_full_name",
    "groom_parents",
    "bride_parents",
    "akad_date",
    "akad_time",
    "reception_date",
    "reception_time",
    "reception_end_time",
    "venue",
    "venue_address",
    "maps_url",
    "love_story",
  ];

  fields.forEach((f) => {
    const el = document.getElementById("s_" + f);
    if (el) data[f] = el.value;
  });

  data.primary_color = document.getElementById("s_primary_color").value;
  data.secondary_color = document.getElementById("s_secondary_color").value;
  data.music_enabled = document.getElementById("s_music_enabled").checked;

  try {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (result.success) {
      showToast(result.message, "success");
    } else {
      showToast("Gagal menyimpan pengaturan", "danger");
    }
  } catch (err) {
    showToast("Terjadi kesalahan", "danger");
  }
}

// ===== RSVP =====
async function loadRSVP() {
  try {
    const res = await fetch("/api/rsvp");
    rsvpData = await res.json();
    renderRSVP(rsvpData);
  } catch (err) {
    console.error(err);
  }
}

function renderRSVP(data) {
  const tbody = document.getElementById("rsvpTableBody");
  const count = document.getElementById("rsvpCount");

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">Belum ada data RSVP</td></tr>';
    count.textContent = "";
    return;
  }

  tbody.innerHTML = data
    .map(
      (r, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${escHtml(r.name)}</strong></td>
      <td>
        <span class="${r.attendance === "hadir" ? "badge-hadir" : "badge-tidak"}">
          ${r.attendance === "hadir" ? "✓ Hadir" : "✗ Tidak Hadir"}
        </span>
      </td>
      <td>${r.guests_count || 1}</td>
      <td>${escHtml(r.notes || "-")}</td>
      <td><small>${formatDate(r.created_at)}</small></td>
      <td>
        <button class="btn-tbl btn-tbl-danger" title="Hapus" onclick="deleteRSVP('${r.id}', '${escHtml(r.name)}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>
  `,
    )
    .join("");

  const attended = data.filter((r) => r.attendance === "hadir").length;
  count.textContent = `Total: ${data.length} | Hadir: ${attended} | Tidak Hadir: ${data.length - attended}`;
}

function filterRSVP() {
  const search = document.getElementById("rsvpSearch").value.toLowerCase();
  const filter = document.getElementById("rsvpFilter").value;

  const filtered = rsvpData.filter((r) => {
    const matchSearch = r.name.toLowerCase().includes(search);
    const matchFilter = !filter || r.attendance === filter;
    return matchSearch && matchFilter;
  });

  renderRSVP(filtered);
}

function deleteRSVP(id, name) {
  showDeleteModal(`Hapus RSVP dari "${name}"?`, async () => {
    await fetch(`/api/rsvp/${id}`, { method: "DELETE" });
    showToast("RSVP berhasil dihapus", "success");
    loadRSVP();
  });
}

function exportRSVP() {
  if (rsvpData.length === 0) {
    showToast("Tidak ada data untuk diekspor", "warning");
    return;
  }

  const headers = ["No", "Nama", "Kehadiran", "Jumlah Tamu", "Catatan", "Waktu"];
  const rows = rsvpData.map((r, i) => [i + 1, r.name, r.attendance === "hadir" ? "Hadir" : "Tidak Hadir", r.guests_count || 1, r.notes || "", formatDate(r.created_at)]);

  const csv = [headers, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `rsvp_undangan_${new Date().toLocaleDateString("id-ID").replace(/\//g, "-")}.csv`;
  a.click();
  showToast("Data RSVP berhasil diekspor!", "success");
}

// ===== WISHES =====
async function loadWishes() {
  try {
    const res = await fetch("/api/wishes");
    const wishes = await res.json();
    const container = document.getElementById("wishesContainer");

    if (wishes.length === 0) {
      container.innerHTML = '<div class="col-12 text-center text-muted py-4">Belum ada ucapan</div>';
      return;
    }

    container.innerHTML = wishes
      .map(
        (w) => `
      <div class="col-md-6 col-lg-4">
        <div class="wish-admin-card">
          <div class="wish-admin-name"><i class="fas fa-user-circle me-2" style="color:var(--secondary)"></i>${escHtml(w.name)}</div>
          <div class="wish-admin-text">${escHtml(w.wish)}</div>
          <div class="wish-admin-meta">
            <span class="wish-admin-time"><i class="far fa-clock me-1"></i>${formatDate(w.created_at)}</span>
            <button class="btn-tbl btn-tbl-danger" onclick="deleteWish('${w.id}', '${escHtml(w.name)}')">
              <i class="fas fa-trash"></i>
            </button>
          </div>
        </div>
      </div>
    `,
      )
      .join("");
  } catch (err) {
    console.error(err);
  }
}

function deleteWish(id, name) {
  showDeleteModal(`Hapus ucapan dari "${name}"?`, async () => {
    await fetch(`/api/wishes/${id}`, { method: "DELETE" });
    showToast("Ucapan berhasil dihapus", "success");
    loadWishes();
  });
}

// ===== GUESTS =====
async function loadGuests() {
  try {
    const res = await fetch("/api/guests");
    guestData = await res.json();
    renderGuests(guestData);
  } catch (err) {
    console.error(err);
  }
}

function renderGuests(data) {
  const tbody = document.getElementById("guestsTableBody");

  if (data.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">Belum ada tamu terdaftar</td></tr>';
    return;
  }

  const origin = window.location.origin;

  tbody.innerHTML = data
    .map(
      (g, i) => `
    <tr>
      <td>${i + 1}</td>
      <td><strong>${escHtml(g.name)}</strong></td>
      <td><code style="background:#f4f0eb;padding:2px 6px;border-radius:4px;font-size:0.8rem">${g.code}</code></td>
      <td>
        <div style="display:flex;align-items:center;gap:0.5rem;max-width:280px">
          <span style="font-size:0.78rem;color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
            ${origin}/?to=${encodeURIComponent(g.name)}
          </span>
          <button class="btn-tbl btn-tbl-primary" title="Salin link" onclick="copyGuestLink('${encodeURIComponent(g.name)}')">
            <i class="fas fa-copy"></i>
          </button>
        </div>
      </td>
      <td>
        <span class="${g.attended ? "badge-attended" : "badge-not-attended"}">
          ${g.attended ? "✓ Hadir" : "○ Belum"}
        </span>
      </td>
      <td>
        <button class="btn-tbl ${g.attended ? "btn-tbl-danger" : "btn-tbl-success"}" title="${g.attended ? "Tandai Belum Hadir" : "Tandai Hadir"}" onclick="toggleAttended('${g.id}', ${g.attended})">
          <i class="fas fa-${g.attended ? "times" : "check"}"></i>
        </button>
        <button class="btn-tbl btn-tbl-danger" title="Hapus tamu" onclick="deleteGuest('${g.id}', '${escHtml(g.name)}')">
          <i class="fas fa-trash"></i>
        </button>
      </td>
    </tr>
  `,
    )
    .join("");
}

function filterGuests() {
  const search = document.getElementById("guestSearch").value.toLowerCase();
  const filtered = guestData.filter((g) => g.name.toLowerCase().includes(search));
  renderGuests(filtered);
}

function showAddGuestModal() {
  document.getElementById("newGuestName").value = "";
  document.getElementById("addGuestResult").innerHTML = "";
  new bootstrap.Modal(document.getElementById("addGuestModal")).show();
}

async function addGuest() {
  const name = document.getElementById("newGuestName").value.trim();
  if (!name) {
    document.getElementById("addGuestResult").innerHTML = '<div class="alert alert-danger py-2 small">Nama tamu wajib diisi!</div>';
    return;
  }

  try {
    const res = await fetch("/api/guests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();

    if (data.success) {
      const origin = window.location.origin;
      const link = `${origin}/?to=${encodeURIComponent(data.guest.name)}`;
      document.getElementById("addGuestResult").innerHTML = `
        <div class="alert alert-success py-2 small">
          <strong>Berhasil ditambahkan!</strong><br>
          Link: <a href="${link}" target="_blank">${link}</a>
        </div>`;
      document.getElementById("newGuestName").value = "";
      loadGuests();
    }
  } catch (err) {
    showToast("Gagal menambah tamu", "danger");
  }
}

async function toggleAttended(id, currentState) {
  try {
    await fetch(`/api/guests/${id}/attended`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attended: !currentState }),
    });
    showToast(currentState ? "Status diubah ke belum hadir" : "Tamu ditandai hadir", "success");
    loadGuests();
  } catch (err) {
    showToast("Gagal mengubah status", "danger");
  }
}

function deleteGuest(id, name) {
  showDeleteModal(`Hapus tamu "${name}" dari daftar?`, async () => {
    await fetch(`/api/guests/${id}`, { method: "DELETE" });
    showToast("Tamu berhasil dihapus", "success");
    loadGuests();
  });
}

function copyGuestLink(encodedName) {
  const link = window.location.origin + "/?to=" + encodedName;
  navigator.clipboard.writeText(link).then(() => {
    showToast("Link tamu berhasil disalin!", "success");
  });
}

// ===== MODAL DELETE =====
function showDeleteModal(message, onConfirm) {
  document.getElementById("deleteMsg").textContent = message;
  pendingDeleteFn = onConfirm;
  document.getElementById("confirmDeleteBtn").onclick = async () => {
    await pendingDeleteFn();
    bootstrap.Modal.getInstance(document.getElementById("deleteModal")).hide();
  };
  new bootstrap.Modal(document.getElementById("deleteModal")).show();
}

// ===== HELPERS =====
function showToast(message, type = "success") {
  const toast = document.getElementById("adminToast");
  const msg = document.getElementById("adminToastMsg");
  toast.classList.remove("bg-success", "bg-danger", "bg-warning", "bg-primary");
  const map = { success: "bg-success", danger: "bg-danger", warning: "bg-warning" };
  toast.classList.add(map[type] || "bg-success");
  msg.textContent = message;
  new bootstrap.Toast(toast, { delay: 3500 }).show();
}

function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function escHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
