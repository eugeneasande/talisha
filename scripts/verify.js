  tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    colors: {
                        brand: {
                            50: '#ecfdf5',
                            100: '#d1fae5',
                            500: '#10b981',
                            600: '#059669',
                            700: '#047857',
                        }
                    }
                }
            }
        }

        
const CONFIG = {
            API_URL: 'https://script.google.com/macros/s/AKfycby7IgSMj1abbkU5FdmAYtF3k-XqO92fT2GS3IFDJrg-iQpVijPS0uAhD8lYJJJrLHd_/exec'
        };

        const stateLoading = document.getElementById('state-loading');
        const stateSuccess = document.getElementById('state-success');
        const stateError = document.getElementById('state-error');
        const errorMessage = document.getElementById('error-message');

        function switchState(stateId) {
            stateLoading.classList.add('hidden');
            stateSuccess.classList.add('hidden');
            stateError.classList.add('hidden');
            document.getElementById(stateId).classList.remove('hidden');
        }

        function showError(msg, title = 'Verification Failed') {
            document.getElementById('error-title').textContent = title;
            errorMessage.textContent = msg;
            switchState('state-error');
        }

        async function initVerification() {
            if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                document.documentElement.classList.add('dark');
            }

            const urlParams = new URLSearchParams(window.location.search);
            const receiptNo = urlParams.get('receipt');
            const token = urlParams.get('token');

            if (!receiptNo || !token) {
                showError('Missing validation parameters. Please scan the QR code directly from the receipt.');
                return;
            }

            try {
                const endpoint = `${CONFIG.API_URL}?action=verifyReceipt&receipt_no=${encodeURIComponent(receiptNo)}&token=${encodeURIComponent(token)}`;
                
                const response = await fetch(endpoint, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json'
                    }
                });

                const data = await response.json();

                if (data.status === 'success' || data.success === true) {
                    
                    const receiptData = data.receipt;
                    
                    document.getElementById('res-receipt-no').textContent = receiptData.receipt_no || receiptNo;
                    
                    let dateStr = receiptData.date || 'N/A';
                    if(dateStr !== 'N/A') {
                        try {
                            const d = new Date(dateStr);
                            dateStr = d.toLocaleDateString('en-GB');
                        } catch(e){}
                    }
                    document.getElementById('res-date').textContent = dateStr;
                    document.getElementById('res-customer').textContent = receiptData.name || 'Guest';
                    
                    document.getElementById('res-model').textContent = receiptData.model || receiptData.items || 'Standard Goods';

                    const badge = document.getElementById('usage-badge');
                    if (data.usage_count !== undefined && data.max_uses !== undefined) {
                        badge.textContent = `Scan ${data.usage_count} of ${data.max_uses}`;
                        
                        if (data.usage_count >= data.max_uses) {
                            badge.classList.remove('bg-brand-50', 'text-brand-700', 'dark:bg-brand-900/30', 'dark:text-brand-400', 'border-brand-200', 'dark:border-brand-800');
                            badge.classList.add('bg-yellow-100', 'text-yellow-800', 'dark:bg-yellow-900/50', 'dark:text-yellow-400', 'border-yellow-300', 'dark:border-yellow-700');
                            badge.textContent = `Final Scan (${data.max_uses} of ${data.max_uses})`;
                        }
                    } else {
                        badge.textContent = `Verified Scan`;
                    }

                    switchState('state-success');
                } else {
                    let errorMsg = data.message || 'The QR link is invalid, expired, or has reached its maximum scan limit.';
                    let errorTitle = 'Verification Failed';

                    if (errorMsg.toLowerCase().includes('already used') || errorMsg.toLowerCase().includes('limit')) {
                        errorTitle = 'Scan Limit Exceeded';
                        errorMsg = 'This receipt has reached its maximum allowed number of scans. Please contact the admin to reset the verification token.';
                    }

                    showError(errorMsg, errorTitle);
                }

            } catch (error) {
                console.error("Verification Error:", error);
                showError('Network error occurred while trying to reach ASAX CLOUD servers. Please try again.');
            }
        }

        document.addEventListener('DOMContentLoaded', initVerification);        