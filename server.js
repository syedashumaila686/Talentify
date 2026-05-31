const express    = require("express");
const mongoose   = require("mongoose");
const dotenv     = require("dotenv");
const cors       = require("cors");
const multer     = require("multer");
const path       = require("path");
const nodemailer = require("nodemailer");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

// ── MongoDB ───────────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("✅ MongoDB Atlas Connected"))
    .catch(err => console.log("❌ MongoDB Error:", err));

const Talent = require("./models/Talent");

// ── Multer (File Upload) ──────────────────────────────────────
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/"),
    filename:    (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|gif/;
        cb(null, allowed.test(path.extname(file.originalname).toLowerCase()));
    }
});

// ── Email Transporter ─────────────────────────────────────────
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

// ── Fee Helper ────────────────────────────────────────────────
function getFee(country) {
    if (country === "pakistan") return "Rs. 200 via EasyPaisa";
    if (country === "india")    return "₹ 300 via Bank Transfer";
    return "$2 USD via Bank Transfer";
}

function getFlag(country) {
    if (country === "pakistan") return "🇵🇰";
    if (country === "india")    return "🇮🇳";
    return "🌐";
}

// ══════════════════════════════════════════════════════════════
//  POST /register  →  New talent registration
// ══════════════════════════════════════════════════════════════
app.post("/register", upload.single("paymentProof"), async (req, res) => {
    try {
        const { name, email, password, whatsapp, skill, area, country, aboutTalent, transactionId } = req.body;
        const paymentProof = req.file ? req.file.filename : null;

        const newTalent = new Talent({
            name, email, password, whatsapp,
            skill, area, country, aboutTalent,
            transactionId, paymentProof,
            status: "pending"
        });

        await newTalent.save();

        // ── Email to ADMIN (you) ──────────────────────────────
        transporter.sendMail({
            from:    process.env.EMAIL_USER,
            to:      process.env.EMAIL_USER,
            subject: `🔔 New Registration: ${name} ${getFlag(country)} — Verify Payment`,
            html: `
            <div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <div style="background:#1e293b;padding:25px;text-align:center;">
                    <h1 style="color:white;margin:0;font-size:26px;">⭐ Talentify</h1>
                    <p style="color:#38bdf8;margin:5px 0;">New Registration — Admin Panel</p>
                </div>
                <div style="padding:30px;">
                    <h2 style="color:#0f172a;margin-bottom:20px;">New Talent Registered ${getFlag(country)}</h2>
                    <table style="width:100%;border-collapse:collapse;font-size:15px;">
                        <tr style="background:#f8fafc;"><td style="padding:12px;font-weight:bold;border:1px solid #e2e8f0;width:35%;">Name</td><td style="padding:12px;border:1px solid #e2e8f0;">${name}</td></tr>
                        <tr><td style="padding:12px;font-weight:bold;border:1px solid #e2e8f0;">Email</td><td style="padding:12px;border:1px solid #e2e8f0;">${email}</td></tr>
                        <tr style="background:#f8fafc;"><td style="padding:12px;font-weight:bold;border:1px solid #e2e8f0;">WhatsApp</td><td style="padding:12px;border:1px solid #e2e8f0;">${whatsapp}</td></tr>
                        <tr><td style="padding:12px;font-weight:bold;border:1px solid #e2e8f0;">Skill</td><td style="padding:12px;border:1px solid #e2e8f0;">${skill}</td></tr>
                        <tr style="background:#f8fafc;"><td style="padding:12px;font-weight:bold;border:1px solid #e2e8f0;">Country</td><td style="padding:12px;border:1px solid #e2e8f0;">${getFlag(country)} ${country}</td></tr>
                        <tr><td style="padding:12px;font-weight:bold;border:1px solid #e2e8f0;">Area</td><td style="padding:12px;border:1px solid #e2e8f0;">${area}</td></tr>
                        <tr style="background:#f8fafc;"><td style="padding:12px;font-weight:bold;border:1px solid #e2e8f0;">Registration Fee</td><td style="padding:12px;border:1px solid #e2e8f0;color:#15803d;font-weight:bold;">${getFee(country)}</td></tr>
                        <tr><td style="padding:12px;font-weight:bold;border:1px solid #e2e8f0;">Transaction ID</td><td style="padding:12px;border:1px solid #e2e8f0;font-weight:bold;font-size:16px;">${transactionId}</td></tr>
                        <tr style="background:#fef3c7;"><td style="padding:12px;font-weight:bold;border:1px solid #e2e8f0;">Status</td><td style="padding:12px;border:1px solid #e2e8f0;color:#92400e;font-weight:bold;">⏳ PENDING VERIFICATION</td></tr>
                    </table>
                    <div style="text-align:center;margin-top:25px;">
                        <p style="color:#64748b;margin-bottom:15px;">After verifying payment on EasyPaisa, click to approve:</p>
                        <a href="http://localhost:5000/approve/${newTalent._id}"
                           style="background:#22c55e;color:white;padding:14px 30px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:16px;display:inline-block;">
                           ✅ APPROVE THIS TALENT
                        </a>
                        &nbsp;&nbsp;
                        <a href="http://localhost:5000/reject/${newTalent._id}"
                           style="background:#ef4444;color:white;padding:14px 30px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:16px;display:inline-block;">
                           ❌ REJECT
                        </a>
                    </div>
                </div>
                <div style="background:#f1f5f9;padding:15px;text-align:center;">
                    <p style="color:#64748b;margin:0;font-size:13px;">© 2026 Talentify — Admin Panel</p>
                </div>
            </div>`
        }, (err) => { if (err) console.log("Admin email error:", err.message); });

        // ── Email to USER ─────────────────────────────────────
        transporter.sendMail({
            from:    process.env.EMAIL_USER,
            to:      email,
            subject: `✅ Talentify — Registration Received, ${name}!`,
            html: `
            <div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <div style="background:#1e293b;padding:25px;text-align:center;">
                    <h1 style="color:white;margin:0;font-size:26px;">⭐ Talentify</h1>
                    <p style="color:#38bdf8;margin:5px 0;">Registration Received!</p>
                </div>
                <div style="padding:30px;">
                    <h2 style="color:#0f172a;">Hello, ${name}! 👋</h2>
                    <p style="color:#475569;line-height:1.7;font-size:15px;">
                        Thank you for registering on <strong>Talentify</strong>! Your application has been received successfully.
                    </p>
                    <div style="background:#f0fdf4;border-left:4px solid #22c55e;padding:18px;border-radius:8px;margin:20px 0;">
                        <p style="margin:0 0 10px;color:#15803d;font-weight:bold;font-size:16px;">📋 Your Registration Details:</p>
                        <p style="margin:6px 0;color:#166534;">🎯 Talent: <strong>${skill}</strong></p>
                        <p style="margin:6px 0;color:#166534;">📍 Area: <strong>${area}</strong></p>
                        <p style="margin:6px 0;color:#166534;">${getFlag(country)} Country: <strong>${country}</strong></p>
                        <p style="margin:6px 0;color:#166534;">💳 Registration Fee: <strong>${getFee(country)}</strong></p>
                        <p style="margin:6px 0;color:#166534;">🧾 Transaction ID: <strong>${transactionId}</strong></p>
                    </div>
                    <div style="background:#fef3c7;padding:15px;border-radius:8px;margin:15px 0;">
                        <p style="margin:0;color:#92400e;font-weight:bold;">⏳ Status: Pending Payment Verification</p>
                        <p style="margin:8px 0 0;color:#78350f;font-size:14px;">Your profile will go LIVE once admin verifies your payment. You will receive another email when approved.</p>
                    </div>
                </div>
                <div style="background:#f1f5f9;padding:15px;text-align:center;">
                    <p style="color:#64748b;margin:0;font-size:13px;">© 2026 Talentify by Syeda Shumaila</p>
                </div>
            </div>`
        }, (err) => { if (err) console.log("User email error:", err.message); });

        res.status(201).json({
            message: "Registration submitted! Your profile will go live after payment is verified. Check your email for confirmation."
        });

    } catch (error) {
        if (error.code === 11000) return res.status(400).json({ message: "This email is already registered!" });
        res.status(500).json({ message: "Server Error: " + error.message });
    }
});

// ══════════════════════════════════════════════════════════════
//  GET /approve/:id  →  Admin approves a talent
// ══════════════════════════════════════════════════════════════
app.get("/approve/:id", async (req, res) => {
    try {
        const talent = await Talent.findByIdAndUpdate(req.params.id, { status: "approved" }, { new: true });
        if (!talent) return res.status(404).send("<h2>❌ Talent not found!</h2>");

        // Approval email to user
        transporter.sendMail({
            from:    process.env.EMAIL_USER,
            to:      talent.email,
            subject: `🎉 Talentify — Your Profile is Now LIVE, ${talent.name}!`,
            html: `
            <div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
                <div style="background:#15803d;padding:25px;text-align:center;">
                    <h1 style="color:white;margin:0;font-size:28px;">🎉 Congratulations!</h1>
                    <p style="color:#bbf7d0;margin:5px 0;font-size:16px;">Your profile is now LIVE on Talentify!</p>
                </div>
                <div style="padding:30px;">
                    <h2 style="color:#0f172a;">Hello ${talent.name}! 🌟</h2>
                    <p style="color:#475569;line-height:1.7;font-size:15px;">
                        Great news! Your payment has been verified and your talent profile is now <strong style="color:#15803d;">LIVE</strong> on Talentify. People can now discover and contact you!
                    </p>
                    <div style="background:#f0fdf4;border:2px solid #22c55e;padding:20px;border-radius:10px;margin:20px 0;text-align:center;">
                        <p style="font-size:18px;color:#15803d;font-weight:bold;margin:0;">✅ Profile Status: APPROVED & LIVE</p>
                    </div>
                    <p style="color:#475569;font-size:15px;">🎯 Talent: <strong>${talent.skill}</strong></p>
                    <p style="color:#475569;font-size:15px;">📍 Area: <strong>${talent.area}</strong></p>
                    <p style="color:#475569;font-size:15px;">Your profile is visible to thousands of people looking for talented individuals like you!</p>
                </div>
                <div style="background:#f1f5f9;padding:15px;text-align:center;">
                    <p style="color:#64748b;margin:0;font-size:13px;">© 2026 Talentify by Syeda Shumaila</p>
                </div>
            </div>`
        }, (err) => { if (err) console.log("Approval email error:", err.message); });

        res.send(`
            <!DOCTYPE html><html><body style="font-family:Arial;text-align:center;padding:50px;background:#f0fdf4;">
            <div style="max-width:500px;margin:auto;background:white;padding:40px;border-radius:15px;box-shadow:0 10px 30px rgba(0,0,0,0.1);">
                <h1 style="color:#15803d;font-size:48px;">🎉</h1>
                <h2 style="color:#15803d;">Approved Successfully!</h2>
                <p style="color:#475569;font-size:16px;">${talent.name}'s profile is now LIVE on Talentify.</p>
                <p style="color:#475569;">Approval email sent to: <strong>${talent.email}</strong></p>
                <a href="http://localhost:5000" style="display:inline-block;margin-top:20px;background:#38bdf8;color:white;padding:12px 25px;border-radius:8px;text-decoration:none;font-weight:bold;">Go to Website</a>
            </div></body></html>
        `);
    } catch (err) {
        res.status(500).send("Error: " + err.message);
    }
});

// ══════════════════════════════════════════════════════════════
//  GET /reject/:id  →  Admin rejects a talent
// ══════════════════════════════════════════════════════════════
app.get("/reject/:id", async (req, res) => {
    try {
        const talent = await Talent.findByIdAndUpdate(req.params.id, { status: "rejected" }, { new: true });
        if (!talent) return res.status(404).send("<h2>❌ Talent not found!</h2>");

        transporter.sendMail({
            from:    process.env.EMAIL_USER,
            to:      talent.email,
            subject: `Talentify — Registration Update, ${talent.name}`,
            html: `
            <div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;padding:30px;border:1px solid #e2e8f0;border-radius:12px;">
                <h2>Hello ${talent.name},</h2>
                <p>Unfortunately we could not verify your payment for Transaction ID: <strong>${talent.transactionId}</strong>.</p>
                <p>Please re-register with a valid payment proof or contact us at syedashumaila686@gmail.com</p>
                <p>— Talentify Team</p>
            </div>`
        }, () => {});

        res.send(`
            <!DOCTYPE html><html><body style="font-family:Arial;text-align:center;padding:50px;">
            <h2>Rejected. Email sent to ${talent.email}</h2>
            <a href="http://localhost:5000">Go to Website</a>
            </body></html>
        `);
    } catch (err) {
        res.status(500).send("Error: " + err.message);
    }
});

// ══════════════════════════════════════════════════════════════
//  GET /talents  →  Return only approved talents
// ══════════════════════════════════════════════════════════════
app.get("/talents", async (req, res) => {
    try {
        const talents = await Talent.find({ status: "approved" })
            .select("-password")
            .sort({ createdAt: -1 });
        res.json(talents);
    } catch (error) {
        res.status(500).json({ message: "Error: " + error.message });
    }
});

// ══════════════════════════════════════════════════════════════
//  GET /admin  →  Admin dashboard (see all registrations)
// ══════════════════════════════════════════════════════════════
app.get("/admin", async (req, res) => {
    try {
        const all      = await Talent.find().sort({ createdAt: -1 });
        const pending  = all.filter(t => t.status === "pending");
        const approved = all.filter(t => t.status === "approved");
        const rejected = all.filter(t => t.status === "rejected");

        const rows = all.map(t => `
            <tr style="background:${t.status==='pending'?'#fefce8':t.status==='approved'?'#f0fdf4':'#fef2f2'}">
                <td style="padding:12px;border:1px solid #e2e8f0;">${t.name}</td>
                <td style="padding:12px;border:1px solid #e2e8f0;">${t.email}</td>
                <td style="padding:12px;border:1px solid #e2e8f0;">${t.skill}</td>
                <td style="padding:12px;border:1px solid #e2e8f0;">${t.country==='pakistan'?'🇵🇰':t.country==='india'?'🇮🇳':'🌐'} ${t.country}</td>
                <td style="padding:12px;border:1px solid #e2e8f0;">${getFee(t.country)}</td>
                <td style="padding:12px;border:1px solid #e2e8f0;">${t.transactionId}</td>
                <td style="padding:12px;border:1px solid #e2e8f0;">
                    <span style="font-weight:bold;color:${t.status==='pending'?'#92400e':t.status==='approved'?'#15803d':'#991b1b'}">
                        ${t.status==='pending'?'⏳ Pending':t.status==='approved'?'✅ Approved':'❌ Rejected'}
                    </span>
                </td>
                <td style="padding:12px;border:1px solid #e2e8f0;">
                    ${t.status==='pending' ? `
                        <a href="/approve/${t._id}" style="background:#22c55e;color:white;padding:6px 12px;border-radius:5px;text-decoration:none;font-size:13px;margin-right:5px;">✅ Approve</a>
                        <a href="/reject/${t._id}"  style="background:#ef4444;color:white;padding:6px 12px;border-radius:5px;text-decoration:none;font-size:13px;">❌ Reject</a>
                    ` : "—"}
                </td>
            </tr>
        `).join("");

        res.send(`
            <!DOCTYPE html><html>
            <head><title>Talentify Admin</title>
            <style>body{font-family:Arial,sans-serif;margin:0;background:#f8fafc;}
            .header{background:#1e293b;color:white;padding:20px 30px;display:flex;justify-content:space-between;align-items:center;}
            .stats{display:flex;gap:20px;padding:25px 30px;flex-wrap:wrap;}
            .stat-box{background:white;padding:20px 30px;border-radius:10px;box-shadow:0 3px 10px rgba(0,0,0,0.08);text-align:center;min-width:130px;}
            .stat-box h3{font-size:32px;margin:0;}
            .stat-box p{color:#64748b;margin:5px 0 0;font-size:14px;}
            .table-wrap{padding:0 30px 30px;overflow-x:auto;}
            table{width:100%;border-collapse:collapse;background:white;border-radius:10px;overflow:hidden;box-shadow:0 3px 10px rgba(0,0,0,0.08);}
            th{background:#1e293b;color:white;padding:14px;text-align:left;font-size:14px;}
            </style></head>
            <body>
            <div class="header">
                <h2>⭐ Talentify — Admin Dashboard</h2>
                <a href="/" style="color:#38bdf8;text-decoration:none;">← Website</a>
            </div>
            <div class="stats">
                <div class="stat-box"><h3 style="color:#0f172a;">${all.length}</h3><p>Total</p></div>
                <div class="stat-box"><h3 style="color:#92400e;">${pending.length}</h3><p>⏳ Pending</p></div>
                <div class="stat-box"><h3 style="color:#15803d;">${approved.length}</h3><p>✅ Approved</p></div>
                <div class="stat-box"><h3 style="color:#991b1b;">${rejected.length}</h3><p>❌ Rejected</p></div>
            </div>
            <div class="table-wrap">
            <table>
                <tr><th>Name</th><th>Email</th><th>Skill</th><th>Country</th><th>Fee</th><th>Transaction ID</th><th>Status</th><th>Actions</th></tr>
                ${rows || "<tr><td colspan='8' style='text-align:center;padding:30px;color:#64748b;'>No registrations yet</td></tr>"}
            </table>
            </div></body></html>
        `);
    } catch (err) {
        res.status(500).send("Error: " + err.message);
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Talentify running at http://localhost:${PORT}`));
