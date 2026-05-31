// ════════════════════════════════════════════════════════════
//  Talentify — script.js  (Complete Version)
// ════════════════════════════════════════════════════════════

const API = "http://localhost:5000";
let allTalents = [];

// ── On Page Load ─────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", () => {
    loadTalents();
    loadStats();
    setupScrollEffects();
    setupHamburger();
    setupFilePreview();
});

// ── Hamburger Menu ───────────────────────────────────────────
function setupHamburger() {
    const hamburger = document.getElementById("hamburger");
    const navLinks  = document.getElementById("navLinks");
    hamburger.addEventListener("click", () => navLinks.classList.toggle("active"));
    document.querySelectorAll(".nav-links a").forEach(a => {
        a.addEventListener("click", () => navLinks.classList.remove("active"));
    });
}

// ── Scroll Effects ───────────────────────────────────────────
function setupScrollEffects() {
    const backToTop = document.getElementById("backToTop");
    window.addEventListener("scroll", () => {
        backToTop.classList.toggle("show", window.scrollY > 400);
    });
}

// ── File Preview ─────────────────────────────────────────────
function setupFilePreview() {
    const fileInput   = document.getElementById("paymentProof");
    const filePreview = document.getElementById("filePreview");
    const previewImg  = document.getElementById("previewImg");
    const fileName    = document.getElementById("fileName");
    const uploadArea  = document.getElementById("fileUploadArea");

    fileInput.addEventListener("change", function () {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                previewImg.src = e.target.result;
                fileName.textContent = "✅ " + file.name;
                filePreview.style.display = "block";
                uploadArea.style.borderColor = "#22c55e";
                uploadArea.style.background  = "#f0fdf4";
            };
            reader.readAsDataURL(file);
        }
    });
}

// ── Country Select → Show Payment Info ───────────────────────
document.getElementById("country").addEventListener("change", function () {
    const country     = this.value;
    const paymentInfo = document.getElementById("paymentInfo");
    const details     = document.getElementById("paymentDetails");

    if (!country) { paymentInfo.style.display = "none"; return; }

    const payments = {
        pakistan: {
            amount: "Rs. 200",
            method: "💚 EasyPaisa",
            currency: "PKR"
        },
        india: {
            amount: "₹ 300",
            method: "🏦 Bank Transfer / UPI",
            currency: "INR"
        },
        foreign: {
            amount: "$ 2 USD",
            method: "🌐 International Bank Transfer",
            currency: "USD"
        }
    };

    const p = payments[country];

    details.innerHTML = `
        <div class="payment-amount">${p.amount}</div>
        <div class="payment-detail-row">
            <span class="payment-label">Bank / Method</span>
            <span class="payment-value">${p.method}</span>
        </div>
        <div class="payment-detail-row">
            <span class="payment-label">Account Title</span>
            <span class="payment-value">Syeda Shumaila</span>
        </div>
        <div class="payment-detail-row">
            <span class="payment-label">Account Number</span>
            <span class="payment-value acct-number">03488904402</span>
        </div>
        <div class="payment-detail-row">
            <span class="payment-label">Steps</span>
            <span class="payment-value">Send ${p.amount} → Take screenshot → Upload below → Enter Transaction ID</span>
        </div>
        <span class="pending-badge">⏳ Profile goes live after admin verifies payment</span>
    `;
    paymentInfo.style.display = "block";
    paymentInfo.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

// ── Form Submit ───────────────────────────────────────────────
document.getElementById("talentForm").addEventListener("submit", async (e) => {
    e.preventDefault();

    // Clear errors
    document.querySelectorAll(".error").forEach(el => el.innerText = "");
    document.getElementById("serverMsg").innerText = "";
    document.getElementById("serverMsg").className = "server-msg";

    const name          = document.getElementById("name").value.trim();
    const email         = document.getElementById("email").value.trim();
    const password      = document.getElementById("password").value;
    const whatsapp      = document.getElementById("whatsapp").value.trim();
    const skill         = document.getElementById("skill").value.trim();
    const area          = document.getElementById("area").value.trim();
    const country       = document.getElementById("country").value;
    const aboutTalent   = document.getElementById("aboutTalent").value.trim();
    const transactionId = document.getElementById("transactionId").value.trim();
    const paymentProof  = document.getElementById("paymentProof").files[0];

    let isValid = true;

    const showErr = (id, msg) => {
        const el = document.getElementById(id);
        el.parentElement.querySelector(".error").innerText = msg;
        isValid = false;
    };

    if (!name)       showErr("name",          "Name is required");
    if (!email)      showErr("email",         "Email is required");
    else if (!/^[^ ]+@[^ ]+\.[a-z]{2,}$/.test(email)) showErr("email", "Enter valid email");
    if (password.length < 6) showErr("password", "Password must be at least 6 characters");
    if (!whatsapp)   showErr("whatsapp",      "WhatsApp number is required");
    if (!skill)      showErr("skill",         "Talent is required");
    if (!area)       showErr("area",          "Area / City is required");
    if (!country)    showErr("country",       "Please select your country");
    if (!aboutTalent) showErr("aboutTalent",  "Please describe your talent");
    if (!transactionId) showErr("transactionId", "Transaction ID is required");
    if (!paymentProof) {
        document.querySelector("#paymentProof").parentElement.nextElementSibling.nextElementSibling.innerText = "Please upload payment screenshot";
        isValid = false;
    }

    if (!isValid) return;

    // Build FormData
    const formData = new FormData();
    formData.append("name",          name);
    formData.append("email",         email);
    formData.append("password",      password);
    formData.append("whatsapp",      whatsapp);
    formData.append("skill",         skill);
    formData.append("area",          area);
    formData.append("country",       country);
    formData.append("aboutTalent",   aboutTalent);
    formData.append("transactionId", transactionId);
    formData.append("paymentProof",  paymentProof);

    // Loading state
    document.getElementById("btnText").style.display    = "none";
    document.getElementById("btnSpinner").style.display = "inline";
    document.getElementById("submitBtn").disabled       = true;

    try {
        const res    = await fetch(`${API}/register`, { method:"POST", body: formData });
        const result = await res.json();

        const msgEl = document.getElementById("serverMsg");
        if (res.ok) {
            msgEl.innerText = "✅ " + result.message;
            msgEl.classList.add("success");
            document.getElementById("talentForm").reset();
            document.getElementById("paymentInfo").style.display = "none";
            document.getElementById("filePreview").style.display = "none";
            document.getElementById("fileUploadArea").style.borderColor = "";
            document.getElementById("fileUploadArea").style.background  = "";
        } else {
            msgEl.innerText = "❌ " + result.message;
            msgEl.classList.add("error-msg");
        }
    } catch (err) {
        document.getElementById("serverMsg").innerText = "❌ Cannot connect to server!";
        document.getElementById("serverMsg").classList.add("error-msg");
    } finally {
        document.getElementById("btnText").style.display    = "inline";
        document.getElementById("btnSpinner").style.display = "none";
        document.getElementById("submitBtn").disabled       = false;
    }
});

// ── Load Stats ────────────────────────────────────────────────
async function loadStats() {
    try {
        const res  = await fetch(`${API}/talents`);
        const data = await res.json();
        const el   = document.getElementById("statCount");
        let count  = 0;
        const interval = setInterval(() => {
            count++;
            el.innerText = count;
            if (count >= data.length) clearInterval(interval);
        }, 80);
    } catch (e) {}
}

// ── Load Talents ─────────────────────────────────────────────
async function loadTalents() {
    const container = document.getElementById("talentList");
    container.innerHTML = "<p style='text-align:center;color:#64748b;grid-column:1/-1;padding:40px'>Loading talents...</p>";

    try {
        const res  = await fetch(`${API}/talents`);
        const data = await res.json();
        allTalents = data;
        renderTalents(data);
    } catch (err) {
        document.getElementById("talentList").innerHTML =
            "<p style='text-align:center;color:red;grid-column:1/-1;padding:40px'>⚠️ Could not load. Is the server running?</p>";
    }
}

// ── Render Talent Cards ───────────────────────────────────────
function renderTalents(list) {
    const container = document.getElementById("talentList");
    container.innerHTML = "";

    if (!list || list.length === 0) {
        container.innerHTML = "<p style='text-align:center;color:#64748b;grid-column:1/-1;padding:40px'>No approved talents yet. Be the first to register!</p>";
        return;
    }

    list.forEach(talent => {
        const flag   = talent.country === "pakistan" ? "🇵🇰" : talent.country === "india" ? "🇮🇳" : "🌐";
        const letter = talent.name.charAt(0).toUpperCase();
        const stars  = "★★★★★";

        const card = document.createElement("div");
        card.classList.add("talent-card");
        card.innerHTML = `
            <div class="talent-card-header">
                <div class="talent-avatar">${letter}</div>
                <div>
                    <h3>${escHtml(talent.name)}</h3>
                    <span class="country-flag">${flag} ${talent.country.charAt(0).toUpperCase() + talent.country.slice(1)}</span>
                </div>
            </div>
            <p><i class="fas fa-star" style="color:#38bdf8"></i> <strong>Skill:</strong> ${escHtml(talent.skill)}</p>
            <p><i class="fas fa-map-marker-alt" style="color:#38bdf8"></i> <strong>Area:</strong> ${escHtml(talent.area)}</p>
            <p><i class="fas fa-align-left" style="color:#38bdf8"></i> ${escHtml(talent.aboutTalent)}</p>
            <p><i class="fas fa-envelope" style="color:#38bdf8"></i> ${escHtml(talent.email)}</p>
            <div class="talent-card-footer">
                <div>
                    <div class="stars">${stars}</div>
                    <span class="badge-approved">✅ Verified</span>
                </div>
                ${talent.whatsapp ? `<a href="https://wa.me/${talent.whatsapp.replace(/[^0-9]/g,'')}" target="_blank" class="whatsapp-btn"><i class="fab fa-whatsapp"></i> Contact</a>` : ""}
            </div>
        `;
        container.appendChild(card);
    });
}

// ── Search / Filter ───────────────────────────────────────────
function filterTalents() {
    const query   = document.getElementById("searchInput").value.toLowerCase().trim();
    const country = document.getElementById("filterCountry").value;

    const filtered = allTalents.filter(t => {
        const matchQuery   = !query || t.name.toLowerCase().includes(query) ||
                             t.skill.toLowerCase().includes(query) ||
                             t.area.toLowerCase().includes(query);
        const matchCountry = !country || t.country === country;
        return matchQuery && matchCountry;
    });

    renderTalents(filtered);
    document.getElementById("publicTalents").scrollIntoView({ behavior:"smooth" });
}

// Enter key for search
document.getElementById("searchInput").addEventListener("keypress", (e) => {
    if (e.key === "Enter") filterTalents();
});

// ── Helpers ───────────────────────────────────────────────────
function escHtml(str) {
    return String(str || "")
        .replace(/&/g,"&amp;").replace(/</g,"&lt;")
        .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
