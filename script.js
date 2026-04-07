/**
 * Library Management System - Main JavaScript Files
 * Built with Vanilla JavaScript and LocalStorage.
 */

// ==========================================
// 1. DATA STORAGE & STATE MANAGEMENT (Simulated DB)
// ==========================================
const STORAGE_KEY = 'library_db';

// Initial Database Structure
const initialDB = {
    users: [], // { username, password }
    books: [
         // Seed data
        { id: '1', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', category: 'Classic Fiction' },
        { id: '2', title: '1984', author: 'George Orwell', category: 'Dystopian' },
        { id: '3', title: 'To Kill a Mockingbird', author: 'Harper Lee', category: 'Classic Fiction' }
    ], 
    borrowed: [], // { id, userId, bookId, dueDate, returnDate: null }
    currentUser: null // Stores username of logged-in user, or 'admin'
};

// Retrieve DB from LocalStorage or initialize it
function getDB() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : initialDB;
}

// Save DB to LocalStorage
function saveDB(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

// ==========================================
// 2. UI UTILITIES & NAVIGATION
// ==========================================
const app = {
    // Switch between main views (Login, Dashboards)
    navigate: (viewId) => {
        document.querySelectorAll('.view').forEach(el => el.classList.remove('active-view'));
        document.getElementById(viewId).classList.add('active-view');
        
        // Setup initial view state
        if (viewId === 'view-admin-dashboard') {
            admin.init();
        } else if (viewId === 'view-user-dashboard') {
            user.init();
        }
    },
    
    // Switch between tabs within a dashboard
    switchTab: (role, tabName) => {
        // Update Nav buttons
        document.querySelectorAll(`#view-${role}-dashboard .nav-btn`).forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
        
        // Update Tab Content
        document.querySelectorAll(`#view-${role}-dashboard .tab-pane`).forEach(pane => {
            pane.classList.remove('active-tab');
        });
        document.getElementById(`${role}-tab-${tabName}`).classList.add('active-tab');
    },

    // Modal helpers
    openModal: (modalId) => {
        document.getElementById(modalId).classList.remove('hidden');
    },
    closeModal: (modalId) => {
        document.getElementById(modalId).classList.add('hidden');
    },

    // Notification UI System (Toast Alerts)
    notify: (message, type = 'success') => {
        const container = document.getElementById('notification-container');
        const alert = document.createElement('div');
        alert.className = `notification ${type}`;
        alert.innerText = message;
        
        container.appendChild(alert);
        
        // Remove after 3 seconds
        setTimeout(() => {
            alert.classList.add('fade-out');
            setTimeout(() => alert.remove(), 300);
        }, 3000);
    },

    // Theme logic
    initTheme: () => {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
    },

    toggleTheme: () => {
        const root = document.documentElement;
        const newTheme = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    }
};

// ==========================================
// 3. AUTHENTICATION SYSTEM
// ==========================================
const auth = {
    // Check if user is already logged in on page load
    checkSession: () => {
        const db = getDB();
        if (db.currentUser === 'admin') {
            app.navigate('view-admin-dashboard');
        } else if (db.currentUser) {
            app.navigate('view-user-dashboard');
        } else {
            app.navigate('view-selection');
        }
    },

    // Admin Login logic
    loginAdmin: (e) => {
        e.preventDefault();
        const userVal = document.getElementById('admin-username').value;
        const passVal = document.getElementById('admin-password').value;

        // Hardcoded admin credentials
        if (userVal === 'admin' && passVal === 'admin123') {
            const db = getDB();
            db.currentUser = 'admin';
            saveDB(db);
            e.target.reset(); // clear form
            app.navigate('view-admin-dashboard');
            app.notify('Welcome Admin', 'success');
        } else {
            app.notify('Invalid admin credentials', 'error');
        }
    },

    // User Signup Logic
    registerUser: (e) => {
        e.preventDefault();
        const userVal = document.getElementById('signup-username').value.trim();
        const passVal = document.getElementById('signup-password').value;

        if (userVal === 'admin') {
            app.notify('Username "admin" is reserved!', 'error');
            return;
        }

        const db = getDB();
        const exists = db.users.find(u => u.username === userVal);
        
        if (exists) {
            app.notify('Username already taken', 'error');
        } else {
            db.users.push({ username: userVal, password: passVal });
            saveDB(db);
            e.target.reset();
            app.navigate('view-user-login');
            app.notify('Account created successfully. Please login.', 'success');
        }
    },

    // User Login Logic
    loginUser: (e) => {
        e.preventDefault();
        const userVal = document.getElementById('login-username').value.trim();
        const passVal = document.getElementById('login-password').value;

        const db = getDB();
        const userObj = db.users.find(u => u.username === userVal && u.password === passVal);

        if (userObj) {
            db.currentUser = userObj.username;
            saveDB(db);
            e.target.reset();
            app.navigate('view-user-dashboard');
            app.notify(`Welcome, ${userObj.username}`, 'success');
        } else {
            app.notify('Invalid username or password', 'error');
        }
    },

    // Global Logout
    logout: () => {
        const db = getDB();
        db.currentUser = null;
        saveDB(db);
        app.navigate('view-selection');
        app.notify('Logged out successfully', 'success');
    }
};

// ==========================================
// 4. ADMIN FEATURES
// ==========================================
const admin = {
    init: () => {
        app.switchTab('admin', 'inventory');
        admin.renderBooks();
        admin.renderBorrowed();
        admin.updateStats();
    },

    updateStats: () => {
        const db = getDB();
        const total = db.books.length;
        // Count active borrows (returned is null)
        const activelyBorrowed = db.borrowed.filter(b => b.returnDate === null).length;
        const avail = total - activelyBorrowed;

        document.getElementById('stat-total').innerText = total;
        document.getElementById('stat-avail').innerText = avail;
        document.getElementById('stat-borrow').innerText = activelyBorrowed;
    },

    showAddBookModal: () => {
        document.getElementById('book-form').reset();
        document.getElementById('book-id').value = ''; // Empty ID means new book
        document.getElementById('book-modal-title').innerText = 'Add New Book';
        app.openModal('book-modal');
    },

    editBook: (bookId) => {
        const db = getDB();
        const book = db.books.find(b => b.id === bookId);
        if (book) {
            document.getElementById('book-id').value = book.id;
            document.getElementById('book-title').value = book.title;
            document.getElementById('book-author').value = book.author;
            document.getElementById('book-category').value = book.category || '';
            document.getElementById('book-modal-title').innerText = 'Edit Book';
            app.openModal('book-modal');
        }
    },

    handleBookSubmit: (e) => {
        e.preventDefault();
        const idVal = document.getElementById('book-id').value;
        const titleVal = document.getElementById('book-title').value.trim();
        const authorVal = document.getElementById('book-author').value.trim();
        const categoryVal = document.getElementById('book-category').value.trim();

        const db = getDB();

        if (idVal) {
            // Edit existing
            const index = db.books.findIndex(b => b.id === idVal);
            if (index !== -1) {
                db.books[index] = { ...db.books[index], title: titleVal, author: authorVal, category: categoryVal };
                app.notify('Book updated successfully', 'success');
            }
        } else {
            // Add new
            const newId = Date.now().toString(); // simple unique ID
            db.books.push({ id: newId, title: titleVal, author: authorVal, category: categoryVal });
            app.notify('Book added successfully', 'success');
        }

        saveDB(db);
        app.closeModal('book-modal');
        admin.renderBooks();
        admin.updateStats();
    },

    deleteBook: (bookId) => {
        if (!confirm('Are you sure you want to delete this book?')) return;
        
        const db = getDB();
        
        // Prevent deleting if currently borrowed
        const isBorrowed = db.borrowed.some(b => b.bookId === bookId && b.returnDate === null);
        if (isBorrowed) {
            app.notify('Cannot delete a book that is currently borrowed!', 'error');
            return;
        }

        db.books = db.books.filter(b => b.id !== bookId);
        // Clean up history
        db.borrowed = db.borrowed.filter(b => b.bookId !== bookId);
        
        saveDB(db);
        app.notify('Book deleted', 'success');
        admin.renderBooks();
        admin.updateStats();
    },

    renderBooks: () => {
        const db = getDB();
        const tbody = document.getElementById('admin-books-tbody');
        const searchTerm = document.getElementById('admin-search').value.toLowerCase();
        
        tbody.innerHTML = '';

        // Filter and render
        db.books.forEach(book => {
            if (book.title.toLowerCase().includes(searchTerm) || book.author.toLowerCase().includes(searchTerm)) {
                
                // Determine status
                const isBorrowed = db.borrowed.some(b => b.bookId === book.id && b.returnDate === null);
                const statusBadge = isBorrowed 
                    ? `<span class="badge borrowed">Borrowed</span>` 
                    : `<span class="badge available">Available</span>`;

                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${book.id}</td>
                    <td><strong>${book.title}</strong></td>
                    <td>${book.author}</td>
                    <td>${book.category || 'N/A'}</td>
                    <td>${statusBadge}</td>
                    <td>
                        <button class="btn btn-outline" onclick="admin.editBook('${book.id}')" style="padding: 0.3rem 0.6rem; font-size: 0.8rem;">Edit</button>
                        <button class="btn btn-danger" onclick="admin.deleteBook('${book.id}')" style="padding: 0.3rem 0.6rem; font-size: 0.8rem; margin-left: 0.5rem;">Delete</button>
                    </td>
                `;
                tbody.appendChild(tr);
            }
        });
    },

    renderBorrowed: () => {
        const db = getDB();
        const tbody = document.getElementById('admin-borrowed-tbody');
        tbody.innerHTML = '';

        // Show all active bindings first, then history
        db.borrowed.forEach(record => {
            const book = db.books.find(b => b.id === record.bookId);
            if (!book) return;

            const isReturned = record.returnDate !== null;
            const statusBadge = isReturned 
                ? `<span class="badge available">Returned</span>` 
                : `<span class="badge borrowed">Active</span>`;
            
            // Check overdue
            let overdueNote = "";
            if (!isReturned) {
                const due = new Date(record.dueDate);
                const now = new Date();
                if (now > due) {
                    overdueNote = `<span class="badge overdue" style="margin-left: 0.5rem">Overdue</span>`;
                }
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${book.id}</td>
                <td><strong>${book.title}</strong></td>
                <td>@${record.userId}</td>
                <td>${record.dueDate} ${overdueNote}</td>
                <td>${statusBadge}</td>
            `;
            tbody.appendChild(tr);
        });
    }
};

// ==========================================
// 5. USER FEATURES
// ==========================================
const user = {
    init: () => {
        const db = getDB();
        document.getElementById('logged-in-user').innerText = db.currentUser;
        app.switchTab('user', 'browse');
        user.checkDeadlines(); // Check for overdue/near deadline books to alert user
        user.renderAvailableBooks();
        user.renderMyBooks();
    },

    // Restrict max 3 logic
    getActiveBorrowCount: (db) => {
        return db.borrowed.filter(b => b.userId === db.currentUser && b.returnDate === null).length;
    },

    openBorrowModal: (bookId, bookTitle) => {
        const db = getDB();
        const activeCount = user.getActiveBorrowCount(db);
        
        if (activeCount >= 3) {
            app.notify('You have reached the limit of 3 borrowed books.', 'warning');
            return;
        }

        document.getElementById('borrow-book-id').value = bookId;
        document.getElementById('borrow-book-title').innerText = bookTitle;
        
        // Default Due date to 7 days from now
        const defaultDate = new Date();
        defaultDate.setDate(defaultDate.getDate() + 7);
        document.getElementById('borrow-date').value = defaultDate.toISOString().split('T')[0];
        
        // Min date is tomorrow
        const minDate = new Date();
        minDate.setDate(minDate.getDate() + 1);
        document.getElementById('borrow-date').min = minDate.toISOString().split('T')[0];

        app.openModal('borrow-modal');
    },

    handleBorrowSubmit: (e) => {
        e.preventDefault();
        const db = getDB();
        const bookId = document.getElementById('borrow-book-id').value;
        const dueDate = document.getElementById('borrow-date').value;

        // Verify active count again just in case
        if (user.getActiveBorrowCount(db) >= 3) {
            app.notify('Borrow limit reached!', 'error');
            app.closeModal('borrow-modal');
            return;
        }

        // Add borrowed record
        const record = {
            id: Date.now().toString(),
            userId: db.currentUser,
            bookId: bookId,
            borrowDate: new Date().toISOString().split('T')[0],
            dueDate: dueDate,
            returnDate: null
        };

        db.borrowed.push(record);
        saveDB(db);

        app.closeModal('borrow-modal');
        app.notify('Book borrowed successfully!', 'success');
        
        user.renderAvailableBooks();
        user.renderMyBooks();
    },

    returnBook: (borrowId) => {
        const db = getDB();
        const record = db.borrowed.find(b => b.id === borrowId);
        
        if (record && record.userId === db.currentUser) {
            record.returnDate = new Date().toISOString().split('T')[0];
            saveDB(db);
            app.notify('Book returned', 'success');
            user.renderAvailableBooks();
            user.renderMyBooks();
        }
    },

    renderAvailableBooks: () => {
        const db = getDB();
        const grid = document.getElementById('user-books-grid');
        const searchTerm = document.getElementById('user-search').value.toLowerCase();
        
        grid.innerHTML = '';

        db.books.forEach(book => {
            if (book.title.toLowerCase().includes(searchTerm) || book.author.toLowerCase().includes(searchTerm)) {
                // Check if available
                const isBorrowed = db.borrowed.some(b => b.bookId === book.id && b.returnDate === null);
                
                const statusBadge = isBorrowed 
                    ? `<span class="badge borrowed">Borrowed</span>`
                    : `<span class="badge available">Available</span>`;

                const actionBtn = isBorrowed
                    ? `<button class="btn btn-secondary btn-block" disabled>Currently Unavailable</button>`
                    : `<button class="btn btn-primary btn-block" onclick="user.openBorrowModal('${book.id}', '${book.title.replace(/'/g, "\\'")}')">Borrow Book</button>`;

                const card = document.createElement('div');
                card.className = 'book-card';
                card.innerHTML = `
                    <div class="book-info">
                        <h4>${book.title}</h4>
                        <p>By ${book.author} &bull; <em>${book.category || 'Uncategorized'}</em></p>
                        ${statusBadge}
                    </div>
                    <div class="book-actions">
                        ${actionBtn}
                    </div>
                `;
                grid.appendChild(card);
            }
        });

        if (grid.innerHTML === '') {
            grid.innerHTML = '<p style="color:var(--text-muted); grid-column: 1 / -1;">No available books found matching your search.</p>';
        }
    },

    renderMyBooks: () => {
        const db = getDB();
        const grid = document.getElementById('user-mybooks-grid');
        const searchInput = document.getElementById('user-mybooks-search');
        const searchTerm = searchInput ? searchInput.value.toLowerCase() : '';
        grid.innerHTML = '';

        const activeBorrows = db.borrowed.filter(b => b.userId === db.currentUser && b.returnDate === null);
        document.getElementById('user-borrow-count').innerText = activeBorrows.length;

        if (activeBorrows.length === 0) {
            grid.innerHTML = '<p style="color:var(--text-muted); grid-column: 1 / -1;">You have no active borrowed books.</p>';
            return;
        }

        let foundAny = false;

        activeBorrows.forEach(record => {
            const book = db.books.find(b => b.id === record.bookId);
            if (!book) return;

            if (searchTerm && !book.title.toLowerCase().includes(searchTerm) && !book.author.toLowerCase().includes(searchTerm)) {
                return;
            }

            foundAny = true;

            // Date math
            const bDate = new Date(record.borrowDate);
            const dDate = new Date(record.dueDate);
            const today = new Date();
            
            let dateStatus = `<span class="badge borrowed">Due: ${record.dueDate}</span>`;
            if (today > dDate) {
                dateStatus = `<span class="badge overdue">Overdue! (Due: ${record.dueDate})</span>`;
            }

            const card = document.createElement('div');
            card.className = 'book-card';
            card.innerHTML = `
                <div class="book-info">
                    <h4>${book.title}</h4>
                    <p>By ${book.author} &bull; <em>${book.category || 'Uncategorized'}</em></p>
                    <p style="font-size: 0.8rem; margin: 0.5rem 0;">Borrowed: ${record.borrowDate}</p>
                    ${dateStatus}
                </div>
                <div class="book-actions">
                    <button class="btn btn-outline btn-block" onclick="user.returnBook('${record.id}')">Return Book</button>
                </div>
            `;
            grid.appendChild(card);
        });

        if (!foundAny && activeBorrows.length > 0) {
            grid.innerHTML = '<p style="color:var(--text-muted); grid-column: 1 / -1;">No borrowed books found matching your search.</p>';
        }
    },

    checkDeadlines: () => {
        const db = getDB();
        const activeBorrows = db.borrowed.filter(b => b.userId === db.currentUser && b.returnDate === null);
        const today = new Date();
        today.setHours(0,0,0,0);

        let alerted = false;

        activeBorrows.forEach(record => {
            const due = new Date(record.dueDate);
            due.setHours(0,0,0,0);
            
            const diffTime = Math.abs(due - today);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 

            if (due < today) {
                setTimeout(() => app.notify(`Overdue Book: You missed the deadline for a book!`, 'error'), alerted ? 1500 : 500);
                alerted = true;
            } else if (diffDays <= 2) {
                setTimeout(() => app.notify(`Reminder: A book is due in ${diffDays} day(s)!`, 'warning'), alerted ? 1500 : 500);
                alerted = true;
            }
        });
    }
};

// ==========================================
// 6. INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // Determine which view to show
    app.initTheme();
    auth.checkSession();
});
