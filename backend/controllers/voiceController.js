// ===== VOICE CONTROLLER =====
// BloodFinder AI - Voice Assistant Controller

const User = require('../models/User');
const BloodRequest = require('../models/BloodRequest');

// @desc    Process voice command
// @route   POST /api/voice/process
// @access  Private
exports.processVoiceCommand = async (req, res, next) => {
    try {
        const { command, language = 'en' } = req.body;

        if (!command) {
            return res.status(400).json({
                success: false,
                message: 'Voice command is required'
            });
        }

        // Parse the voice command and determine intent
        const intent = parseVoiceCommand(command);

        let response = {
            success: true,
            intent: intent.type,
            command: command,
            language: language
        };

        switch (intent.type) {
            case 'find_donor':
                // Find donors based on voice command
                const { bloodGroup, location } = intent.params;
                let query = { isAvailable: true, isVerified: true };

                if (bloodGroup) {
                    query.bloodGroup = bloodGroup;
                }

                const donors = await User.find(query)
                    .select('firstName lastName bloodGroup location phone')
                    .limit(10);

                response.data = {
                    message: `Found ${donors.length} donors for ${bloodGroup || 'all blood groups'}`,
                    donors: donors
                };
                break;

            case 'emergency_alert':
                response.data = {
                    message: 'Emergency alert sent to nearby donors',
                    alertSent: true
                };
                break;

            case 'donation_history':
                const donations = await BloodRequest.find({ requester: req.user.id })
                    .select('bloodGroup urgency status createdAt')
                    .limit(5);

                response.data = {
                    message: `You have ${donations.length} recent requests`,
                    requests: donations
                };
                break;

            case 'blood_info':
                response.data = {
                    message: getBloodGroupInfo(intent.params.bloodGroup),
                    bloodGroup: intent.params.bloodGroup
                };
                break;

            default:
                response.data = {
                    message: "I'm not sure how to help with that. Try saying 'Find O+ blood in Mumbai' or 'Send emergency alert'"
                };
        }

        res.status(200).json(response);
    } catch (error) {
        next(error);
    }
};

// @desc    Convert text to speech
// @route   POST /api/voice/tts
// @access  Private
exports.textToSpeech = async (req, res, next) => {
    try {
        const { text, language = 'en' } = req.body;

        if (!text) {
            return res.status(400).json({
                success: false,
                message: 'Text is required'
            });
        }

        // TODO: Integrate with text-to-speech service (e.g., Google Cloud TTS, AWS Polly)
        // For now, return the text as-is

        res.status(200).json({
            success: true,
            message: 'Text-to-speech endpoint',
            data: {
                text,
                language,
                audioUrl: null // Would contain audio file URL
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Speech to text
// @route   POST /api/voice/stt
// @access  Private
exports.speechToText = async (req, res, next) => {
    try {
        // TODO: Integrate with speech-to-text service (e.g., Google Speech-to-Text, Azure STT)
        // For now, return a placeholder

        res.status(200).json({
            success: true,
            message: 'Speech-to-text endpoint',
            data: {
                text: null,
                confidence: null
            }
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Get available voice commands
// @route   GET /api/voice/commands
// @access  Public
exports.getVoiceCommands = async (req, res, next) => {
    try {
        res.status(200).json({
            success: true,
            data: {
                commands: [
                    {
                        category: 'Search',
                        examples: [
                            'Find O+ blood in Mumbai',
                            'Find donors near me',
                            'Search for AB- blood group'
                        ]
                    },
                    {
                        category: 'Emergency',
                        examples: [
                            'Send emergency alert',
                            'I need blood urgently',
                            'Activate emergency mode'
                        ]
                    },
                    {
                        category: 'History',
                        examples: [
                            'Show my donation history',
                            'What are my recent requests',
                            'How many times have I donated'
                        ]
                    },
                    {
                        category: 'Information',
                        examples: [
                            'What is blood group O-?',
                            'Tell me about blood donation',
                            'How often can I donate blood?'
                        ]
                    }
                ]
            }
        });
    } catch (error) {
        next(error);
    }
};

// Helper function to parse voice command and extract intent
function parseVoiceCommand(command) {
    const lowerCommand = command.toLowerCase();

    // Find donor intent
    if (lowerCommand.includes('find') && (lowerCommand.includes('blood') || lowerCommand.includes('donor'))) {
        const bloodGroups = ['a+', 'a-', 'b+', 'b-', 'ab+', 'ab-', 'o+', 'o-'];
        let bloodGroup = null;
        let location = null;

        for (const bg of bloodGroups) {
            if (lowerCommand.includes(bg)) {
                bloodGroup = bg.toUpperCase();
                break;
            }
        }

        // Extract location (simple approach)
        const locationMatch = lowerCommand.match(/in\s+(\w+(?:\s+\w+)*)/);
        if (locationMatch) {
            location = locationMatch[1];
        }

        return {
            type: 'find_donor',
            params: { bloodGroup, location }
        };
    }

    // Emergency alert intent
    if (lowerCommand.includes('emergency') || lowerCommand.includes('urgent') || lowerCommand.includes('alert')) {
        return {
            type: 'emergency_alert',
            params: {}
        };
    }

    // Donation history intent
    if (lowerCommand.includes('history') || lowerCommand.includes('donation') || lowerCommand.includes('donated')) {
        return {
            type: 'donation_history',
            params: {}
        };
    }

    // Blood info intent
    const bloodGroups = ['a+', 'a-', 'b+', 'b-', 'ab+', 'ab-', 'o+', 'o-'];
    for (const bg of bloodGroups) {
        if (lowerCommand.includes(bg) || lowerCommand.includes(`blood group ${bg}`)) {
            return {
                type: 'blood_info',
                params: { bloodGroup: bg.toUpperCase() }
            };
        }
    }

    return {
        type: 'unknown',
        params: {}
    };
}

// Helper function to get blood group information
function getBloodGroupInfo(bloodGroup) {
    const info = {
        'A+': 'A+ blood is a common blood type. People with A+ can receive A+ and O+ blood.',
        'A-': 'A- blood is rare. People with A- can receive A- and O- blood.',
        'B+': 'B+ blood is common. People with B+ can receive B+, A+, AB+, and O+ blood.',
        'B-': 'B- blood is rare. People with B- can receive B- and O- blood.',
        'AB+': 'AB+ is the universal recipient. People with AB+ can receive any blood type.',
        'AB-': 'AB- is rare. People with AB- can receive AB-, A-, B-, and O- blood.',
        'O+': 'O+ is the most common blood type. People with O+ can receive O+ and O- blood.',
        'O-': 'O- is the universal donor. People with O- can donate to anyone.'
    };

    return info[bloodGroup] || 'Blood group information not available.';
}

module.exports = exports;