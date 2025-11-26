document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('job-card-form');
    const tableBody = document.getElementById('job-cards-tbody');
    const searchInput = document.getElementById('job-search'); 
    
    // Photo Upload Inputs and Previews
    const customerSelfieInput = document.getElementById('customerSelfie');
    const selfiePreviewDiv = document.getElementById('selfiePreview');
    const devicePhotoInput = document.getElementById('devicePhoto');
    const devicePhotoPreviewDiv = document.getElementById('devicePhotoPreview');

    let jobCards = JSON.parse(localStorage.getItem('jobCards')) || [];

    const statusTextMap = {
        'pending': '⏳ Pending (Work not started)',
        'in-progress': '⚙️ In Progress (Repair/Diagnosis underway)',
        'ready': '✅ Ready (Ready for pickup)',
        'delivered': '📦 Delivered'
    };

    // Function to generate a unique Job ID
    function generateUniqueId() {
        const prefix = "JOB-";
        let randomNum;
        let newId;
        do {
            randomNum = Math.floor(Math.random() * 9000) + 1000;
            newId = prefix + randomNum;
        } while (jobCards.some(card => card.id === newId));
        return newId;
    }
    
    // ASYNC HELPER FUNCTION TO CONVERT MULTIPLE FILES TO BASE64 ARRAY
    function filesToBase64(files) {
        const promises = [];
        for (const file of files) {
            promises.push(new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve(e.target.result);
                reader.readAsDataURL(file);
            }));
        }
        return Promise.all(promises);
    }
    
    // Helper function for image preview
    function setupPhotoPreview(inputElement, previewDiv) {
        inputElement.addEventListener('change', (event) => {
            previewDiv.innerHTML = '';
            const files = event.target.files;
            if (files && files.length > 0) {
                previewDiv.style.border = '1px solid #ccc';
                previewDiv.style.padding = '5px';
                previewDiv.classList.remove('empty');

                for (let i = 0; i < files.length; i++) {
                    const file = files[i];
                    const reader = new FileReader();
                    
                    const smallPreviewDiv = document.createElement('div');
                    smallPreviewDiv.classList.add('small-preview'); 
                    
                    reader.onload = (e) => {
                        const img = document.createElement('img');
                        img.src = e.target.result;
                        smallPreviewDiv.appendChild(img);
                    };
                    reader.readAsDataURL(file);
                    previewDiv.appendChild(smallPreviewDiv);
                }
            } else {
                previewDiv.innerHTML = '';
                previewDiv.style.border = 'none';
                previewDiv.style.padding = '0';
                previewDiv.classList.add('empty');
            }
        });
        if (!inputElement.files || inputElement.files.length === 0) {
            previewDiv.classList.add('empty');
        }
    }

    setupPhotoPreview(customerSelfieInput, selfiePreviewDiv);
    setupPhotoPreview(devicePhotoInput, devicePhotoPreviewDiv);

    // Search functionality 
    searchInput.addEventListener('keyup', () => {
        renderJobCards(searchInput.value.toLowerCase());
    });
    
    // Function to update job status from table dropdown
    function updateJobStatus(jobId, newStatus) {
        const jobIndex = jobCards.findIndex(card => card.id === jobId);
        
        if (jobIndex !== -1) {
            jobCards[jobIndex].status = newStatus;
            localStorage.setItem('jobCards', JSON.stringify(jobCards));
            
            renderJobCards(searchInput.value.toLowerCase());
            
            alert(`Status for Job ID ${jobId} updated to ${statusTextMap[newStatus]}!`);
        }
    }

    // NEW FUNCTION: Delete Job Card
    window.deleteJobCard = function(jobId) {
        if (confirm(`Are you sure you want to DELETE Job ID ${jobId}? This action cannot be undone.`)) {
            // Filter out the job card with the matching ID
            jobCards = jobCards.filter(card => card.id !== jobId);
            localStorage.setItem('jobCards', JSON.stringify(jobCards));
            
            renderJobCards(searchInput.value.toLowerCase());
            alert(`Job Card ${jobId} successfully deleted.`);
        }
    }

    // Form Submission Logic
    form.addEventListener('submit', async (e) => { 
        e.preventDefault();
        
        // --- 1. HANDLE JOB ID ---
        let jobIdManual = document.getElementById('jobIdManual').value.trim();
        let finalJobId;

        if (jobIdManual) {
            // Check for duplicates if ID is entered manually
            if (jobCards.some(card => card.id.toLowerCase() === jobIdManual.toLowerCase())) {
                alert(`Error: Job ID "${jobIdManual}" already exists. Please enter a unique ID.`);
                return; // Stop form submission
            }
            finalJobId = jobIdManual.toUpperCase();
        } else {
            // Auto-generate if manual field is blank
            finalJobId = generateUniqueId();
        }
        // --- END JOB ID HANDLING ---

        const checkedAccessories = Array.from(document.querySelectorAll('input[name="accessory"]:checked'))
            .map(cb => cb.value);
        const otherAccessory = document.getElementById('acc_other').value.trim();
        
        let allAccessories = checkedAccessories;
        if (otherAccessory) {
            allAccessories = allAccessories.concat(otherAccessory.split(',').map(item => item.trim()).filter(item => item));
        }

        // --- ASYNC PHOTO HANDLING ---
        const customerSelfieFile = document.getElementById('customerSelfie').files[0];
        let customerSelfieBase64 = null;
        if (customerSelfieFile) {
            customerSelfieBase64 = (await filesToBase64([customerSelfieFile]))[0]; 
        }
        
        const deviceFiles = document.getElementById('devicePhoto').files;
        const devicePhotosArray = deviceFiles.length > 0 ? await filesToBase64(deviceFiles) : []; 
        // --- END ASYNC PHOTO HANDLING ---

        const newJobCard = {
            id: finalJobId, // Use the determined ID
            customerName: document.getElementById('customerName').value,
            contactNumber: document.getElementById('contactNumber').value,
            customerSelfieBase64: customerSelfieBase64, 
            
            deviceType: document.getElementById('deviceType').value, 
            technician: document.getElementById('technician').value,
            accessories: allAccessories,
            
            deviceModel: document.getElementById('deviceModel').value,
            serialNumber: document.getElementById('serialNumber').value,
            devicePhotoBase64: devicePhotosArray, 
            
            reportedIssue: document.getElementById('reportedIssue').value,
            status: document.getElementById('status').value,
            estimatedCost: document.getElementById('estimatedCost').value,
            date: new Date().toLocaleDateString('en-US'),
        };

        jobCards.push(newJobCard);
        localStorage.setItem('jobCards', JSON.stringify(jobCards));
        
        renderJobCards(); 
        form.reset();
        
        // Reset photo previews after successful submission
        selfiePreviewDiv.innerHTML = '';
        selfiePreviewDiv.style.border = 'none';
        selfiePreviewDiv.style.padding = '0';
        selfiePreviewDiv.classList.add('empty');

        devicePhotoPreviewDiv.innerHTML = '';
        devicePhotoPreviewDiv.style.border = 'none';
        devicePhotoPreviewDiv.style.padding = '0';
        devicePhotoPreviewDiv.classList.add('empty');

        alert(`Job Card ID ${newJobCard.id} successfully saved!`);
    });

    
    // Function to create WhatsApp Receipt Button
    function createReceiptButton(card) {
        const accessoriesList = card.accessories && card.accessories.length > 0 ? card.accessories.join(', ') : 'None';
        const message = `
🙏 *DEVICE RECEIVED - QIT SOLUTIONS* 🙏

Dear ${card.customerName},
Your device has been successfully received for service.

*JOB DETAILS:*
- *Job ID:* ${card.id}
- *Date Received:* ${card.date}
- *Device Type/Model:* ${card.deviceType} - ${card.deviceModel}
- *Reported Issue:* ${card.reportedIssue}
- *Accessories Received:* ${accessoriesList}

We will notify you soon with the diagnosis/repair status.
Thank you for choosing QIT SOLUTIONS.
`;

        const encodedMessage = encodeURIComponent(message);
        const waLink = `https://wa.me/${card.contactNumber}?text=${encodedMessage}`;

        const button = document.createElement('a');
        button.href = waLink;
        button.target = "_blank"; 
        button.classList.add('whatsapp-btn', 'receipt-btn'); 
        button.textContent = '🧾 Send Receipt'; 

        return button;
    }
    
    // Function to create WhatsApp Update Button
    function createWhatsAppButton(card) {
        const message = `Hello ${card.customerName},\nThe current status of your device ${card.deviceModel} (Job ID: ${card.id}) is *${statusTextMap[card.status]}*. \n\nWe will contact you shortly.\n- QIT SOLUTIONS`; 
        const encodedMessage = encodeURIComponent(message);
        const waLink = `https://wa.me/${card.contactNumber}?text=${encodedMessage}`;

        const button = document.createElement('a');
        button.href = waLink;
        button.target = "_blank"; 
        button.classList.add('whatsapp-btn');
        button.textContent = '💬 Send Update'; 

        return button;
    }


    // Function to render the table (MODIFIED: Added Delete Button)
    function renderJobCards(searchTerm = '') {
        tableBody.innerHTML = ''; 
        
        const filteredCards = jobCards.filter(card => {
            if (searchTerm === '') {
                return true; 
            }
            const idMatch = card.id.toLowerCase().includes(searchTerm);
            const contactMatch = card.contactNumber.includes(searchTerm);
            
            return idMatch || contactMatch;
        });


        if (filteredCards.length === 0) {
            const message = searchTerm ? `No jobs found matching "${searchTerm}".` : `No job cards recorded yet.`;
            // Updated colspan to 13
            tableBody.innerHTML = `<tr><td colspan="13" style="text-align: center;">${message}</td></tr>`;
            return;
        }

        filteredCards.forEach(card => {
            const row = tableBody.insertRow();
            
            // 1. Photo Cell
            const photoCell = row.insertCell();
            if (card.customerSelfieBase64) {
                const img = document.createElement('img');
                img.src = card.customerSelfieBase64;
                img.classList.add('profile-pic');
                photoCell.appendChild(img);
            } else {
                const defaultIcon = document.createElement('div');
                defaultIcon.classList.add('profile-pic', 'default');
                defaultIcon.textContent = "👤"; 
                photoCell.appendChild(defaultIcon);
            }

            // 2-6. Job ID, Customer Name, Device Type, Device Model, Reported Issue
            row.insertCell().textContent = card.id;
            row.insertCell().textContent = card.customerName;
            row.insertCell().textContent = card.deviceType;
            row.insertCell().textContent = card.deviceModel;
            row.insertCell().textContent = card.reportedIssue.substring(0, 50) + (card.reportedIssue.length > 50 ? '...' : ''); 
            
            // 7. Device Photo Preview
            const devicePhotoCell = row.insertCell();
            const photoArray = card.devicePhotoBase64; 

            if (photoArray && photoArray.length > 0) {
                const photoButton = document.createElement('button');
                photoButton.textContent = `View ${photoArray.length} Photo(s)`; 
                photoButton.classList.add('view-photo-btn');
                
                photoButton.onclick = () => {
                    const newWindow = window.open();
                    let imageHTML = '';
                    photoArray.forEach((base64Image, index) => {
                        imageHTML += `<h3 style="margin-top: 20px;">Photo ${index + 1}</h3><img src="${base64Image}" style="max-width: 90%; height: auto; display: block; margin: 10px auto; border: 1px solid #ccc;">`;
                    });
                    
                    newWindow.document.write(`
                        <html>
                            <head><title>Device Photos: ${card.id}</title></head>
                            <body style="text-align: center; font-family: Arial, sans-serif;">
                                <h1>Device Photos for Job ID: ${card.id}</h1>
                                ${imageHTML}
                            </body>
                        </html>
                    `);
                    newWindow.document.close();
                };
                devicePhotoCell.appendChild(photoButton);
            } else {
                devicePhotoCell.textContent = 'N/A';
            }

            // 8-9. Assigned To, Accessories
            row.insertCell().textContent = card.technician || 'Unassigned';
            row.insertCell().textContent = card.accessories && card.accessories.length > 0 ? card.accessories.join(', ') : 'None';
            
            // 10. Status (Editable Dropdown)
            const statusCell = row.insertCell();
            statusCell.classList.add(`status-${card.status}`);

            const statusSelect = document.createElement('select');
            statusSelect.classList.add('status-select');
            statusSelect.setAttribute('data-job-id', card.id);

            for (const statusValue in statusTextMap) {
                const option = document.createElement('option');
                option.value = statusValue;
                option.textContent = statusTextMap[statusValue];
                if (statusValue === card.status) {
                    option.selected = true;
                }
                statusSelect.appendChild(option);
            }

            statusSelect.addEventListener('change', (e) => {
                const jobId = e.target.getAttribute('data-job-id');
                const newStatus = e.target.value;
                updateJobStatus(jobId, newStatus);
            });

            statusCell.appendChild(statusSelect);

            // 11. Date
            row.insertCell().textContent = card.date;

            // 12. Action (WhatsApp - Both buttons added here)
            const actionCell = row.insertCell();
            
            // 1. Send Receipt Button 
            const receiptButton = createReceiptButton(card);
            actionCell.appendChild(receiptButton);
            
            // 2. Send Status Update Button 
            const waButton = createWhatsAppButton(card);
            actionCell.appendChild(waButton); 
            
            // 13. NEW Delete Cell
            const deleteCell = row.insertCell();
            const deleteButton = document.createElement('button');
            deleteButton.textContent = '🗑️ Delete';
            deleteButton.classList.add('delete-btn');
            deleteButton.onclick = () => deleteJobCard(card.id);
            deleteCell.appendChild(deleteButton);
        });
    }
    
    // Load and render existing cards on page load
    renderJobCards();
});