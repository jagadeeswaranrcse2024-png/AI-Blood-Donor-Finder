// ===== DONOR SERVICE =====
// BloodFinder AI - Donor Service

class DonorService {
    // Search for donors
    async searchDonors(criteria) {
        try {
            const params = new URLSearchParams();
            if (criteria.bloodGroup) params.append('bloodGroup', criteria.bloodGroup);
            if (criteria.location) params.append('location', criteria.location);
            if (criteria.lat) params.append('lat', criteria.lat);
            if (criteria.lng) params.append('lng', criteria.lng);
            if (criteria.radius) params.append('radius', criteria.radius);

            const response = await fetchAPI(`/api/donors/search?${params.toString()}`);
            return response;
        } catch (error) {
            throw error;
        }
    }

    // Get donor by ID
    async getDonorById(id) {
        try {
            const response = await fetchAPI(`/api/donors/${id}`);
            return response;
        } catch (error) {
            throw error;
        }
    }

    // Get nearby donors
    async getNearbyDonors(location, bloodGroup, radius = 10) {
        try {
            const params = new URLSearchParams();
            if (location) params.append('location', location);
            if (bloodGroup) params.append('bloodGroup', bloodGroup);
            params.append('radius', radius);

            const response = await fetchAPI(`/api/donors/search?${params.toString()}`);
            return response;
        } catch (error) {
            throw error;
        }
    }

    // Send emergency alert
    async sendEmergencyAlert(alertData) {
        try {
            const response = await fetchAPI('/api/requests', {
                method: 'POST',
                body: JSON.stringify(alertData)
            });
            return response;
        } catch (error) {
            throw error;
        }
    }

    // Get donor donation history
    async getDonationHistory(donorId) {
        try {
            const response = await fetchAPI(`/api/donors/history`);
            return response;
        } catch (error) {
            throw error;
        }
    }

    // Update donor availability
    async updateAvailability(isAvailable) {
        try {
            const response = await fetchAPI('/api/donors/availability', {
                method: 'PUT',
                body: JSON.stringify({ isAvailable })
            });
            return response;
        } catch (error) {
            throw error;
        }
    }

    // Get donor statistics
    async getDonorStats(donorId) {
        try {
            const response = await fetchAPI(`/api/donors/stats`);
            return response;
        } catch (error) {
            throw error;
        }
    }

    // AI-powered donor matching
    async aiMatchDonors(requestData) {
        try {
            const response = await fetchAPI('/api/ai/match-donors', {
                method: 'POST',
                body: JSON.stringify(requestData)
            });
            return response;
        } catch (error) {
            throw error;
        }
    }

    // Predict donor response
    async predictResponse(donorId, requestData) {
        try {
            const response = await fetchAPI('/api/ai/predict-priority', {
                method: 'POST',
                body: JSON.stringify({ donorId, ...requestData })
            });
            return response;
        } catch (error) {
            throw error;
        }
    }

    // Get donors on map
    async getDonorsOnMap(lat, lng, radius = 50, bloodGroup) {
        try {
            const params = new URLSearchParams();
            params.append('lat', lat);
            params.append('lng', lng);
            params.append('radius', radius);
            if (bloodGroup) params.append('bloodGroup', bloodGroup);

            const response = await fetchAPI(`/api/maps/donors?${params.toString()}`);
            return response;
        } catch (error) {
            throw error;
        }
    }

    // Get hospitals on map
    async getHospitalsOnMap(lat, lng, radius = 50) {
        try {
            const params = new URLSearchParams();
            params.append('lat', lat);
            params.append('lng', lng);
            params.append('radius', radius);

            const response = await fetchAPI(`/api/maps/hospitals?${params.toString()}`);
            return response;
        } catch (error) {
            throw error;
        }
    }

    // Geocode address
    async geocodeAddress(address) {
        try {
            const params = new URLSearchParams();
            params.append('address', address);

            const response = await fetchAPI(`/api/maps/geocode?${params.toString()}`);
            return response;
        } catch (error) {
            throw error;
        }
    }
}

const donorService = new DonorService();
