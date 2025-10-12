const mongoose = require('mongoose');

const CaseSchema = new mongoose.Schema({
    // User who reported the case
    reportedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    // Volunteer assigned to the case (can be null initially)
    assignedTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    caseType: {
        type: String,
        enum: ['Injured', 'Stuck', 'Abandoned', 'Other'],
        required: [true, 'Please specify a case type']
    },
    animal: {
        type: String,
        enum: ['Dog', 'Cat', 'Bird', 'Cow', 'Other'],
        required: [true, 'Please specify the animal']
    },
    imageUrl: {
        type: String,
        required: [true, 'Please provide an image URL']
    },
    location: {
        // For simplicity, we'll store a string. For a real app, you'd use GeoJSON.
        type: String,
        required: [true, 'Please provide a location']
    },
    status: {
        type: String,
        enum: ['Reported', 'Assigned', 'In Progress', 'Resolved', 'Closed'],
        default: 'Reported'
    },
    // Details for the history page
    resolvedAt: {
        type: Date
    },
    resolutionProofUrl: {
        type: String
    }
}, { timestamps: true }); // Adds createdAt and updatedAt timestamps

module.exports = mongoose.model('Case', CaseSchema);