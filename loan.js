
const mongoose = require("mongoose");

const loanSchema = new mongoose.Schema({

    book: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Book",
        required: true
    },

    memberName: {
        type: String,
        required: true,
        trim: true
    },

    memberId: {
        type: String,
        required: true,
        trim: true
    },

    issueDate: {
        type: Date,
        required: true
    },

    dueDate: {
        type: Date,
        required: true
    },

    returnDate: {
        type: Date,
        default: null
    },

    fine: {
        type: Number,
        default: 0,
        min: 0
    }

}, { timestamps: true });

module.exports = mongoose.model("Loan", loanSchema);
