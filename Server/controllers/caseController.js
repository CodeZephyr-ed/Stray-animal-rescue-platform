const Case = require('../models/Case');
const User = require('../models/User');

// @desc    Report a new case
// @route   POST /api/cases/report
exports.reportCase = async (req, res) => {
    // MODIFIED: Destructure the new fields from the request body.
    // We now expect 'imageBase64', 'location' (as an object), and an optional 'address'.
    const { caseType, animal, imageBase64, location, address } = req.body;

    // Add robust validation for the new location object.
    if (!location || !location.coordinates || !Array.isArray(location.coordinates) || location.coordinates.length !== 2) {
        return res.status(400).json({ message: 'Invalid or missing location coordinates.' });
    }

    try {
        // MODIFIED: Create a new Case instance with the updated schema.
        const newCase = new Case({
            caseType,
            animal,
            imageBase64, // Save the Base64 image string
            location: {
                type: 'Point',
                // Ensure coordinates are stored in [longitude, latitude] order
                coordinates: [location.coordinates[0], location.coordinates[1]]
            },
            address, // Save the human-readable address
            reportedBy: req.user.id // Get user ID from the auth middleware
        });

        const savedCase = await newCase.save();
        
        // Emit a socket event to notify all clients of the new case
        req.io.emit('newCaseAvailable', savedCase);

        res.status(201).json(savedCase);
    } catch (err) {
        // Improved error logging
        console.error("--- ERROR IN reportCase ---", err);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all cases reported by the logged-in user
// @route   GET /api/cases/my-cases
exports.getMyCases = async (req, res) => {
    try {
        const cases = await Case.find({ reportedBy: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json(cases);
    } catch (err) {
        console.error("--- ERROR IN getMyCases ---", err);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all available cases for volunteers
// @route   GET /api/cases/available
exports.getAvailableCases = async (req, res) => {
    try {
        const cases = await Case.find({ status: 'Reported' }).sort({ createdAt: -1 });
        res.status(200).json(cases);
    } catch (err)
 {
        console.error("--- ERROR IN getAvailableCases ---", err);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all cases assigned to the logged-in volunteer
// @route   GET /api/cases/my-assigned
exports.getVolunteerCases = async (req, res) => {
    try {
        const cases = await Case.find({ assignedTo: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json(cases);
    } catch (err) {
        console.error("--- ERROR IN getVolunteerCases ---", err);
        res.status(500).send('Server Error');
    }
};

// @desc    Volunteer accepts a case
// @route   PATCH /api/cases/:id/accept
exports.acceptCase = async (req, res) => {
    try {
        const caseToAccept = await Case.findById(req.params.id);

        if (!caseToAccept) {
            return res.status(404).json({ message: 'Case not found' });
        }

        if (caseToAccept.assignedTo || caseToAccept.status !== 'Reported') {
            return res.status(400).json({ message: 'Case is no longer available' });
        }

        caseToAccept.assignedTo = req.user.id;
        caseToAccept.status = 'In Progress';

        const updatedCase = await caseToAccept.save();
        
        // Emit an event so all users see the case is no longer available
        req.io.emit('caseUpdated', updatedCase);

        res.status(200).json(updatedCase);
    } catch (err) {
        console.error("--- ERROR IN acceptCase ---", err);
        res.status(500).send('Server Error');
    }
};

// @desc    Volunteer resolves a case
// @route   PATCH /api/cases/:id/resolve
exports.resolveCase = async (req, res) => {
    const { resolutionProofUrl } = req.body;

    if (!resolutionProofUrl) {
        return res.status(400).json({ message: 'Proof of completion is required' });
    }

    try {
        const caseToResolve = await Case.findById(req.params.id);

        if (!caseToResolve) {
            return res.status(404).json({ message: 'Case not found' });
        }

        if (caseToResolve.assignedTo.toString() !== req.user.id) {
            return res.status(403).json({ message: 'You are not assigned to this case' });
        }

        caseToResolve.status = 'Resolved';
        caseToResolve.resolvedAt = Date.now();
        caseToResolve.resolutionProofUrl = resolutionProofUrl;

        const updatedCase = await caseToResolve.save();
        
        // Emit an event so the user who reported it sees the new 'Resolved' status
        req.io.emit('caseUpdated', updatedCase);
        
        res.status(200).json(updatedCase);
    } catch (err) {
        console.error("--- ERROR IN resolveCase ---", err);
        res.status(500).send('Server Error');
    }
};