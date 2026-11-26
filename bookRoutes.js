
const express = require("express");
const mongoose = require("mongoose");
const Book = require("../models/book");
const Loan = require("../models/loan");

const router = express.Router();

// COUNTER FOR BOOK CODES
const counterSchema = new mongoose.Schema({
    category: { type: String, unique: true },
    sequence: { type: Number, default: 0 }
});

const Counter = mongoose.models.Counter ||
    mongoose.model("Counter", counterSchema);

// ADD BOOK
router.post("/", async (req, res) => {
    try {
        const { title, author, isbn, category, totalCopies } = req.body;

        if (!title || !author || !isbn || !category || totalCopies === undefined) {
            return res.status(400).json({
                success: false,
                message: "All fields are required",
                data: null
            });
        }

        if (!/^(\d{10}|\d{13})$/.test(String(isbn))) {
            return res.status(400).json({
                success: false,
                message: "ISBN must contain exactly 10 or 13 digits",
                data: null
            });
        }

        if (!Number.isInteger(Number(totalCopies)) ||
            Number(totalCopies) < 1 || Number(totalCopies) > 20) {
            return res.status(400).json({
                success: false,
                message: "Total copies must be between 1 and 20",
                data: null
            });
        }

        const categories = [
            "Fiction", "Science", "History",
            "Technology", "Biography", "Other"
        ];

        if (!categories.includes(category)) {
            return res.status(400).json({
                success: false,
                message: "Invalid category",
                data: null
            });
        }

        const existingBook = await Book.findOne({ isbn: String(isbn) });

        if (existingBook) {
            return res.status(409).json({
                success: false,
                message: "A book with this ISBN already exists",
                data: null
            });
        }

        const counter = await Counter.findOneAndUpdate(
            { category },
            { $inc: { sequence: 1 } },
            { new: true, upsert: true }
        );

        const prefix = category.substring(0, 3).toUpperCase();
        const bookCode = `LB-${prefix}-${String(counter.sequence).padStart(3, "0")}`;

        const book = await Book.create({
            title,
            author,
            isbn: String(isbn),
            category,
            totalCopies: Number(totalCopies),
            availableCopies: Number(totalCopies),
            bookCode
        });

        res.status(201).json({
            success: true,
            message: "Book added successfully",
            data: book
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
            data: null
        });
    }
});

// VIEW BOOKS WITH SEARCH, FILTER AND PAGINATION
router.get("/", async (req, res) => {
    try {
        const { category, available, search } = req.query;
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = 5;

        const filter = {};

        if (category) filter.category = category;
        if (available === "true") filter.availableCopies = { $gt: 0 };

        if (search) {
            filter.$or = [
                { title: { $regex: search, $options: "i" } },
                { author: { $regex: search, $options: "i" } }
            ];
        }

        const totalBooks = await Book.countDocuments(filter);

        const books = await Book.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit);

        res.status(200).json({
            success: true,
            message: "Books fetched successfully",
            data: {
                books,
                currentPage: page,
                totalPages: Math.ceil(totalBooks / limit),
                totalBooks
            }
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
            data: null
        });
    }
});

// DASHBOARD STATISTICS
router.get("/stats/summary", async (req, res) => {
    try {
        const totalTitles = await Book.countDocuments();

        const copyResult = await Book.aggregate([
            { $group: { _id: null, total: { $sum: "$totalCopies" } } }
        ]);

        const issuedCopies = await Loan.countDocuments({ returnDate: null });

        const overdueLoans = await Loan.countDocuments({
            returnDate: null,
            dueDate: { $lt: new Date() }
        });

        const fineResult = await Loan.aggregate([
            { $match: { returnDate: { $ne: null } } },
            { $group: { _id: null, total: { $sum: "$fine" } } }
        ]);

        res.status(200).json({
            success: true,
            message: "Statistics fetched successfully",
            data: {
                totalTitles,
                totalCopies: copyResult[0]?.total || 0,
                issuedCopies,
                overdueLoans,
                totalFineCollected: fineResult[0]?.total || 0
            }
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
            data: null
        });
    }
});

// GET BOOK DETAILS
router.get("/:id", async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);

        if (!book) {
            return res.status(404).json({
                success: false,
                message: "Book not found",
                data: null
            });
        }

        res.status(200).json({
            success: true,
            message: "Book fetched successfully",
            data: book
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid book ID",
            data: null
        });
    }
});

// EDIT BOOK
router.put("/:id", async (req, res) => {
    try {
        const { title, author, totalCopies } = req.body;

        if (!title || !author || totalCopies === undefined ||
            !Number.isInteger(Number(totalCopies)) ||
            Number(totalCopies) < 1 || Number(totalCopies) > 20) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid title, author and total copies (1-20)",
                data: null
            });
        }

        const book = await Book.findById(req.params.id);

        if (!book) {
            return res.status(404).json({
                success: false,
                message: "Book not found",
                data: null
            });
        }

        const issuedCount = await Loan.countDocuments({
            book: book._id,
            returnDate: null
        });

        if (Number(totalCopies) < issuedCount) {
            return res.status(400).json({
                success: false,
                message: "Total copies cannot be less than currently issued copies",
                data: null
            });
        }

        book.title = title;
        book.author = author;
        book.totalCopies = Number(totalCopies);
        book.availableCopies = Number(totalCopies) - issuedCount;

        await book.save();

        res.status(200).json({
            success: true,
            message: "Book updated successfully",
            data: book
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
            data: null
        });
    }
});

// DELETE BOOK
router.delete("/:id", async (req, res) => {
    try {
        const book = await Book.findById(req.params.id);

        if (!book) {
            return res.status(404).json({
                success: false,
                message: "Book not found",
                data: null
            });
        }

        const activeLoan = await Loan.findOne({
            book: book._id,
            returnDate: null
        });

        if (activeLoan) {
            return res.status(400).json({
                success: false,
                message: "Cannot delete a book with unreturned loans",
                data: null
            });
        }

        await Book.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: "Book deleted successfully",
            data: book
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message,
            data: null
        });
    }
});

module.exports = router;
