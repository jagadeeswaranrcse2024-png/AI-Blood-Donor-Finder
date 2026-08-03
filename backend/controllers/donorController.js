// ===== DONOR CONTROLLER =====
// BloodFinder AI - Donor Controller
// @ts-nocheck
const saveSearchHistory = require("../utils/searchHistory");
const User = require("../models/User");
const BloodRequest = require("../models/BloodRequest");
const Donation = require("../models/Donation");

// @desc    Search donors by blood group and location
// @route   GET /api/donors/search
// @access  Public
exports.searchDonors = async (req, res, next) => {
  try {
    const {
      bloodGroup,
      location,
      lat,
      lng,
      radius = 50,
      limit = 20,
    } = req.query;

    // Save search history
    await saveSearchHistory({
      bloodGroup: bloodGroup || "Unknown",
      location: location || "Unknown",
    });

    let query = { isAvailable: true, isVerified: true };

    if (bloodGroup) {
      query.bloodGroup = bloodGroup;
    }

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
      .limit(parseInt(limit));

    const donorsWithDistance = donors.map((donor) => {
      let distance = null;
      if (lat && lng && donor.location && donor.location.coordinates) {
        const [donorLng, donorLat] = donor.location.coordinates;
        distance = calculateDistance(
          parseFloat(lat),
          parseFloat(lng),
          donorLat,
          donorLng,
        );
      }
      return {
        ...donor.toObject(),
        distance: distance ? `${distance.toFixed(1)} km` : "Unknown",
      };
    });

    res.status(200).json({
      success: true,
      count: donorsWithDistance.length,
      data: donorsWithDistance,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Find nearby donors by blood group and location
// @route   GET /api/donors/search
// @access  Public
exports.findDonors = async (req, res, next) => {
  try {
    const { bloodGroup, lat, lng, radius = 50, limit = 20 } = req.query;

    let query = { isAvailable: true, isVerified: true };

    if (bloodGroup) {
      query.bloodGroup = bloodGroup;
    }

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
      .limit(parseInt(limit));

    const donorsWithDistance = donors.map((donor) => {
      let distance = null;
      if (lat && lng && donor.location && donor.location.coordinates) {
        const [donorLng, donorLat] = donor.location.coordinates;
        distance = calculateDistance(
          parseFloat(lat),
          parseFloat(lng),
          donorLat,
          donorLng,
        );
      }
      return {
        ...donor.toObject(),
        distance: distance ? `${distance.toFixed(1)} km` : "Unknown",
      };
    });

    res.status(200).json({
      success: true,
      count: donorsWithDistance.length,
      data: donorsWithDistance,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get donor profile
// @route   GET /api/donors/:id
// @access  Public
exports.getDonor = async (req, res, next) => {
  try {
    const donor = await User.findById(req.params.id).select(
      "firstName lastName bloodGroup phone email address location isAvailable totalDonations lastDonation isVerified createdAt",
    );

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: "Donor not found",
      });
    }

    if (!donor.isAvailable) {
      return res.status(404).json({
        success: false,
        message: "Donor is not currently available",
      });
    }

    res.status(200).json({
      success: true,
      data: donor,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update donor availability
// @route   PUT /api/donors/availability
// @access  Private
exports.updateAvailability = async (req, res, next) => {
  try {
    const { isAvailable } = req.body;

    const donor = await User.findByIdAndUpdate(
      req.user.id,
      {
        isAvailable:
          isAvailable !== undefined ? isAvailable : req.user.isAvailable,
      },
      { new: true, runValidators: true },
    );

    res.status(200).json({
      success: true,
      message: "Availability updated",
      data: {
        isAvailable: donor.isAvailable,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get donor donation history
// @route   GET /api/donors/history
// @access  Private
exports.getDonationHistory = async (req, res, next) => {
  try {
    const donations = await Donation.find({ donor: req.user.id })
      .populate("request", "bloodGroup urgency status hospital")
      .populate("hospital", "name")
      .sort("-donationDate");

    res.status(200).json({
      success: true,
      count: donations.length,
      data: donations,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all donors (admin only)
// @route   GET /api/donors
// @access  Private (Admin)
exports.getAllDonors = async (req, res, next) => {
  try {
    const donors = await User.find({ role: "donor" })
      .select(
        "firstName lastName email phone bloodGroup isAvailable totalDonations isVerified createdAt",
      )
      .sort("-createdAt");

    res.status(200).json({
      success: true,
      count: donors.length,
      data: donors,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get donor statistics
// @route   GET /api/donors/stats
// @access  Private (Admin)
exports.getDonorStats = async (req, res, next) => {
  try {
    const totalDonors = await User.countDocuments({ role: "donor" });
    const availableDonors = await User.countDocuments({
      role: "donor",
      isAvailable: true,
    });
    const verifiedDonors = await User.countDocuments({
      role: "donor",
      isVerified: true,
    });

    const bloodGroupStats = await User.aggregate([
      { $match: { role: "donor" } },
      { $group: { _id: "$bloodGroup", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const totalDonations = await Donation.countDocuments();

    res.status(200).json({
      success: true,
      data: {
        totalDonors,
        availableDonors,
        verifiedDonors,
        totalDonations,
        bloodGroupDistribution: bloodGroupStats,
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
