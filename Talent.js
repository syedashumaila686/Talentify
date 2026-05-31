const mongoose = require("mongoose");

const talentSchema = new mongoose.Schema({
    name:          { type: String, required: true },
    email:         { type: String, required: true, unique: true },
    password:      { type: String, required: true },
    whatsapp:      { type: String, required: true },
    skill:         { type: String, required: true },
    area:          { type: String, required: true },
    country:       { type: String, required: true, enum: ["pakistan", "india", "foreign"] },
    aboutTalent:   { type: String, required: true },
    transactionId: { type: String, required: true },
    paymentProof:  { type: String },
    status:        { type: String, default: "pending", enum: ["pending", "approved", "rejected"] }
}, { timestamps: true });

module.exports = mongoose.model("Talent", talentSchema);
