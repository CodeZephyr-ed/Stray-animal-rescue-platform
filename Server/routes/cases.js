const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const checkRole = require('../middleware/role'); // CORRECT: Import the function directly without curly braces

const {
    reportCase,
    getMyCases,
    getAvailableCases,
    getVolunteerCases,
    acceptCase,
    resolveCase
} = require('../controllers/caseController');

// --- User Routes ---
// checkRole is now correctly used as a function here
router.post('/report', auth, checkRole('user'), reportCase);
router.get('/my-cases', auth, checkRole('user'), getMyCases);

// --- Volunteer Routes ---
// The use of checkRole here is also correct
router.get('/available', [auth, checkRole('volunteer')], getAvailableCases);
router.get('/my-assigned', [auth, checkRole('volunteer')], getVolunteerCases);
router.patch('/:id/accept', [auth, checkRole('volunteer')], acceptCase);
router.patch('/:id/resolve', [auth, checkRole('volunteer')], resolveCase);

module.exports = router;