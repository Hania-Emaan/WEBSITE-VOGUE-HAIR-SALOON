const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const app = express();

// --- MIDDLEWARE ---
app.use(cors());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(__dirname)); 

// --- 1. MONGODB CONNECTION ---
mongoose.connect('mongodb://127.0.0.1:27017/vogue_db')
    .then(() => console.log("Success: Connected to MongoDB!"))
    .catch(err => console.error("Error: Could not connect to MongoDB", err));

// --- 2. DATA SCHEMAS ---
const bookingSchema = new mongoose.Schema({
    fullName: String,
    email: String,
    service: String,
    date: String,
    message: String
});
const Booking = mongoose.model('Booking', bookingSchema);

const memberSchema = new mongoose.Schema({
    fullName: String,
    phone: String,
    email: String,
    appliedAt: { type: Date, default: Date.now }
});
const Member = mongoose.model('Member', memberSchema);

// --- 3. SECURITY CONFIGURATION ---
const ADMIN_PASSWORD = "Threshold"; // Change this to your preferred password

const checkAuth = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    if (authHeader === ADMIN_PASSWORD) {
        next();
    } else {
        res.status(401).json({ message: "Unauthorized: Access Denied" });
    }
};

// --- 4. PUBLIC ROUTES ---
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'home.html'));
});

app.post('/submit-booking', async (req, res) => {
    try {
        const newBooking = new Booking({
            fullName: req.body.name,
            email: req.body.email,
            service: req.body.service,
            date: req.body.date,
            message: req.body.message
        });
        await newBooking.save();
        res.sendFile(path.join(__dirname, 'success.html'));
    } catch (error) {
        res.status(500).send("Database Error: " + error.message);
    }
});

app.post('/submit-membership', async (req, res) => {
    try {
        const newMember = new Member({
            fullName: req.body.m_name,
            phone: req.body.m_phone,
            email: req.body.m_email
        });
        await newMember.save();
        res.sendFile(path.join(__dirname, 'success.html'));
    } catch (error) {
        res.status(500).send("Membership Error: " + error.message);
    }
});

// --- 5. SECURE ADMIN API ROUTES (Protected by checkAuth) ---

// Get Bookings (With Date Filtering capability)
app.get('/api/bookings', checkAuth, async (req, res) => {
    try {
        let query = {};
        const filterDate = req.query.date; // Expects YYYY-MM-DD
        
        if (filterDate) {
            query.date = filterDate;
        }

        const bookings = await Booking.find(query).sort({ date: 1 });
        res.json(bookings);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/members', checkAuth, async (req, res) => {
    try {
        const members = await Member.find().sort({ appliedAt: -1 });
        res.json(members);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.delete('/api/bookings/:id', checkAuth, async (req, res) => {
    try {
        await Booking.findByIdAndDelete(req.params.id);
        res.json({ message: "Deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.delete('/api/members/:id', checkAuth, async (req, res) => {
    try {
        await Member.findByIdAndDelete(req.params.id);
        res.json({ message: "Deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// --- 6. START SERVER ---
app.listen(3000, () => {
    console.log("Server is running on http://localhost:3000");
});