const Case = require('../models/Case');
const User = require('../models/User');

// @desc    Report a new case
// @route   POST /api/cases/report
exports.reportCase = async (req, res) => {
    const { caseType, animal, imageUrl, location } = req.body;

    try {
        const newCase = new Case({
            caseType,
            animal,
            imageUrl,
            location,
            reportedBy: req.user.id // Get user ID from the auth middleware
        });

        const savedCase = await newCase.save();
        res.status(201).json(savedCase);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all cases reported by the logged-in user
// @route   GET /api/cases/my-cases
exports.getMyCases = async (req, res) => {
    try {
        // Find cases and sort by most recent
        const cases = await Case.find({ reportedBy: req.user.id }).sort({ createdAt: -1 });
        res.status(200).json(cases);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// ... (keep existing reportCase and getMyCases functions)

// @desc    Get all cases with status 'Reported' (available for volunteers)
// @route   GET /api/cases/available
exports.getAvailableCases = async (req, res) => {
    try {
        const cases = await Case.find({ status: 'Reported' }).sort({ createdAt: -1 });
        res.status(200).json(cases);
    } catch (err) {
        console.error(err.message);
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
        console.error(err.message);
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

        // Prevent a case from being accepted twice (critical)
        if (caseToAccept.assignedTo || caseToAccept.status !== 'Reported') {
            return res.status(400).json({ message: 'Case is no longer available' });
        }

        caseToAccept.assignedTo = req.user.id;
        caseToAccept.status = 'In Progress'; // Update status

        await caseToAccept.save();
        res.status(200).json(caseToAccept);
    } catch (err) {
        console.error(err.message);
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

        // Ensure the person resolving is the one assigned
        if (caseToResolve.assignedTo.toString() !== req.user.id) {
            return res.status(403).json({ message: 'You are not assigned to this case' });
        }

        caseToResolve.status = 'Resolved';
        caseToResolve.resolvedAt = Date.now(); // Note the time of resolution
        caseToResolve.resolutionProofUrl = resolutionProofUrl;

        await caseToResolve.save();
        res.status(200).json(caseToResolve);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};