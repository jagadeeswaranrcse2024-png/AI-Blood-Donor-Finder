// ===== HOME PAGE JAVASCRIPT =====
// BloodFinder AI - Home Page Logic

// ===== HERO SEARCH FORM =====
const heroSearchForm = document.getElementById('hero-search-form');
if (heroSearchForm) {
    heroSearchForm.addEventListener('submit', function(e) {
        e.preventDefault();

        const bloodGroup = document.getElementById('hero-blood-group').value;
        const location = document.getElementById('hero-location').value;

        if (!bloodGroup) {
            showNotification('Please select a blood group', 'error');
            return;
        }

        if (!location) {
            showNotification('Please enter a location', 'error');
            return;
        }

        // Redirect to find donor page with search params
        window.location.href = `find-donor.html?bloodGroup=${encodeURIComponent(bloodGroup)}&location=${encodeURIComponent(location)}`;
    });
}

// ===== HERO VOICE SEARCH =====
const heroVoiceSearch = document.getElementById('hero-voice-search');
if (heroVoiceSearch) {
    heroVoiceSearch.addEventListener('click', function() {
        if (typeof voiceService !== 'undefined' && voiceService.startListening) {
            voiceService.startListening(function(result) {
                document.getElementById('hero-location').value = result;
            });
        } else {
            showNotification('Voice search is not available', 'error');
        }
    });
}

// ===== EMERGENCY ALERT =====
const emergencyBtn = document.getElementById('emergency-btn');
if (emergencyBtn) {
    emergencyBtn.addEventListener('click', function() {
        showEmergencyModal();
    });
}

function showEmergencyModal() {
    // Create modal for emergency alert
    const modal = document.createElement('div');
    modal.className = 'emergency-modal';
    modal.innerHTML = `
        <div class="emergency-modal-content">
            <div class="emergency-modal-header">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Send Emergency Alert</h3>
            </div>
            <div class="emergency-modal-body">
                <p>Send an emergency alert to nearby donors. This will notify all available donors in your area.</p>
                <form id="emergency-form">
                    <div class="form-group">
                        <label for="emergency-blood-group">Blood Group Needed</label>
                        <select class="form-select" id="emergency-blood-group" required>
                            <option value="">Select Blood Group</option>
                            <option value="A+">A+</option>
                            <option value="A-">A-</option>
                            <option value="B+">B+</option>
                            <option value="B-">B-</option>
                            <option value="AB+">AB+</option>
                            <option value="AB-">AB-</option>
                            <option value="O+">O+</option>
                            <option value="O-">O-</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="emergency-units">Units Required</label>
                        <input type="number" class="form-input" id="emergency-units" min="1" max="10" value="1" required>
                    </div>
                    <div class="form-group">
                        <label for="emergency-patient-name">Patient Name</label>
                        <input type="text" class="form-input" id="emergency-patient-name" placeholder="Enter patient name" required>
                    </div>
                    <div class="form-group">
                        <label for="emergency-hospital">Hospital Name</label>
                        <input type="text" class="form-input" id="emergency-hospital" placeholder="Enter hospital name" required>
                    </div>
                    <div class="form-group">
                        <label for="emergency-location">Your Location</label>
                        <input type="text" class="form-input" id="emergency-location" placeholder="Enter your location or pincode" required>
                    </div>
                    <div class="form-group">
                        <label for="emergency-medical-reason">Medical Reason (Optional)</label>
                        <textarea class="form-input" id="emergency-medical-reason" placeholder="Brief description of medical condition"></textarea>
                    </div>
                </form>
            </div>
            <div class="emergency-modal-footer">
                <button class="btn btn-secondary" id="cancel-emergency">Cancel</button>
                <button class="btn btn-emergency" id="send-emergency">
                    <i class="fas fa-bell"></i> Send Emergency Alert
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Add styles
    const style = document.createElement('style');
    style.textContent = `
        .emergency-modal {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        }
        .emergency-modal-content {
            background: white;
            border-radius: 10px;
            width: 90%;
            max-width: 500px;
            max-height: 80vh;
            overflow-y: auto;
        }
        .emergency-modal-header {
            background: #dc3545;
            color: white;
            padding: 20px;
            text-align: center;
        }
        .emergency-modal-header i {
            font-size: 2rem;
            margin-bottom: 10px;
        }
        .emergency-modal-body {
            padding: 20px;
        }
        .emergency-modal-footer {
            padding: 20px;
            display: flex;
            gap: 10px;
            justify-content: flex-end;
        }
        .form-group {
            margin-bottom: 15px;
        }
        .form-group label {
            display: block;
            margin-bottom: 5px;
            font-weight: 500;
        }
    `;
    document.head.appendChild(style);

    // Cancel button
    document.getElementById('cancel-emergency').addEventListener('click', function() {
        document.body.removeChild(modal);
        document.head.removeChild(style);
    });

    // Send emergency alert
    document.getElementById('send-emergency').addEventListener('click', async function() {
        const bloodGroup = document.getElementById('emergency-blood-group').value;
        const units = document.getElementById('emergency-units').value;
        const patientName = document.getElementById('emergency-patient-name').value;
        const hospital = document.getElementById('emergency-hospital').value;
        const location = document.getElementById('emergency-location').value;
        const medicalReason = document.getElementById('emergency-medical-reason').value;

        if (!bloodGroup || !patientName || !hospital || !location) {
            showNotification('Please fill in all required fields', 'error');
            return;
        }

        try {
            // Get user token
            const token = localStorage.getItem('token');
            if (!token) {
                showNotification('Please login to send emergency alerts', 'error');
                return;
            }

            const response = await fetch('/api/requests', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    patientName,
                    patientAge: 30,
                    bloodGroup,
                    unitsRequired: parseInt(units),
                    hospital: { name: hospital, address: location },
                    urgency: 'emergency',
                    medicalReason,
                    isEmergency: true
                })
            });

            const data = await response.json();

            if (data.success) {
                showNotification('Emergency alert sent to nearby donors!', 'success');
                document.body.removeChild(modal);
                document.head.removeChild(style);

                // Trigger Socket.IO emergency alert
                if (typeof io !== 'undefined') {
                    io.emit('emergency-alert', {
                        bloodGroup,
                        location,
                        patientName,
                        requestId: data.data._id
                    });
                }
            } else {
                showNotification(data.message || 'Failed to send emergency alert', 'error');
            }
        } catch (error) {
            showNotification('Failed to send emergency alert. Please try again.', 'error');
        }
    });
}

// ===== HEATMAP RENDERING =====
function renderHeatmap() {
    const heatmapContainer = document.getElementById('heatmap');
    if (!heatmapContainer) return;

    // Create a simple heatmap visualization using divs
    const heatmapData = [
        { region: 'Mumbai', value: 95 },
        { region: 'Delhi', value: 87 },
        { region: 'Bangalore', value: 78 },
        { region: 'Chennai', value: 72 },
        { region: 'Kolkata', value: 65 },
        { region: 'Hyderabad', value: 60 },
        { region: 'Pune', value: 55 },
        { region: 'Ahmedabad', value: 45 },
        { region: 'Jaipur', value: 40 },
        { region: 'Lucknow', value: 35 }
    ];

    // Blood group distribution data for heatmap
    const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
    const heatmapMatrix = [
        { region: 'Mumbai', data: [85, 45, 92, 50, 30, 25, 98, 60] },
        { region: 'Delhi', data: [78, 40, 85, 48, 28, 22, 90, 55] },
        { region: 'Bangalore', data: [72, 38, 78, 42, 25, 20, 85, 50] },
        { region: 'Chennai', data: [68, 35, 72, 40, 22, 18, 80, 48] },
        { region: 'Kolkata', data: [60, 32, 65, 38, 20, 15, 72, 42] },
        { region: 'Hyderabad', data: [58, 30, 62, 35, 18, 14, 70, 40] },
        { region: 'Pune', data: [52, 28, 58, 32, 16, 12, 65, 38] },
        { region: 'Ahmedabad', data: [45, 25, 50, 28, 14, 10, 55, 32] },
        { region: 'Jaipur', data: [40, 22, 45, 25, 12, 8, 50, 28] },
        { region: 'Lucknow', data: [35, 20, 40, 22, 10, 6, 45, 25] }
    ];

    // Build heatmap grid
    let heatmapHTML = '<div class="heatmap-grid-container">';

    // Legend
    heatmapHTML += '<div class="heatmap-legend">';
    heatmapHTML += '<span class="legend-title">Donation Activity</span>';
    const legendSteps = [0, 25, 50, 75, 100];
    legendSteps.forEach(step => {
        const intensity = step / 100;
        const bgColor = `rgba(229, 62, 62, ${intensity * 0.8 + 0.1})`;
        heatmapHTML += `<div class="legend-step" style="background: ${bgColor};">${step}</div>`;
    });
    heatmapHTML += '</div>';

    // Header row with blood groups
    heatmapHTML += '<div class="heatmap-row heatmap-header-row">';
    heatmapHTML += '<div class="heatmap-region-label">Region</div>';
    bloodGroups.forEach(bg => {
        heatmapHTML += `<div class="heatmap-blood-group-header">${bg}</div>`;
    });
    heatmapHTML += '</div>';

    // Data rows
    heatmapMatrix.forEach(row => {
        heatmapHTML += '<div class="heatmap-row">';
        heatmapHTML += `<div class="heatmap-region-label">${row.region}</div>`;
        row.data.forEach(value => {
            const intensity = value / 100;
            const bgColor = `rgba(229, 62, 62, ${intensity * 0.8 + 0.1})`;
            const textColor = value > 50 ? '#fff' : '#333';
            heatmapHTML += `<div class="heatmap-cell" style="background: ${bgColor}; color: ${textColor};" title="${row.region} - ${value} donations for ${bg}">${value}</div>`;
        });
        heatmapHTML += '</div>';
    });

    heatmapHTML += '</div>';

    heatmapContainer.innerHTML = heatmapHTML;
}

// ===== TESTIMONIAL SLIDER =====
function initTestimonialSlider() {
    const slider = document.getElementById('testimonials-slider');
    if (!slider) return;

    const testimonials = slider.querySelectorAll('.testimonial-card');
    if (testimonials.length <= 1) return;

    let currentIndex = 0;

    setInterval(() => {
        testimonials.forEach((t, i) => {
            t.style.display = i === currentIndex ? 'block' : 'none';
        });
        currentIndex = (currentIndex + 1) % testimonials.length;
    }, 5000);

    // Show first testimonial
    testimonials.forEach((t, i) => {
        t.style.display = i === 0 ? 'block' : 'none';
    });
}

// ===== BACK TO TOP BUTTON =====
function initBackToTop() {
    const backToTop = document.getElementById('back-to-top');
    if (!backToTop) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > 300) {
            backToTop.classList.add('visible');
        } else {
            backToTop.classList.remove('visible');
        }
    });

    backToTop.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });
}

// ===== NOTIFICATION HELPER =====
function showNotification(message, type = 'info') {
    // Check if notification function exists in main.js
    if (typeof window.showNotification === 'function') {
        window.showNotification(message, type);
        return;
    }

    // Create a simple notification
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 5px;
        color: white;
        font-weight: 500;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        animation: slideIn 0.3s ease;
    `;

    const bgColor = type === 'error' ? '#dc3545' : type === 'success' ? '#28a745' : '#007bff';
    notification.style.backgroundColor = bgColor;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 4000);
}

// ===== INITIALIZE HOME PAGE =====
document.addEventListener('DOMContentLoaded', function() {
    renderHeatmap();
    initTestimonialSlider();
    initBackToTop();

    // Add styles for heatmap
    const style = document.createElement('style');
    style.textContent = `
        .heatmap-grid {
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        .heatmap-item {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .heatmap-bar {
            min-width: 100px;
            padding: 5px 10px;
            border-radius: 3px;
            color: white;
            font-weight: 500;
            min-height: 25px;
            display: flex;
            align-items: center;
        }
        .heatmap-label {
            font-weight: 500;
        }
        .back-to-top {
            opacity: 0;
            visibility: hidden;
            transition: all 0.3s ease;
        }
        .back-to-top.visible {
            opacity: 1;
            visibility: visible;
        }
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
});