
const mongoose = require("mongoose");

const bookSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },

    author: {
        type: String,
        required: true,
        trim: true
    },

    isbn: {
        type: String,
        required: true,
        unique: true,
        match: [/^(\d{10}|\d{13})$/, "ISBN must contain exactly 10 or 13 digits"]
    },

    category: {
        type: String,
        required: true,
        enum: ["Fiction", "Science", "History", "Technology", "Biography", "Other"]
    },

    totalCopies: {
        type: Number,
        required: true,
        min: 1,
        max: 20
    },

    availableCopies: {
        type: Number,
        required: true,
        min: 0
    },

    bookCode: {
        type: String,
        required: true,
        unique: true
    }

}, { timestamps: true });

module.exports = mongoose.model("Book", bookSchema);
