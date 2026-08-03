// ===== DASHBOARD JAVASCRIPT =====
// BloodFinder AI - Dashboard Interactive Features

document.addEventListener("DOMContentLoaded", function () {
  // ===== TAB NAVIGATION =====
  const dashboardNavLinks = document.querySelectorAll(".dashboard-nav a");
  const dashboardSections = document.querySelectorAll(".dashboard-section");

  dashboardNavLinks.forEach((link) => {
    link.addEventListener("click", function (e) {
      e.preventDefault();

      // Update active nav link
      dashboardNavLinks.forEach((l) => l.classList.remove("active"));
      this.classList.add("active");

      // Show corresponding section
      const targetId = this.getAttribute("href").substring(1);
      dashboardSections.forEach((section) => {
        section.classList.remove("active");
        if (section.id === targetId) {
          section.classList.add("active");
        }
      });
    });
  });

  // ===== AVAILABILITY TOGGLE =====
  const availabilityToggle = document.getElementById("availability-toggle");
  if (availabilityToggle) {
    availabilityToggle.addEventListener("change", async function () {
      const isAvailable = this.checked;
      try {
        const response = await donorService.updateAvailability(isAvailable);
        if (response.success) {
          showNotification(
            `Availability updated to ${isAvailable ? "Available" : "Unavailable"}`,
            "success",
          );
        }
      } catch (error) {
        console.error("Error updating availability:", error);
        // Revert toggle on error
        this.checked = !isAvailable;
        showNotification("Failed to update availability", "error");
      }
    });
  }

  // ===== DARK MODE TOGGLE =====
  const darkModeToggle = document.getElementById("dark-mode-toggle");
  const body = document.body;

  // Check for saved theme preference
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "theme-dark") {
    body.classList.add("theme-dark");
    if (darkModeToggle) darkModeToggle.checked = true;
  }

  if (darkModeToggle) {
    darkModeToggle.addEventListener("change", function () {
      if (this.checked) {
        body.classList.add("theme-dark");
        localStorage.setItem("theme", "theme-dark");
      } else {
        body.classList.remove("theme-dark");
        localStorage.setItem("theme", "light");
      }
    });
  }

  // ===== ELIGIBILITY CALCULATOR =====
  const eligibilityForm = document.getElementById("eligibility-form");
  const eligibilityResult = document.getElementById("eligibility-result");

  if (eligibilityForm) {
    eligibilityForm.addEventListener("submit", function (e) {
      e.preventDefault();

      const lastDonationDate = document.getElementById("last-donation-date").value;
      const weight = parseFloat(document.getElementById("donor-weight").value);
      const age = parseInt(document.getElementById("donor-age").value);

      let isEligible = true;
      const reasons = [];

      // Check age (must be 18-65)
      if (age < 18) {
        isEligible = false;
        reasons.push("You must be at least 18 years old");
      } else if (age > 65) {
        isEligible = false;
        reasons.push("You must be under 65 years old");
      }

      // Check weight (must be at least 45kg / 99lbs)
      if (weight < 45) {
        isEligible = false;
        reasons.push("You must weigh at least 45 kg (99 lbs)");
      }

      // Check last donation date (must be at least 56 days ago)
      if (lastDonationDate) {
        const lastDonation = new Date(lastDonationDate);
        const today = new Date();
        const daysSinceLastDonation = Math.floor(
          (today - lastDonation) / (1000 * 60 * 60 * 24),
        );
        if (daysSinceLastDonation < 56) {
          isEligible = false;
          const daysRemaining = 56 - daysSinceLastDonation;
          reasons.push(
            `You must wait ${daysRemaining} more days before donating again`,
          );
        }
      }

      // Display result
      if (eligibilityResult) {
        if (isEligible) {
          eligibilityResult.innerHTML = `
            <div class="eligibility-result eligible">
              <i class="fas fa-check-circle"></i>
              <div>
                <h4>You are eligible to donate!</h4>
                <p>You meet all the requirements for blood donation.</p>
              </div>
            </div>
          `;
        } else {
          eligibilityResult.innerHTML = `
            <div class="eligibility-result not-eligible">
              <i class="fas fa-times-circle"></i>
              <div>
                <h4>You are not eligible to donate yet</h4>
                <ul>${reasons.map((r) => `<li>${r}</li>`).join("")}</ul>
              </div>
            </div>
          `;
        }
      }
    });
  }

  // ===== NOTIFICATION CENTER =====
  const notificationList = document.getElementById("notification-list");

  // Sample notifications (in a real app, these would come from the API)
  const notifications = [
    {
      id: 1,
      title: "New Blood Request",
      message: "A patient in your area needs O+ blood urgently",
      time: "2 hours ago",
      type: "urgent",
      read: false,
    },
    {
      id: 2,
      title: "Donation Reminder",
      message: "You are eligible to donate blood again",
      time: "1 day ago",
      type: "info",
      read: false,
    },
    {
      id: 3,
      title: "Request Update",
      message: "Your blood request #BR-2024-001 has been fulfilled",
      time: "3 days ago",
      type: "success",
      read: true,
    },
  ];

  if (notificationList) {
    notificationList.innerHTML = notifications
      .map(
        (notif) => `
      <div class="notification-item ${notif.read ? "read" : "unread"} ${notif.type}">
        <div class="notification-icon">
          <i class="fas fa-${notif.type === "urgent" ? "exclamation-circle" : notif.type === "info" ? "info-circle" : "check-circle"}"></i>
        </div>
        <div class="notification-content">
          <h4>${notif.title}</h4>
          <p>${notif.message}</p>
          <span class="notification-time">${notif.time}</span>
        </div>
        <button class="notification-dismiss" data-id="${notif.id}">
          <i class="fas fa-times"></i>
        </button>
      </div>
    `,
      )
      .join("");

    // Add event listeners to dismiss buttons
    const dismissButtons = notificationList.querySelectorAll(".notification-dismiss");
    dismissButtons.forEach((btn) => {
      btn.addEventListener("click", function () {
        const id = parseInt(this.getAttribute("data-id"));
        const item = this.closest(".notification-item");
        item.remove();
      });
    });
  }

  // ===== ACHIEVEMENT BADGES =====
  const badgesContainer = document.getElementById("achievement-badges");

  const achievements = [
    {
      id: 1,
      name: "First Donation",
      description: "Completed your first blood donation",
      icon: "tint",
      earned: true,
    },
    {
      id: 2,
      name: "Life Saver",
      description: "Donated 5 times",
      icon: "heart",
      earned: true,
    },
    {
      id: 3,
      name: "Hero Donor",
      description: "Donated 10 times",
      icon: "star",
      earned: false,
    },
    {
      id: 4,
      name: "Platinum Donor",
      description: "Donated 25 times",
      icon: "gem",
      earned: false,
    },
    {
      id: 5,
      name: "Community Hero",
      description: "Referred 3 donors",
      icon: "users",
      earned: true,
    },
    {
      id: 6,
      name: "Emergency Responder",
      description: "Responded to 5 emergency requests",
      icon: "bolt",
      earned: false,
    },
  ];

  if (badgesContainer) {
    badgesContainer.innerHTML = achievements
      .map(
        (badge) => `
      <div class="achievement-badge ${badge.earned ? "earned" : "locked"}">
        <div class="badge-icon">
          <i class="fas fa-${badge.icon}"></i>
        </div>
        <div class="badge-info">
          <h4>${badge.name}</h4>
          <p>${badge.description}</p>
        </div>
        ${badge.earned ? '<span class="badge-earned"><i class="fas fa-check"></i></span>' : '<span class="badge-locked"><i class="fas fa-lock"></i></span>'}
      </div>
    `,
      )
      .join("");
  }

  // ===== PROFILE FORM HANDLING =====
  const profileForm = document.getElementById("profile-form");
  if (profileForm) {
    profileForm.addEventListener("submit", async function (e) {
      e.preventDefault();

      const formData = new FormData(profileForm);
      const profileData = {};
      formData.forEach((value, key) => {
        profileData[key] = value;
      });

      try {
        // In a real app, this would call the API to update the profile
        showNotification("Profile updated successfully!", "success");
      } catch (error) {
        console.error("Error updating profile:", error);
        showNotification("Failed to update profile", "error");
      }
    });
  }

  // ===== SETTINGS FORM HANDLING =====
  const settingsForm = document.getElementById("settings-form");
  if (settingsForm) {
    settingsForm.addEventListener("submit", async function (e) {
      e.preventDefault();

      const formData = new FormData(settingsForm);
      const settingsData = {};
      formData.forEach((value, key) => {
        settingsData[key] = value;
      });

      try {
        showNotification("Settings saved successfully!", "success");
      } catch (error) {
        console.error("Error saving settings:", error);
        showNotification("Failed to save settings", "error");
      }
    });
  }

  // ===== DONATION HISTORY CHART =====
  const chartContainer = document.getElementById("donation-chart");
  if (chartContainer) {
    // Simple bar chart using CSS
    const monthlyData = [
      { month: "Jan", count: 2 },
      { month: "Feb", count: 1 },
      { month: "Mar", count: 3 },
      { month: "Apr", count: 0 },
      { month: "May", count: 2 },
      { month: "Jun", count: 1 },
      { month: "Jul", count: 0 },
      { month: "Aug", count: 0 },
      { month: "Sep", count: 0 },
      { month: "Oct", count: 0 },
      { month: "Nov", count: 0 },
      { month: "Dec", count: 0 },
    ];

    const maxCount = Math.max(...monthlyData.map((d) => d.count), 1);

    chartContainer.innerHTML = `
      <div class="chart-container">
        ${monthlyData
          .map(
            (d) => `
          <div class="chart-bar-container">
            <div class="chart-bar" style="height: ${(d.count / maxCount) * 100}%;">
              <span class="chart-value">${d.count}</span>
            </div>
            <span class="chart-label">${d.month}</span>
          </div>
        `,
          )
          .join("")}
      </div>
    `;
  }

  // ===== UPCOMING APPOINTMENTS =====
  const appointmentsContainer = document.getElementById("upcoming-appointments");
  if (appointmentsContainer) {
    const appointments = [
      {
        id: 1,
        date: "2024-08-15",
        time: "10:00 AM",
        location: "City Hospital, Mumbai",
        status: "confirmed",
      },
      {
        id: 2,
        date: "2024-09-20",
        time: "02:30 PM",
        location: "Red Cross Center, Delhi",
        status: "pending",
      },
    ];

    appointmentsContainer.innerHTML = appointments
      .map(
        (apt) => `
      <div class="appointment-card">
        <div class="appointment-date">
          <span class="date-day">${new Date(apt.date).getDate()}</span>
          <span class="date-month">${new Date(apt.date).toLocaleString("default", { month: "short" })}</span>
        </div>
        <div class="appointment-details">
          <h4>${apt.time}</h4>
          <p>${apt.location}</p>
        </div>
        <span class="status-badge status-${apt.status}">${apt.status}</span>
      </div>
    `,
      )
      .join("");
  }

  // ===== LOAD DONOR DATA =====
  async function loadDonorData() {
    try {
      // Load donor stats
      const statsResponse = await donorService.getDonorStats();
      if (statsResponse.success && statsResponse.data) {
        const stats = statsResponse.data;
        // Update dashboard cards
        const cards = document.querySelectorAll(".dashboard-card .value");
        if (cards.length >= 4) {
          cards[0].textContent = stats.totalDonations || 0;
          cards[1].textContent = (stats.totalDonations || 0) * 2;
          cards[2].textContent = "0";
          cards[3].textContent = "4.8";
        }
      }
    } catch (error) {
      console.log("Using sample data for dashboard (API not available)");
      // Sample data is already in the HTML
    }
  }

  // Load donor data on page load
  loadDonorData();
});
