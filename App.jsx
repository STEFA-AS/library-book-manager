
import { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API = "http://localhost:5000";

function App() {
    const [books, setBooks] = useState([]);
    const [stats, setStats] = useState({});
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [message, setMessage] = useState("");

    const [form, setForm] = useState({
        title: "",
        author: "",
        isbn: "",
        category: "Fiction",
        totalCopies: 1
    });

    const [issueForm, setIssueForm] = useState({
        memberName: "",
        memberId: "",
        issueDate: new Date().toISOString().split("T")[0]
    });

    const [selectedBook, setSelectedBook] = useState(null);
    const [history, setHistory] = useState([]);

    const loadBooks = async () => {
        try {
            const response = await axios.get(`${API}/api/books`, {
                params: { search, category, page }
            });
            setBooks(response.data.data.books);
            setTotalPages(response.data.data.totalPages || 1);
        } catch {
            setMessage("Could not load books");
        }
    };

    const loadStats = async () => {
        try {
            const response = await axios.get(`${API}/api/books/stats/summary`);
            setStats(response.data.data);
        } catch {
            console.log("Statistics loading failed");
        }
    };

    const refresh = () => {
        loadBooks();
        loadStats();
    };

    useEffect(() => {
        refresh();
    }, [search, category, page]);

    const addBook = async (e) => {
        e.preventDefault();
        try {
            await axios.post(`${API}/api/books`, {
                ...form,
                totalCopies: Number(form.totalCopies)
            });
            setMessage("Book added successfully!");
            setForm({
                title: "",
                author: "",
                isbn: "",
                category: "Fiction",
                totalCopies: 1
            });
            refresh();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to add book");
        }
    };

    const issueBook = async (e) => {
        e.preventDefault();
        try {
            await axios.post(`${API}/api/loans/issue/${selectedBook._id}`, issueForm);
            setMessage("Book issued successfully!");
            setSelectedBook(null);
            setIssueForm({
                memberName: "",
                memberId: "",
                issueDate: new Date().toISOString().split("T")[0]
            });
            refresh();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to issue book");
        }
    };

    const showHistory = async (book) => {
        try {
            const response = await axios.get(`${API}/api/loans/book/${book._id}`);
            setHistory(response.data.data);
            setSelectedBook(book);
        } catch {
            setMessage("Could not load loan history");
        }
    };

    const returnBook = async (loanId) => {
        try {
            await axios.post(`${API}/api/loans/return/${loanId}`);
            setMessage("Book returned successfully!");
            if (selectedBook) showHistory(selectedBook);
            refresh();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to return book");
        }
    };

    const deleteBook = async (id) => {
        if (!window.confirm("Are you sure you want to delete this book?")) return;
        try {
            await axios.delete(`${API}/api/books/${id}`);
            setMessage("Book deleted successfully!");
            refresh();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to delete book");
        }
    };

    const editBook = async (book) => {
        const title = window.prompt("Enter book title:", book.title);
        if (title === null) return;
        const author = window.prompt("Enter author:", book.author);
        if (author === null) return;
        const copies = window.prompt("Enter total copies:", book.totalCopies);
        if (copies === null) return;

        try {
            await axios.put(`${API}/api/books/${book._id}`, {
                title,
                author,
                totalCopies: Number(copies)
            });
            setMessage("Book updated successfully!");
            refresh();
        } catch (error) {
            setMessage(error.response?.data?.message || "Unable to update book");
        }
    };

    return (
        <div className="app">
            <header>
                <h1>📚 Library Book Manager</h1>
                <p>Manage books, lending and returns</p>
            </header>

            {message && (
                <div className="message">
                    {message}
                    <button onClick={() => setMessage("")}>✕</button>
                </div>
            )}

            <section className="stats">
                <div className="stat"><h3>{stats.totalTitles || 0}</h3><p>Book Titles</p></div>
                <div className="stat"><h3>{stats.totalCopies || 0}</h3><p>Total Copies</p></div>
                <div className="stat"><h3>{stats.issuedCopies || 0}</h3><p>Issued Copies</p></div>
                <div className="stat"><h3>{stats.overdueLoans || 0}</h3><p>Overdue Loans</p></div>
                <div className="stat"><h3>₹{stats.totalFineCollected || 0}</h3><p>Fine Collected</p></div>
            </section>

            <section className="panel">
                <h2>Add New Book</h2>
                <form onSubmit={addBook} className="book-form">
                    <input placeholder="Book Title" required value={form.title}
                        onChange={e => setForm({ ...form, title: e.target.value })} />
                    <input placeholder="Author" required value={form.author}
                        onChange={e => setForm({ ...form, author: e.target.value })} />
                    <input placeholder="ISBN (10 or 13 digits)" required value={form.isbn}
                        onChange={e => setForm({ ...form, isbn: e.target.value })} />
                    <select value={form.category}
                        onChange={e => setForm({ ...form, category: e.target.value })}>
                        {["Fiction", "Science", "History", "Technology", "Biography", "Other"].map(c =>
                            <option key={c}>{c}</option>
                        )}
                    </select>
                    <input type="number" min="1" max="20" required
                        value={form.totalCopies}
                        onChange={e => setForm({ ...form, totalCopies: e.target.value })} />
                    <button type="submit">Add Book</button>
                </form>
            </section>

            <section className="panel">
                <h2>Books Collection</h2>
                <div className="filters">
                    <input placeholder="Search title or author..."
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1); }} />
                    <select value={category}
                        onChange={e => { setCategory(e.target.value); setPage(1); }}>
                        <option value="">All Categories</option>
                        {["Fiction", "Science", "History", "Technology", "Biography", "Other"].map(c =>
                            <option key={c}>{c}</option>
                        )}
                    </select>
                </div>

                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Book Code</th>
                                <th>Title</th>
                                <th>Author</th>
                                <th>Category</th>
                                <th>Available / Total</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {books.map(book => (
                                <tr key={book._id}>
                                    <td>{book.bookCode}</td>
                                    <td>{book.title}</td>
                                    <td>{book.author}</td>
                                    <td>{book.category}</td>
                                    <td className={book.availableCopies === 0 ? "unavailable" : ""}>
                                        {book.availableCopies} / {book.totalCopies}
                                    </td>
                                    <td className="actions">
                                        <button disabled={book.availableCopies === 0}
                                            onClick={() => setSelectedBook(book)}>Issue</button>
                                        <button onClick={() => editBook(book)}>Edit</button>
                                        <button onClick={() => showHistory(book)}>History</button>
                                        <button onClick={() => deleteBook(book._id)}>Delete</button>
                                    </td>
                                </tr>
                            ))}
                            {books.length === 0 && (
                                <tr><td colSpan="6">No books found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="pagination">
                    <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                    <span>Page {page} of {totalPages}</span>
                    <button disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
                </div>
            </section>

            {selectedBook && history.length === 0 && (
                <section className="panel">
                    <h2>Issue: {selectedBook.title}</h2>
                    <form onSubmit={issueBook} className="book-form">
                        <input placeholder="Member Name" required
                            value={issueForm.memberName}
                            onChange={e => setIssueForm({ ...issueForm, memberName: e.target.value })} />
                        <input placeholder="Member ID" required
                            value={issueForm.memberId}
                            onChange={e => setIssueForm({ ...issueForm, memberId: e.target.value })} />
                        <input type="date" required max={new Date().toISOString().split("T")[0]}
                            value={issueForm.issueDate}
                            onChange={e => setIssueForm({ ...issueForm, issueDate: e.target.value })} />
                        <button type="submit">Confirm Issue</button>
                        <button type="button" onClick={() => setSelectedBook(null)}>Cancel</button>
                    </form>
                </section>
            )}

            {selectedBook && history.length >= 0 && (
                <section className="panel">
                    <h2>Loan History: {selectedBook.title}</h2>
                    <button onClick={() => { setSelectedBook(null); setHistory([]); }}>Close</button>
                    {history.map(loan => (
                        <div className="history-item" key={loan._id}>
                            <p><strong>Member:</strong> {loan.memberName} ({loan.memberId})</p>
                            <p><strong>Issue:</strong> {new Date(loan.issueDate).toLocaleDateString()}</p>
                            <p><strong>Due:</strong> {new Date(loan.dueDate).toLocaleDateString()}</p>
                            <p><strong>Status:</strong>
                                <span className={loan.status === "Overdue" ? "overdue" : "status"}>
                                    {loan.status || (loan.returnDate ? "Returned" : "Issued")}
                                </span>
                            </p>
                            <p><strong>Fine:</strong> ₹{loan.fine}</p>
                            {!loan.returnDate && (
                                <button onClick={() => returnBook(loan._id)}>Return Book</button>
                            )}
                        </div>
                    ))}
                </section>
            )}
        </div>
    );
}

export default App;
