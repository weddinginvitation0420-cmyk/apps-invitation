// ===== MAIN.JS - Wedding Invitation =====

let settings = {};

// Load settings and initialize
async function init() {
  try {
    const res = await fetch("/api/settings");
    settings = await res.json();
    applySettings();
    loadWishes();
    startCountdown();
    initAnimations();
    initGallery();
    handleGuestParam();
  } catch (err) {
    console.error("Error loading settings:", err);
  }
}

// Apply settings to DOM
function applySettings() {
  const s = settings;

  // Cover & Hero names
  const groomFirst = s.groom_name.split(" ")[0];
  const brideFirst = s.bride_name.split(" ")[0];

  setEl("cover-names", `${groomFirst}<br><span>&</span><br>${brideFirst}`);
  setEl("hero-names", `${groomFirst} <span>&</span> ${brideFirst}`);
  setEl("footer-names", `${groomFirst} & ${brideFirst}`);

  // Mempelai
  setEl("groom-name", s.groom_full_name);
  setEl("bride-name", s.bride_full_name);
  setEl("groom-parents", s.groom_parents);
  setEl("bride-parents", s.bride_parents);

  // Dates
  const akadDateFormatted = formatDate(s.akad_date);
  const recepDateFormatted = formatDate(s.reception_date);
  setEl("akad-date", akadDateFormatted);
  setEl("reception-date", recepDateFormatted);
  setEl("akad-time", s.akad_time + " WIB");
  setEl("reception-time", `${s.reception_time} – ${s.reception_end_time} WIB`);
  setEl("akad-venue", s.venue);
  setEl("reception-venue", s.venue);
  setEl("hero-date", akadDateFormatted);
  setEl("footer-date", akadDateFormatted);

  // Venue
  setEl("venue-address", `📍 ${s.venue_address}`);
  document.getElementById("maps-btn").href = s.maps_url || "#";

  // Love story
  setEl("love-story", s.love_story);

  // CSS colors
  document.documentElement.style.setProperty("--primary", s.primary_color || "#8B5E3C");
  document.documentElement.style.setProperty("--secondary", s.secondary_color || "#D4AF37");
}

function setEl(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

// Format date to Indonesian
function formatDate(dateStr) {
  if (!dateStr) return "";
  const date = new Date(dateStr + "T00:00:00");
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

// Handle ?to= query param
function handleGuestParam() {
  const params = new URLSearchParams(window.location.search);
  const guest = params.get("to");
  if (guest) {
    const el = document.getElementById("guest-name");
    if (el) el.textContent = decodeURIComponent(guest);
    // Pre-fill RSVP name
    const rsvpName = document.getElementById("rsvpName");
    if (rsvpName) rsvpName.value = decodeURIComponent(guest);
  }
}

// Open Invitation
function openInvitation() {
  const cover = document.getElementById("cover");
  const invitation = document.getElementById("invitation");

  cover.classList.add("hidden");
  invitation.classList.remove("d-none");

  // Trigger entrance animations
  setTimeout(() => {
    document.querySelectorAll(".animate__animated").forEach((el) => {
      el.style.animationPlayState = "running";
    });
  }, 100);

  // Play music if enabled
  if (settings.music_enabled) {
    playBackgroundMusic();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Background music
function playBackgroundMusic() {
  // Using a simple audio element with a free wedding music
  const audio = new Audio("https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3");
  audio.loop = true;
  audio.volume = 0.3;

  // Create music control button
  const btn = document.createElement("div");
  btn.id = "musicBtn";
  btn.innerHTML = '<i class="fas fa-music"></i>';
  btn.style.cssText = `
    position: fixed; bottom: 20px; left: 20px; z-index: 9998;
    width: 45px; height: 45px; background: rgba(44,26,14,0.85);
    border-radius: 50%; display: flex; align-items: center; justify-content: center;
    color: #D4AF37; cursor: pointer; font-size: 1rem;
    box-shadow: 0 4px 15px rgba(0,0,0,0.3); transition: all 0.3s;
    animation: pulse 2s infinite;
  `;

  let playing = false;
  btn.addEventListener("click", () => {
    if (playing) {
      audio.pause();
      btn.innerHTML = '<i class="fas fa-volume-mute"></i>';
      btn.style.opacity = "0.6";
    } else {
      audio.play().catch(() => {});
      btn.innerHTML = '<i class="fas fa-music"></i>';
      btn.style.opacity = "1";
    }
    playing = !playing;
  });

  document.body.appendChild(btn);
  audio.play().catch(() => {});
  playing = true;

  // Add pulse animation
  const style = document.createElement("style");
  style.textContent = "@keyframes pulse { 0%,100%{box-shadow:0 4px 15px rgba(0,0,0,.3)} 50%{box-shadow:0 4px 25px rgba(212,175,55,.5)} }";
  document.head.appendChild(style);
}

// Countdown Timer
function startCountdown() {
  function update() {
    const target = new Date((settings.akad_date || "2026-05-15") + "T" + (settings.akad_time || "08:00") + ":00");
    const now = new Date();
    const diff = target - now;

    if (diff <= 0) {
      document.getElementById("countdown").innerHTML = '<p class="section-title text-success">🎉 Hari yang ditunggu telah tiba!</p>';
      return;
    }

    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const s = Math.floor((diff % (1000 * 60)) / 1000);

    setEl("days", pad(d));
    setEl("hours", pad(h));
    setEl("minutes", pad(m));
    setEl("seconds", pad(s));
  }

  update();
  setInterval(update, 1000);
}

function pad(n) {
  return n.toString().padStart(2, "0");
}

// Scroll Animations
function initAnimations() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          setTimeout(() => {
            entry.target.classList.add("visible");
          }, i * 100);
        }
      });
    },
    { threshold: 0.1 },
  );

  document.querySelectorAll(".animate-on-scroll").forEach((el) => observer.observe(el));

  // Navbar scroll effect
  window.addEventListener("scroll", () => {
    const nav = document.getElementById("mainNav");
    if (nav) {
      if (window.scrollY > 50) {
        nav.style.boxShadow = "0 4px 20px rgba(0,0,0,0.3)";
      } else {
        nav.style.boxShadow = "none";
      }
    }
  });
}

// Gallery
function initGallery() {
  document.querySelectorAll(".gallery-item").forEach((item) => {
    item.addEventListener("click", () => {
      const img = item.querySelector("img");
      if (img) {
        document.getElementById("modalImage").src = img.src;
        const modal = new bootstrap.Modal(document.getElementById("imageModal"));
        modal.show();
      }
    });
  });
}

// Load Wishes
async function loadWishes() {
  try {
    const res = await fetch("/api/wishes");
    const wishes = await res.json();
    const container = document.getElementById("wishList");

    if (wishes.length === 0) {
      container.innerHTML = '<p class="text-center text-muted py-3">Belum ada ucapan. Jadilah yang pertama!</p>';
      return;
    }

    container.innerHTML = wishes
      .map(
        (w) => `
      <div class="wish-item">
        <div class="wish-name"><i class="fas fa-user-circle me-2" style="color:var(--secondary)"></i>${escapeHtml(w.name)}</div>
        <div class="wish-text">${escapeHtml(w.wish)}</div>
        <div class="wish-time"><i class="far fa-clock me-1"></i>${formatDateTime(w.created_at)}</div>
      </div>
    `,
      )
      .join("");
  } catch (err) {
    console.error("Error loading wishes:", err);
  }
}

// Submit Wish
async function submitWish(e) {
  e.preventDefault();
  const name = document.getElementById("wishName").value.trim();
  const wish = document.getElementById("wishText").value.trim();

  try {
    const res = await fetch("/api/wishes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, wish }),
    });
    const data = await res.json();

    if (data.success) {
      document.getElementById("wishForm").reset();
      showToast(data.message, "success");
      loadWishes();
    } else {
      showToast(data.message, "danger");
    }
  } catch (err) {
    showToast("Terjadi kesalahan, coba lagi.", "danger");
  }
}

// Submit RSVP
async function submitRSVP(e) {
  e.preventDefault();
  const name = document.getElementById("rsvpName").value.trim();
  const attendance = document.querySelector('input[name="attendance"]:checked')?.value;
  const guests_count = document.getElementById("guestCount").value;
  const notes = document.getElementById("rsvpNotes").value.trim();

  if (!attendance) {
    showToast("Mohon pilih konfirmasi kehadiran!", "warning");
    return;
  }

  try {
    const res = await fetch("/api/rsvp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, attendance, guests_count, notes }),
    });
    const data = await res.json();

    const alertEl = document.getElementById("rsvpAlert");
    alertEl.classList.remove("d-none", "alert-success", "alert-danger");

    if (data.success) {
      document.getElementById("rsvpForm").reset();
      alertEl.className = "alert alert-success mt-3 rounded-3";
      alertEl.innerHTML = `<i class="fas fa-check-circle me-2"></i>${data.message}`;
      showToast(data.message, "success");
    } else {
      alertEl.className = "alert alert-danger mt-3 rounded-3";
      alertEl.innerHTML = `<i class="fas fa-exclamation-circle me-2"></i>${data.message}`;
    }
  } catch (err) {
    showToast("Terjadi kesalahan, coba lagi.", "danger");
  }
}

// Show Toast
function showToast(message, type = "success") {
  const toast = document.getElementById("liveToast");
  const toastMsg = document.getElementById("toastMessage");

  toast.classList.remove("bg-success", "bg-danger", "bg-warning");
  const bgMap = { success: "bg-success", danger: "bg-danger", warning: "bg-warning" };
  toast.classList.add(bgMap[type] || "bg-success");

  toastMsg.textContent = message;
  const bsToast = new bootstrap.Toast(toast, { delay: 4000 });
  bsToast.show();
}

// Format DateTime
function formatDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

// Escape HTML
function escapeHtml(str) {
  return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

// Smooth scroll for nav links
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const target = document.querySelector(a.getAttribute("href"));
      if (target) {
        const offset = 70;
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: "smooth" });
        // Close mobile nav
        const nav = document.getElementById("navMenu");
        if (nav?.classList.contains("show")) {
          bootstrap.Collapse.getInstance(nav)?.hide();
        }
      }
    });
  });

  // Init
  init();
});

function autoSplitName(id) {
  const el = document.getElementById(id);
  const text = el.innerText.trim();

  if (text.length > 18) {
    const words = text.split(" ");
    const mid = Math.ceil(words.length / 2);

    el.innerHTML = `
      <span class="line">${words.slice(0, mid).join(" ")}</span>
      <span class="line">${words.slice(mid).join(" ")}</span>
    `;
  }
}

autoSplitName("groom-name");

autoSplitName("bride-name");
function addToCalendar() {
  const s = settings;

  // Data event
  const title = `Pernikahan ${s.groom_name} & ${s.bride_name}`;
  const description = `Undangan pernikahan ${s.groom_name} & ${s.bride_name}`;
  const location = s.venue + ", " + s.venue_address;

  // Format waktu (Google Calendar format)
  const start = formatCalendarDateTime(s.akad_date, s.akad_time);
  const end = formatCalendarDateTime(s.reception_date, s.reception_end_time || s.reception_time);

  // ===== GOOGLE CALENDAR =====
  const googleUrl = `https://www.google.com/calendar/render?action=TEMPLATE
    &text=${encodeURIComponent(title)}
    &dates=${start}/${end}
    &details=${encodeURIComponent(description)}
    &location=${encodeURIComponent(location)}`;

  // Buka di tab baru
  window.open(googleUrl.replace(/\s/g, ""), "_blank");
}

function formatCalendarDateTime(date, time) {
  if (!date || !time) return "";

  const d = new Date(`${date}T${time}:00`);

  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  const ss = "00";

  return `${yyyy}${mm}${dd}T${hh}${min}${ss}`;
}
