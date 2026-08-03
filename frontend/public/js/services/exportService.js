// ===== EXPORT SERVICE =====
// BloodFinder AI - Excel Export/Import Frontend Service

class ExportService {
    // Export search history as Excel (triggers browser download)
    exportSearchHistory() {
        // The backend returns the Excel file as a download via Content-Disposition
        // We open it in a new tab so the browser handles the download
        const token = localStorage.getItem('token');
        const url = token
            ? `${API_BASE_URL}/api/export/search-history`
            : `${API_BASE_URL}/api/export/search-history`;
        window.open(url, '_blank');
    }

    // Export donors list as Excel (requires auth)
    async exportDonors() {
        try {
            const token = localStorage.getItem('token');
            const headers = {};
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            // Use a direct fetch to get the blob (not fetchAPI which expects JSON)
            const response = await fetch(`${API_BASE_URL}/api/export/donors`, {
                headers,
            });

            if (!response.ok) {
                throw new Error('Failed to export donors');
            }

            // Get the filename from Content-Disposition header
            const disposition = response.headers.get('Content-Disposition');
            let filename = 'donors.xlsx';
            if (disposition && disposition.indexOf('filename=') !== -1) {
                filename = disposition
                    .split('filename=')[1]
                    .trim()
                    .replace(/['"]/g, '');
            }

            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(downloadUrl);

            showNotification(`Donor list exported to ${filename}`, 'success');
            return { success: true, filename };
        } catch (error) {
            console.error('Export error:', error);
            showNotification(error.message || 'Export failed', 'error');
            throw error;
        }
    }

    // Import donors from Excel file (admin only)
    async importDonors(file) {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('Authentication required');
            }

            // Read file as base64
            const arrayBuffer = await file.arrayBuffer();
            const base64 = btoa(
                String.fromCharCode(...new Uint8Array(arrayBuffer)),
            );

            const response = await fetch(`${API_BASE_URL}/api/export/import-donors`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({
                    fileName: file.name,
                    data: base64,
                }),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                showNotification(
                    `Import complete: ${data.data.imported} imported, ${data.data.skipped} skipped`,
                    'success',
                );
                return data;
            } else {
                throw new Error(data.message || 'Import failed');
            }
        } catch (error) {
            console.error('Import error:', error);
            showNotification(error.message || 'Import failed', 'error');
            throw error;
        }
    }

    // Download a sample Excel template
    downloadSampleTemplate() {
        // Create a sample Excel file using ExcelJS and trigger download
        // For now, create a simple CSV-like text that Excel can open
        // A proper template would use SheetJS, but for simplicity we provide a downloadable template
        const templateContent = [
            'First Name,Last Name,Email,Phone,Blood Group,Date of Birth,City,State,Pincode,Available,Total Donations,Last Donation,Verified,Registration Date',
            'John,Doe,john@example.com,+91 9876543210,O+,1990-05-15,Mumbai,Maharashtra,400001,Yes,5,2024-06-01,Yes,2024-01-15',
            'Jane,Smith,jane@example.com,+91 9876543211,A-,1985-12-03,Delhi,Delhi,110001,Yes,3,2024-05-20,Yes,2024-02-10',
        ].join('\n');

        const blob = new Blob([templateContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'donor_import_template.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);

        showNotification('Sample template downloaded (CSV format)', 'info');
    }
}

// Create singleton instance
const exportService = new ExportService();
