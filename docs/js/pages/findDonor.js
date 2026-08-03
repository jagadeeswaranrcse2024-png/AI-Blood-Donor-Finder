// ===== FIND DONOR PAGE SCRIPT =====
// BloodFinder AI - Find Donor Page Logic

document.addEventListener('DOMContentLoaded', function() {
    const searchForm = document.getElementById('donor-search-form');
    const searchResults = document.getElementById('search-results');
    const resultsGrid = document.getElementById('results-grid');
    const resultsCount = document.getElementById('results-count');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const voiceSearchBtn = document.getElementById('voice-search-btn');
    const mapContainer = document.getElementById('donor-map');
    const mapToggleBtn = document.getElementById('map-toggle-btn');
    const mapLoading = document.getElementById('map-loading');

    // Sample donor data with coordinates (Mumbai area)
    const sampleDonors = [
        { id: 1, name: 'Priya Sharma', bloodGroup: 'O+', location: 'Mumbai', distance: 2.5, lat: 19.0760, lng: 72.8777, lastDonation: '2024-06-15', status: 'available', phone: '+91 9876543210', rating: 4.8 },
        { id: 2, name: 'Rajesh Kumar', bloodGroup: 'O+', location: 'Mumbai', distance: 3.2, lat: 19.0650, lng: 72.8550, lastDonation: '2024-05-20', status: 'available', phone: '+91 9876543211', rating: 4.9 },
        { id: 3, name: 'Anjali Patel', bloodGroup: 'O+', location: 'Thane', distance: 5.8, lat: 19.0810, lng: 72.9350, lastDonation: '2024-06-10', status: 'pending', phone: '+91 9876543212', rating: 4.7 },
        { id: 4, name: 'Amit Desai', bloodGroup: 'O+', location: 'Navi Mumbai', distance: 8.5, lat: 19.1070, lng: 72.8450, lastDonation: '2024-04-15', status: 'available', phone: '+91 9876543213', rating: 4.6 },
        { id: 5, name: 'Sneha Gupta', bloodGroup: 'O+', location: 'Mumbai', distance: 1.2, lat: 19.0820, lng: 72.8850, lastDonation: '2024-06-25', status: 'available', phone: '+91 9876543214', rating: 4.9 },
        { id: 6, name: 'Vikram Singh', bloodGroup: 'O+', location: 'Mumbai', distance: 4.3, lat: 19.0580, lng: 72.8400, lastDonation: '2024-03-10', status: 'available', phone: '+91 9876543215', rating: 4.5 }
    ];

    // Map variables
    let donorMap = null;
    let mapMarkers = [];
    let currentDonors = [];
    let mapInitialized = false;

    // Handle search form submission
    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            performSearch();
        });
    }

    // Handle voice search
    if (voiceSearchBtn) {
        voiceSearchBtn.addEventListener('click', function() {
            if (typeof voiceService !== 'undefined' && voiceService.startListening) {
                voiceService.startListening(function(result) {
                    document.getElementById('search-location').value = result;
                });
            } else {
                showNotification('Voice search is not available', 'error');
            }
        });
    }

    // Handle filter buttons
    if (filterBtns) {
        filterBtns.forEach(btn => {
            btn.addEventListener('click', function() {
                filterBtns.forEach(b => b.classList.remove('active'));
                this.classList.add('active');
                applyFilter(this.dataset.filter);
            });
        });
    }

    // Handle map toggle
    if (mapToggleBtn) {
        mapToggleBtn.addEventListener('click', function() {
            if (mapContainer) {
                mapContainer.classList.toggle('active');
                mapToggleBtn.classList.toggle('active');
                mapToggleBtn.innerHTML = mapContainer.classList.contains('active')
                    ? '<i class="fas fa-eye-slash"></i> Hide Map'
                    : '<i class="fas fa-map-marked-alt"></i> Show Interactive Map';

                if (mapContainer.classList.contains('active') && !mapInitialized) {
                    initMap();
                } else if (mapContainer.classList.contains('active') && mapInitialized) {
                    setTimeout(function() {
                        if (donorMap) {
                            donorMap.invalidateSizes();
                        }
                    }, 300);
                }
            }
        });
    }

    // Perform search - tries API first, falls back to sample data
    async function performSearch() {
        const bloodGroup = document.getElementById('search-blood-group').value;
        const location = document.getElementById('search-location').value;
        const radius = document.getElementById('search-radius').value;

        if (!bloodGroup || !location) {
            alert('Please select a blood group and enter a location.');
            return;
        }

        // Show loading state
        resultsCount.textContent = 'Searching for donors...';
        resultsGrid.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">Searching for available donors...</p>';

        // Try API first
        let filteredDonors = [];
        try {
            const response = await donorService.searchDonors({
                bloodGroup: bloodGroup,
                location: location,
                radius: parseInt(radius)
            });

            if (response && response.success && response.data && response.data.length > 0) {
                // Map API response to our donor format
                filteredDonors = response.data.map(donor => ({
                    id: donor._id || donor.id,
                    name: donor.firstName ? donor.firstName + ' ' + donor.lastName : donor.name,
                    bloodGroup: donor.bloodGroup,
                    location: donor.location || location,
                    distance: donor.distance || 0,
                    lat: donor.location && donor.location.coordinates ? donor.location.coordinates[1] : null,
                    lng: donor.location && donor.location.coordinates ? donor.location.coordinates[0] : null,
                    lastDonation: donor.lastDonation || '2024-06-01',
                    status: donor.isAvailable ? 'available' : 'pending',
                    phone: donor.phone || 'N/A',
                    rating: 4.5
                }));
                showNotification('Found ' + filteredDonors.length + ' donors from database', 'success');
            } else {
                throw new Error('No donors found in database');
            }
        } catch (error) {
            console.log('API search failed, using sample data:', error.message);
            // Fall back to sample data
            filteredDonors = sampleDonors.filter(donor => {
                return donor.bloodGroup === bloodGroup &&
                       donor.distance <= parseInt(radius);
            });
            showNotification('Showing sample data (API not available)', 'info');
        }

        // Sort by distance
        filteredDonors.sort((a, b) => a.distance - b.distance);

        // Display results
        currentDonors = filteredDonors;
        displayResults(filteredDonors);

        // Update map if visible
        if (mapContainer && mapContainer.classList.contains('active')) {
            updateMapMarkers(filteredDonors);
        }
    }

    // Display search results
    function displayResults(donors) {
        if (!searchResults || !resultsGrid) return;

        searchResults.style.display = 'block';
        resultsCount.textContent = 'Found ' + donors.length + ' donors matching your criteria';

        resultsGrid.innerHTML = '';

        if (donors.length === 0) {
            resultsGrid.innerHTML = '<p style="text-align: center; color: var(--text-secondary); padding: 2rem;">No donors found matching your criteria. Try expanding your search radius.</p>';
            return;
        }

        donors.forEach(donor => {
            const donorCard = createDonorCard(donor);
            resultsGrid.appendChild(donorCard);
        });
    }

    // Create donor card element
    function createDonorCard(donor) {
        const card = document.createElement('div');
        card.className = 'donor-card';
        card.innerHTML = '<div class="donor-card-header">' +
            '<img src="https://via.placeholder.com/60" alt="' + donor.name + '" class="donor-avatar">' +
            '<div class="donor-info">' +
            '<h3 style="color: var(--text-primary);">' + donor.name + '</h3>' +
            '<span class="donor-blood-group">' + donor.bloodGroup + '</span>' +
            '</div>' +
            '</div>' +
            '<div class="donor-details">' +
            '<div class="donor-detail-item"><i class="fas fa-map-marker-alt"></i><span style="color: var(--text-secondary);">' + donor.location + ' (' + donor.distance + ' km)</span></div>' +
            '<div class="donor-detail-item"><i class="fas fa-tint"></i><span style="color: var(--text-secondary);">Last donation: ' + formatDate(donor.lastDonation) + '</span></div>' +
            '<div class="donor-detail-item"><i class="fas fa-phone"></i><span style="color: var(--text-secondary);">' + donor.phone + '</span></div>' +
            '<div class="donor-detail-item"><i class="fas fa-star"></i><span style="color: var(--text-secondary);">' + donor.rating + ' rating</span></div>' +
            '</div>' +
            '<div class="donor-actions">' +
            '<button class="btn btn-sm btn-primary" onclick="contactDonor(' + donor.id + ')"><i class="fas fa-phone"></i> Contact</button>' +
            '<button class="btn btn-sm btn-outline" onclick="sendRequest(' + donor.id + ')"><i class="fas fa-paper-plane"></i> Request</button>' +
            '</div>';
        return card;
    }

    // Apply filter
    function applyFilter(filter) {
        const cards = document.querySelectorAll('.donor-card');
        cards.forEach(card => {
            if (filter === 'all') {
                card.style.display = '';
            } else if (filter === 'available') {
                const phoneSpan = card.querySelector('.donor-detail-item span:last-child');
                card.style.display = phoneSpan ? '' : 'none';
            } else if (filter === 'recent') {
                card.style.display = '';
            }
        });
    }

    // Format date
    function formatDate(dateString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString(undefined, options);
    }

    // Contact donor
    window.contactDonor = function(id) {
        const donor = sampleDonors.find(d => d.id === id);
        if (donor) {
            showNotification('Calling ' + donor.name + ' at ' + donor.phone, 'success');
        }
    };

    // Send request to donor
    window.sendRequest = function(id) {
        const donor = sampleDonors.find(d => d.id === id);
        if (donor) {
            showNotification('Request sent to ' + donor.name + '. They will contact you soon.', 'success');
        }
    };

    // ===== INTERACTIVE MAP =====

    // Initialize the map
    function initMap() {
        if (!mapContainer || typeof L === 'undefined') {
            if (mapLoading) {
                mapLoading.textContent = 'Map library not available. Please check your connection.';
            }
            return;
        }

        // Default center (Mumbai)
        const defaultCenter = [19.0760, 72.8777];

        // Initialize Leaflet map
        donorMap = L.map('donor-map', {
            center: defaultCenter,
            zoom: 12,
            scrollWheelZoom: true,
            zoomControl: true,
            attributionControl: true
        });

        // Add OpenStreetMap tiles
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 18
        }).addTo(donorMap);

        // Add a marker for the search center
        L.marker(defaultCenter, {
            draggable: false,
            title: 'Search Center'
        }).addTo(donorMap)
          .bindPopup('<div style="color: var(--text-primary);"><strong>Search Center</strong><br>Your search location</div>')
          .openPopup();

        // Add donor markers
        updateMapMarkers(currentDonors.length > 0 ? currentDonors : sampleDonors);

        mapInitialized = true;

        // Hide loading
        if (mapLoading) {
            mapLoading.style.display = 'none';
        }

        // Invalidate map size after initialization
        setTimeout(function() {
            if (donorMap) {
                donorMap.invalidateSizes();
            }
        }, 500);
    }

    // Update map markers with donor data
    function updateMapMarkers(donors) {
        if (!donorMap) return;

        // Clear existing markers
        mapMarkers.forEach(function(marker) {
            donorMap.removeLayer(marker);
        });
        mapMarkers = [];

        // Add markers for each donor
        donors.forEach(function(donor) {
            if (donor.lat && donor.lng) {
                const donorIcon = L.divIcon({
                    className: 'donor-map-marker',
                    html: '<div style="background: ' + (donor.status === 'available' ? '#38a169' : '#d69e2e') + '; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; border: 2px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3);">' + donor.bloodGroup + '</div>',
                    iconSize: [30, 30],
                    iconAnchor: [15, 30]
                });

                const marker = L.marker([donor.lat, donor.lng], {
                    icon: donorIcon,
                    title: donor.name
                }).addTo(donorMap);

                // Create popup content
                const popupContent = '<div style="min-width: 200px;">' +
                    '<h4 style="color: var(--text-primary); margin: 0 0 5px;">' + donor.name + '</h4>' +
                    '<span style="display: inline-block; background: var(--primary); color: #fff; padding: 2px 8px; border-radius: 12px; font-size: 0.8rem; font-weight: 700;">' + donor.bloodGroup + '</span>' +
                    '<div style="color: var(--text-secondary); font-size: 0.85rem; margin-top: 5px;"><i class="fas fa-map-marker-alt"></i> ' + donor.location + ' (' + donor.distance + ' km)</div>' +
                    '<div style="color: var(--text-secondary); font-size: 0.85rem; margin-top: 3px;"><i class="fas fa-phone"></i> ' + donor.phone + '</div>' +
                    '<a href="tel:' + donor.phone + '" class="contact-btn"><i class="fas fa-phone"></i> Call Now</a>' +
                    '</div>';

                marker.bindPopup(popupContent);
                mapMarkers.push(marker);
            }
        });

        // Fit map to show all markers
        if (mapMarkers.length > 0) {
            const group = new L.featureGroup(mapMarkers);
            donorMap.fitBounds(group.getBounds().pad(0.3));
        }
    }

    // Check for URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const bloodGroupParam = urlParams.get('blood');
    const locationParam = urlParams.get('location');

    if (bloodGroupParam && locationParam) {
        document.getElementById('search-blood-group').value = bloodGroupParam;
        document.getElementById('search-location').value = locationParam;
        performSearch();
    }

    // Show notification helper
    function showNotification(message, type) {
        if (typeof window.showNotification === 'function') {
            window.showNotification(message, type);
        } else {
            const notification = document.createElement('div');
            notification.style.cssText = 'position: fixed; top: 20px; right: 20px; padding: 15px 20px; border-radius: 5px; color: white; font-weight: 500; z-index: 10000; background: ' + (type === 'error' ? '#dc3545' : '#28a745') + ';';
            notification.textContent = message;
            document.body.appendChild(notification);
            setTimeout(function() { notification.remove(); }, 3000);
        }
    }
});
