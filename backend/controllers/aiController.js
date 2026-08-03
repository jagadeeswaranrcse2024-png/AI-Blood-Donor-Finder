// ===== AI CONTROLLER =====
// BloodFinder AI - AI Controller
// @ts-nocheck

const saveSearchHistory = require("../utils/searchHistory");
const BloodRequest = require("../models/BloodRequest");
const User = require("../models/User");
const axios = require("axios");

// @desc    AI-powered donor matching
// @route   POST /api/ai/match-donors
// @access  Private
exports.matchDonors = async (req, res, next) => {
  try {
    const { bloodGroup, lat, lng, radius = 50, limit = 10 } = req.body;

    if (!bloodGroup) {
      return res.status(400).json({
        success: false,
        message: "Blood group is required",
      });
    }

    let query = {
      isAvailable: true,
      isVerified: true,
      bloodGroup: bloodGroup,
    };

    if (lat && lng) {
      query.location = {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: radius * 1000,
        },
      };
    }

    const donors = await User.find(query)
      .select(
        "firstName lastName bloodGroup location phone isAvailable totalDonations lastDonation",
      )
      .limit(limit);

    const scoredDonors = donors.map((donor) => {
      let score = 0;

      score += 30;

      let distance = 0;
      if (lat && lng && donor.location && donor.location.coordinates) {
        const [donorLng, donorLat] = donor.location.coordinates;
        distance = calculateDistance(
          parseFloat(lat),
          parseFloat(lng),
          donorLat,
          donorLng,
        );
        score += Math.max(0, 25 * (1 - distance / radius));
      }

      score += donor.isAvailable ? 15 : 0;

      const responseRate = Math.min(donor.totalDonations / 10, 1);
      score += 15 * responseRate;

      if (donor.lastDonation) {
        const daysSinceDonation = Math.floor(
          (Date.now() - new Date(donor.lastDonation).getTime()) /
            (1000 * 60 * 60 * 24),
        );
        score += donor.canDonate() ? 10 : 5;
      } else {
        score += 10;
      }

      return {
        donor: donor.toObject(),
        aiScore: Math.round(score),
        distance: distance > 0 ? `${distance.toFixed(1)} km` : "Unknown",
      };
    });

    scoredDonors.sort((a, b) => b.aiScore - a.aiScore);

    res.status(200).json({
      success: true,
      count: scoredDonors.length,
      data: scoredDonors,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    AI-powered fake request detection
// @route   POST /api/ai/detect-fake
// @access  Private
exports.detectFakeRequest = async (req, res, next) => {
  try {
    const {
      requesterId,
      patientName,
      patientAge,
      bloodGroup,
      unitsRequired,
      urgency,
      isEmergency,
      timeOfDay,
      repeatedRequest,
    } = req.body;

    let score = 0;
    let reasons = [];

    if (repeatedRequest) {
      score += 40;
      reasons.push("Repeated request pattern detected");
    }

    if (timeOfDay === "late_night") {
      score += 20;
      reasons.push("Unusual timing (late night)");
    }

    if (unitsRequired > 5) {
      score += 25;
      reasons.push("Excessive units requested");
    }

    if (isEmergency && urgency !== "emergency") {
      score += 15;
      reasons.push("Emergency flag mismatch");
    }

    if (patientAge < 0 || patientAge > 120) {
      score += 30;
      reasons.push("Invalid patient age");
    }

    const fakeNamePatterns = ["test", "fake", "dummy", "asdf", "xyz"];
    if (
      patientName &&
      fakeNamePatterns.some((pattern) =>
        patientName.toLowerCase().includes(pattern),
      )
    ) {
      score += 35;
      reasons.push("Suspicious patient name");
    }

    const isFake = score >= 50;

    if (req.body.requestId) {
      await BloodRequest.findByIdAndUpdate(req.body.requestId, {
        isFake,
        aiScore: score,
      });
    }

    res.status(200).json({
      success: true,
      isFake,
      confidence: `${score}%`,
      score,
      reasons:
        reasons.length > 0 ? reasons : ["No suspicious patterns detected"],
    });
  } catch (error) {
    next(error);
  }
};

// @desc    AI-powered priority prediction
// @route   POST /api/ai/predict-priority
// @access  Private
exports.predictPriority = async (req, res, next) => {
  try {
    const {
      bloodGroup,
      patientAge,
      urgency,
      timeSensitivity,
      medicalCondition,
      unitsRequired,
    } = req.body;

    let score = 0;
    let factors = [];

    const rarityScores = {
      "AB-": 100,
      "O-": 90,
      "B-": 80,
      "A-": 70,
      "AB+": 60,
      "B+": 50,
      "A+": 40,
      "O+": 30,
    };
    score += (rarityScores[bloodGroup] || 30) * 0.25;
    factors.push(`Blood group rarity: ${rarityScores[bloodGroup] || 30}/100`);

    if (patientAge < 12) {
      score += 25;
      factors.push("Pediatric patient (high priority)");
    } else if (patientAge > 65) {
      score += 20;
      factors.push("Elderly patient (high priority)");
    } else {
      score += 10;
    }

    const urgencyScores = { emergency: 25, urgent: 15, normal: 5 };
    score += urgencyScores[urgency] || 5;
    factors.push(`Urgency: ${urgency}`);

    if (timeSensitivity === "immediate") {
      score += 20;
      factors.push("Immediate time sensitivity");
    } else if (timeSensitivity === "hours") {
      score += 15;
      factors.push("Hours time sensitivity");
    } else {
      score += 5;
    }

    const conditionScores = {
      trauma: 25,
      surgery: 20,
      accident: 25,
      chronic: 10,
      routine: 5,
      other: 10,
    };
    score += conditionScores[medicalCondition] || 10;
    factors.push(`Medical condition: ${medicalCondition}`);

    score += Math.min(unitsRequired * 2, 15);

    let priority;
    if (score >= 80) priority = "critical";
    else if (score >= 60) priority = "high";
    else if (score >= 40) priority = "medium";
    else priority = "low";

    res.status(200).json({
      success: true,
      priority,
      score: Math.round(score),
      factors,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    AI chatbot response
// @route   POST /api/ai/chatbot
// @access  Public
exports.chatbotResponse = async (req, res, next) => {
  try {
    const { message, language = "en" } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: "Message is required",
      });
    }

    const lowerMessage = message.toLowerCase();
    let response = "";

    if (
      lowerMessage.includes("hello") ||
      lowerMessage.includes("hi") ||
      lowerMessage.includes("hey")
    ) {
      response =
        "Hello! I'm BloodBot, your AI assistant. How can I help you today? You can ask me about blood donation, finding donors, or emergency procedures.";
    } else if (
      lowerMessage.includes("blood group") ||
      lowerMessage.includes("blood type")
    ) {
      response =
        "There are 8 blood types: A+, A-, B+, B-, AB+, AB-, O+, and O-. O- is the universal donor and AB+ is the universal recipient. Would you like to know more about a specific blood type?";
    } else if (
      lowerMessage.includes("donate") ||
      lowerMessage.includes("donation")
    ) {
      response =
        "Thank you for your interest in donating blood! You should wait at least 56 days between donations. You must be at least 17 years old and weigh at least 110 pounds. Would you like to register as a donor?";
    } else if (
      lowerMessage.includes("emergency") ||
      lowerMessage.includes("urgent")
    ) {
      response =
        "If this is a medical emergency, please call emergency services immediately! For blood emergencies, you can use our emergency alert feature to notify nearby donors.";
    } else if (
      lowerMessage.includes("find") ||
      lowerMessage.includes("search")
    ) {
      response =
        "I can help you find blood donors! Go to the Find Donor page, select a blood group, and enter your location. Our AI will match you with compatible donors nearby.";
    } else if (
      lowerMessage.includes("eligible") ||
      lowerMessage.includes("can i donate")
    ) {
      response =
        "You may be eligible to donate blood if you: are at least 17 years old, weigh at least 110 pounds, are in good health, and haven't donated in the last 56 days. Would you like to check your eligibility?";
    } else {
      response =
        "I'm here to help with blood donation questions! You can ask me about: blood types, donation eligibility, finding donors, emergency procedures, or how to register. What would you like to know?";
    }

    res.status(200).json({
      success: true,
      message: response,
      language: language,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    AI voice processing
// @route   POST /api/ai/voice
// @access  Private
exports.voiceAI = async (req, res, next) => {
  try {
    const { audioData, language = "en" } = req.body;

    if (!audioData) {
      return res.status(400).json({
        success: false,
        message: "Audio data is required",
      });
    }

    res.status(200).json({
      success: true,
      message: "Voice AI processing endpoint",
      data: {
        text: null,
        intent: null,
        response:
          "Voice processing is not yet configured. Please use text chat instead.",
        language: language,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get AI model status
// @route   GET /api/ai/status
// @access  Public
exports.getAIStatus = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      data: {
        donorMatching: "active",
        fakeRequestDetection: "active",
        priorityPrediction: "active",
        chatbot: "active",
        voiceAI: "inactive",
        lastUpdated: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

module.exports = exports;

