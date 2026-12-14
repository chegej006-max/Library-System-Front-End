// ======================================
// SYSTEM SETTINGS
// ======================================

const BORROWING_DAYS = 30;
const DAILY_FINE = 200;
const LOST_BOOK_FINE = 2000;

const ADMIN_PASSCODE = "dekutlib";

let currentUser = null;
let adminAuthenticated = false;


// ======================================
// LOCAL STORAGE
// ======================================

function saveData(key, value) {

    localStorage.setItem(key, value);

}


function readData(key) {

    return localStorage.getItem(key) || "";

}


function pack(fields) {

    return fields.map(value =>
        encodeURIComponent(String(value ?? ""))
    ).join("|");

}


function unpack(record) {

    return record.split("|").map(value =>
        decodeURIComponent(value)
    );

}


function getRecords(key) {

    const data = readData(key);

    if (!data) return [];

    return data.split("\n").filter(Boolean).map(unpack);

}


function setRecords(key, records) {

    const data = records.map(pack).join("\n");

    saveData(key, data);

}


// ======================================
// INITIAL DATA
// ======================================

function initializeLibrary() {

    if (!readData("library_books")) {

        const books = [

            ["1", "Introduction to Programming", "John Smith",
                "Programming", "5", "5", ""],

            ["2", "Computer Networking", "Andrew Tanenbaum",
                "Technology", "4", "4", ""],

            ["3", "Database Systems", "Thomas Connolly",
                "Technology", "5", "5", ""],

            ["4", "Financial Management", "Eugene Brigham",
                "Business", "4", "4", ""],

            ["5", "Engineering Mathematics", "K.A. Stroud",
                "Mathematics", "3", "3", ""],

            ["6", "Principles of Physics", "David Halliday",
                "Science", "4", "4", ""]

        ];

        setRecords("library_books", books);

    }

    if (!readData("library_users")) {
        setRecords("library_users", []);
    }

    if (!readData("library_borrowed")) {
        setRecords("library_borrowed", []);
    }

    if (!readData("library_payments")) {
        setRecords("library_payments", []);
    }

}


// ======================================
// NOTIFICATIONS
// ======================================

function notify(message) {

    const box = document.getElementById("notification");

    box.textContent = message;

    box.style.display = "block";

    clearTimeout(box.timer);

    box.timer = setTimeout(() => {

        box.style.display = "none";

    }, 3500);

}


// ======================================
// PAGE NAVIGATION
// ======================================

function showPage(pageId) {

    if (pageId === "dashboard" && !currentUser) {

        notify("Please log in first.");

        pageId = "login";

    }

    if (pageId === "adminPanel" && !adminAuthenticated) {

        return;

    }

    document.querySelectorAll(".page").forEach(page => {

        page.classList.remove("active");

    });

    document.getElementById(pageId).classList.add("active");

    if (pageId === "catalogue") {
        displayBooks();
    }

    if (pageId === "dashboard") {
        updateDashboard();
    }

    if (pageId === "adminPanel") {
        updateAdminPanel();
    }

    window.scrollTo(0, 0);

}


// ======================================
// USER REGISTRATION
// ======================================

function register(event) {

    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();

    const regNumber = document.getElementById("registerNumber").value.trim();

    const email = document.getElementById("registerEmail").value.trim().toLowerCase();

    const password = document.getElementById("registerPassword").value;

    const users = getRecords("library_users");

    const exists = users.some(user =>
        user[2] === email || user[1] === regNumber
    );

    if (exists) {

        notify("Account already exists.");

        return;

    }

    users.push([
        name,
        regNumber,
        email,
        password
    ]);

    setRecords("library_users", users);

    document.querySelector("#register form").reset();

    notify("Registration successful. Please log in.");

    showPage("login");

}


// ======================================
// USER LOGIN
// ======================================

function login(event) {

    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();

    const password = document.getElementById("loginPassword").value;

    const users = getRecords("library_users");

    const user = users.find(item =>
        item[2] === email && item[3] === password
    );

    if (!user) {

        notify("Incorrect email or password.");

        return;

    }

    currentUser = user;

    notify("Welcome, " + user[0]);

    document.querySelector("#login form").reset();

    showPage("dashboard");

}


// ======================================
// LOGOUT
// ======================================

function logout() {

    currentUser = null;

    notify("You have logged out.");

    showPage("home");

}


// ======================================
// BOOK MANAGEMENT
// ======================================

function getBooks() {

    return getRecords("library_books");

}


function displayBooks() {

    const container = document.getElementById("bookContainer");

    if (!container) return;

    const search = document.getElementById("searchInput").value.toLowerCase();

    const category = document.getElementById("categoryFilter").value;

    const books = getBooks();

    container.innerHTML = "";

    const filtered = books.filter(book => {

        const matchesSearch =
            book[1].toLowerCase().includes(search) ||
            book[2].toLowerCase().includes(search);

        const matchesCategory =
            category === "All" || book[3] === category;

        return matchesSearch && matchesCategory;

    });

    if (filtered.length === 0) {

        container.innerHTML = "<p>No books found.</p>";

        return;

    }

    filtered.forEach(book => {

        const card = document.createElement("div");

        card.className = "book-card";

        const image = book[6] ||
            "https://images.unsplash.com/photo-1544947950-fa07a98d237f";

        const img = document.createElement("img");

        img.src = image;

        img.alt = book[1];

        const details = document.createElement("div");

        details.className = "book-details";

        const title = document.createElement("h3");

        title.textContent = book[1];

        const author = document.createElement("p");

        author.textContent = "Author: " + book[2];

        const type = document.createElement("p");

        type.textContent = "Category: " + book[3];

        const available = document.createElement("p");

        available.textContent =
            "Available copies: " + book[5];

        const button = document.createElement("button");

        button.textContent = "Borrow Book";

        button.addEventListener("click", () => borrowBook(book[0]));

        details.append(title, author, type, available, button);

        card.append(img, details);

        container.appendChild(card);

    });

}


// ======================================
// BORROW BOOK
// ======================================

function borrowBook(bookId) {

    if (!currentUser) {

        notify("Please log in to borrow books.");

        showPage("login");

        return;

    }

    const books = getBooks();

    const book = books.find(item => item[0] === String(bookId));

    if (!book || Number(book[5]) <= 0) {

        notify("Book is currently unavailable.");

        return;

    }

    const borrowed = getRecords("library_borrowed");

    const alreadyBorrowed = borrowed.some(item =>
        item[1] === currentUser[2] &&
        item[2] === String(bookId) &&
        item[7] === "Borrowed"
    );

    if (alreadyBorrowed) {

        notify("You have already borrowed this book.");

        return;

    }

    const borrowedDate = new Date();

    const dueDate = new Date(borrowedDate);

    dueDate.setDate(dueDate.getDate() + BORROWING_DAYS);

    const record = [

        Date.now().toString(),
        currentUser[2],
        bookId,
        borrowedDate.toISOString(),
        dueDate.toISOString(),
        "0",
        "0",
        "Borrowed"

    ];

    borrowed.push(record);

    setRecords("library_borrowed", borrowed);

    book[5] = String(Number(book[5]) - 1);

    setRecords("library_books", books);

    notify("Book borrowed successfully. Return within 30 days.");

    displayBooks();

}


// ======================================
// DATE CALCULATIONS
// ======================================

function daysBetween(first, second) {

    const oneDay = 86400000;

    const firstDate = new Date(first);

    const secondDate = new Date(second);

    firstDate.setHours(0, 0, 0, 0);

    secondDate.setHours(0, 0, 0, 0);

    return Math.round((secondDate - firstDate) / oneDay);

}


function getFine(record) {

    const today = new Date();

    const dueDate = new Date(record[4]);

    const overdue = Math.max(0, daysBetween(dueDate, today));

    return overdue * DAILY_FINE;

}


// ======================================
// RETURN BOOK
// ======================================

function returnBook(recordId) {

    if (!currentUser) return;

    const borrowed = getRecords("library_borrowed");

    const record = borrowed.find(item =>
        item[0] === String(recordId) &&
        item[1] === currentUser[2] &&
        item[7] === "Borrowed"
    );

    if (!record) return;

    const fine = getFine(record);

    if (fine > 0) {

        const proceed = confirm(
            "Your late return fine is KSh " + fine +
            ". Do you want to record payment and return the book?"
        );

        if (!proceed) return;

        record[5] = String(fine);

        record[6] = "Paid";

        const payments = getRecords("library_payments");

        const books = getBooks();

        const book = books.find(item => item[0] === record[2]);

        payments.push([

            currentUser[2],
            record[2],
            fine,
            "Late return",
            new Date().toISOString()

        ]);

        setRecords("library_payments", payments);

    }

    record[7] = "Returned";

    const books = getBooks();

    const book = books.find(item => item[0] === record[2]);

    if (book) {

        book[5] = String(Number(book[5]) + 1);

        setRecords("library_books", books);

    }

    setRecords("library_borrowed", borrowed);

    notify("Book returned successfully.");

    updateDashboard();

}


// ======================================
// LOST BOOK
// ======================================

function reportLost(recordId) {

    if (!currentUser) return;

    const borrowed = getRecords("library_borrowed");

    const record = borrowed.find(item =>
        item[0] === String(recordId) &&
        item[1] === currentUser[2] &&
        item[7] === "Borrowed"
    );

    if (!record) return;

    const proceed = confirm(
        "Reporting this book as lost will add a KSh 2,000 fine. Continue?"
    );

    if (!proceed) return;

    record[5] = String(LOST_BOOK_FINE);

    record[6] = "Unpaid";

    record[7] = "Lost";

    const payments = getRecords("library_payments");

    payments.push([

        currentUser[2],
        record[2],
        LOST_BOOK_FINE,
        "Lost book fine",
        new Date().toISOString()

    ]);

    setRecords("library_payments", payments);

    setRecords("library_borrowed", borrowed);

    notify("Lost book recorded. Fine: KSh 2,000.");

    updateDashboard();

}


// ======================================
// STUDENT DASHBOARD
// ======================================

function updateDashboard() {

    if (!currentUser) return;

    document.getElementById("studentWelcome").textContent =
        "Welcome, " + currentUser[0];

    const borrowed = getRecords("library_borrowed");

    const books = getBooks();

    const payments = getRecords("library_payments");

    const myBooks = borrowed.filter(item =>
        item[1] === currentUser[2] &&
        item[7] === "Borrowed"
    );

    const overdue = myBooks.filter(item =>
        getFine(item) > 0
    );

    const totalFine = myBooks.reduce((sum, item) => {

        return sum + getFine(item);

    }, 0);

    document.getElementById("borrowedCount").textContent =
        myBooks.length;

    document.getElementById("overdueCount").textContent =
        overdue.length;

    document.getElementById("outstandingFine").textContent =
        "KES " + totalFine;

    const table = document.getElementById("borrowedTable");

    table.innerHTML = "";

    myBooks.forEach(record => {

        const book = books.find(item =>
            item[0] === record[2]
        );

        if (!book) return;

        const remaining = daysBetween(new Date(), record[4]);

        const fine = getFine(record);

        const row = document.createElement("tr");

        const values = [

            book[1],

            new Date(record[3]).toLocaleDateString(),

            new Date(record[4]).toLocaleDateString(),

            remaining > 0 ? remaining : "Overdue",

            "KES " + fine

        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        const action = document.createElement("td");

        const returnButton = document.createElement("button");

        returnButton.textContent = "Return";

        returnButton.onclick = () => returnBook(record[0]);

        const lostButton = document.createElement("button");

        lostButton.textContent = "Lost";

        lostButton.style.background = "#a52b2b";

        lostButton.onclick = () => reportLost(record[0]);

        action.append(returnButton, lostButton);

        row.appendChild(action);

        table.appendChild(row);

    });


    // PAYMENT HISTORY

    const paymentTable = document.getElementById("paymentTable");

    paymentTable.innerHTML = "";

    payments.filter(item =>
        item[0] === currentUser[2]
    ).forEach(payment => {

        const book = books.find(item =>
            item[0] === payment[1]
        );

        const row = document.createElement("tr");

        [

            book ? book[1] : "Removed Book",

            "KES " + payment[2],

            payment[3],

            new Date(payment[4]).toLocaleDateString()

        ].forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        paymentTable.appendChild(row);

    });

}


// ======================================
// ADMINISTRATION
// ======================================

function openAdmin() {

    if (adminAuthenticated) {

        showPage("adminPanel");

    } else {

        document.getElementById("adminModal").style.display = "flex";

    }

}


function closeModal(id) {

    document.getElementById(id).style.display = "none";

}


function adminLogin(event) {

    event.preventDefault();

    const password = document.getElementById("adminPassword").value;

    if (password === ADMIN_PASSCODE) {

        adminAuthenticated = true;

        document.getElementById("adminPassword").value = "";

        closeModal("adminModal");

        notify("Administrator access granted.");

        showPage("adminPanel");

    } else {

        notify("Incorrect administrator passcode.");

    }

}


function adminLogout() {

    adminAuthenticated = false;

    notify("Administration session closed.");

    showPage("home");

}


// ======================================
// ADD BOOK
// ======================================

function addBook(event) {

    event.preventDefault();

    if (!adminAuthenticated) return;

    const title = document.getElementById("bookTitle").value.trim();

    const author = document.getElementById("bookAuthor").value.trim();

    const category = document.getElementById("bookCategory").value;

    const copies = Number(document.getElementById("bookCopies").value);

    const imageInput = document.getElementById("bookImage");

    if (!title || !author || copies < 1) {

        notify("Please enter valid book details.");

        return;

    }

    const books = getBooks();

    const file = imageInput.files[0];

    if (file && !file.type.startsWith("image/")) {

        notify("Please select a valid image.");

        return;

    }

    if (file && file.size > 1500000) {

        notify("Please select an image smaller than 1.5 MB.");

        return;

    }

    function finishAdding(image) {

        books.push([

            Date.now().toString(),

            title,

            author,

            category,

            String(copies),

            String(copies),

            image

        ]);

        setRecords("library_books", books);

        document.getElementById("addBookForm").reset();

        notify("Book added successfully.");

        updateAdminPanel();

    }

    if (file) {

        const reader = new FileReader();

        reader.onload = function() {

            finishAdding(reader.result);

        };

        reader.readAsDataURL(file);

    } else {

        finishAdding("");

    }

}


// ======================================
// REMOVE BOOK
// ======================================

function removeBook(bookId) {

    if (!adminAuthenticated) return;

    const borrowed = getRecords("library_borrowed");

    const inUse = borrowed.some(record =>
        record[2] === String(bookId) &&
        record[7] === "Borrowed"
    );

    if (inUse) {

        notify("This book currently has active borrowing records.");

        return;

    }

    const proceed = confirm("Are you sure you want to remove this book?");

    if (!proceed) return;

    const books = getBooks().filter(book =>
        book[0] !== String(bookId)
    );

    setRecords("library_books", books);

    notify("Book removed successfully.");

    updateAdminPanel();

}


// ======================================
// ADMIN DASHBOARD
// ======================================

function updateAdminPanel() {

    if (!adminAuthenticated) return;

    const books = getBooks();

    const users = getRecords("library_users");

    const borrowed = getRecords("library_borrowed");

    const payments = getRecords("library_payments");

    document.getElementById("totalBooks").textContent =
        books.reduce((sum, book) => sum + Number(book[4]), 0);

    document.getElementById("totalStudents").textContent =
        users.length;

    document.getElementById("totalBorrowed").textContent =
        borrowed.filter(item => item[7] === "Borrowed").length;


    // BOOK TABLE

    const bookTable = document.getElementById("adminBookTable");

    bookTable.innerHTML = "";

    books.forEach(book => {

        const row = document.createElement("tr");

        [

            book[1],

            book[2],

            book[3],

            book[5]

        ].forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        const action = document.createElement("td");

        const button = document.createElement("button");

        button.textContent = "Remove";

        button.style.background = "#a52b2b";

        button.onclick = () => removeBook(book[0]);

        action.appendChild(button);

        row.appendChild(action);

        bookTable.appendChild(row);

    });


    // BORROWING TABLE

    const borrowingTable = document.getElementById("adminBorrowedTable");

    borrowingTable.innerHTML = "";

    borrowed.forEach(record => {

        const user = users.find(item =>
            item[2] === record[1]
        );

        const book = books.find(item =>
            item[0] === record[2]
        );

        const row = document.createElement("tr");

        [

            user ? user[0] : record[1],

            book ? book[1] : "Removed Book",

            new Date(record[3]).toLocaleDateString(),

            new Date(record[4]).toLocaleDateString(),

            record[7]

        ].forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        borrowingTable.appendChild(row);

    });


    // PAYMENT TABLE

    const paymentTable = document.getElementById("adminPaymentTable");

    paymentTable.innerHTML = "";

    payments.forEach(payment => {

        const user = users.find(item =>
            item[2] === payment[0]
        );

        const book = books.find(item =>
            item[0] === payment[1]
        );

        const row = document.createElement("tr");

        [

            user ? user[0] : payment[0],

            book ? book[1] : "Removed Book",

            "KES " + payment[2],

            payment[3],

            new Date(payment[4]).toLocaleDateString()

        ].forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        paymentTable.appendChild(row);

    });

}


// ======================================
// APPLICATION STARTUP
// ======================================

document.addEventListener("DOMContentLoaded", function() {

    initializeLibrary();

    displayBooks();

    showPage("home");

});