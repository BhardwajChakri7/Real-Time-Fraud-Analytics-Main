// Application State
const AppState = {
    currentUser: null,
    currentPage: 'login',
    uploadedFiles: [],
    analysisResults: null,
    isLoggedIn: false
};

// Configuration
const CONFIG = {
    apiKey: "AIzaSyBpHB6RWpv7Dp6WLR8MLABDMYimPEtWXnw",
    backendUrl: "http://localhost:5000/api",
    loginCredentials: {
        username: "admin",
        password: "fraud2024"
    },
    colors: {
        primary: "#1a1a2e",
        secondary: "#16213e", 
        accent: "#0f4c75",
        success: "#00b894",
        danger: "#e17055",
        warning: "#fdcb6e",
        info: "#74b9ff"
    }
};

// Chart colors for Chart.js
const CHART_COLORS = ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F', '#DB4545', '#D2BA4C', '#964325', '#944454', '#13343B'];

// DOM Elements
function getElements() {
    return {
        loginPage: document.getElementById('login-page'),
        uploadPage: document.getElementById('upload-page'),
        analyticsPage: document.getElementById('analytics-page'),
        navbar: document.getElementById('navbar'),
        loading: document.getElementById('loading'),
        loginForm: document.getElementById('login-form'),
        loginError: document.getElementById('login-error'),
        dropZone: document.getElementById('drop-zone'),
        fileInput: document.getElementById('file-input'),
        fileList: document.getElementById('file-list'),
        filesContainer: document.getElementById('files-container'),
        processFiles: document.getElementById('process-files'),
        resultsSection: document.getElementById('results-section'),
        viewAnalytics: document.getElementById('view-analytics'),
        navUpload: document.getElementById('nav-upload'),
        navAnalytics: document.getElementById('nav-analytics'),
        logout: document.getElementById('logout'),
        usernameInput: document.getElementById('username'),
        passwordInput: document.getElementById('password')
    };
}

let elements = {};

// Utility Functions
function showLoading() {
    if (elements.loading) {
        elements.loading.classList.remove('hidden');
    }
}

function hideLoading() {
    if (elements.loading) {
        elements.loading.classList.add('hidden');
    }
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.add('hidden');
    });
    const targetPage = document.getElementById(pageId);
    if (targetPage) {
        targetPage.classList.remove('hidden');
    }
    AppState.currentPage = pageId.replace('-page', '');
    updateNavigation();
}

function updateNavigation() {
    if (!AppState.isLoggedIn) {
        if (elements.navbar) {
            elements.navbar.classList.add('hidden');
        }
        return;
    }
    
    if (elements.navbar) {
        elements.navbar.classList.remove('hidden');
    }
    
    // Update nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    if (AppState.currentPage === 'upload') {
        if (elements.navUpload) {
            elements.navUpload.classList.add('active');
        }
        if (elements.navAnalytics) {
            elements.navAnalytics.classList.remove('hidden');
        }
    } else if (AppState.currentPage === 'analytics') {
        if (elements.navAnalytics) {
            elements.navAnalytics.classList.remove('hidden');
            elements.navAnalytics.classList.add('active');
        }
    }
}

function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

// Add demo data functionality
function createDemoFile() {
    // Create a mock file object for demo purposes
    const demoFile = {
        name: 'sample_transactions.csv',
        size: 524288, // 512KB
        type: 'text/csv',
        lastModified: Date.now()
    };
    return demoFile;
}

function addDemoData() {
    if (AppState.isLoggedIn) {
        const demoFile = createDemoFile();
        AppState.uploadedFiles = [demoFile];
        displayFileList([demoFile]);
        
        // Show a message about demo mode
        setTimeout(() => {
            alert('Demo file loaded! Click "Process Files" to see the analysis results.');
        }, 500);
    }
}

// Authentication Functions
function handleLogin(e) {
    e.preventDefault();
    e.stopPropagation();
    
    const usernameValue = elements.usernameInput ? elements.usernameInput.value.trim() : '';
    const passwordValue = elements.passwordInput ? elements.passwordInput.value.trim() : '';
    
    console.log('Login attempt:', { username: usernameValue, password: passwordValue });
    
    // Validate inputs
    if (!usernameValue || !passwordValue) {
        if (elements.loginError) {
            elements.loginError.textContent = 'Please enter both username and password.';
            elements.loginError.classList.remove('hidden');
        }
        return false;
    }
    
    showLoading();
    
    // Simulate API call delay
    setTimeout(() => {
        if (usernameValue === CONFIG.loginCredentials.username && 
            passwordValue === CONFIG.loginCredentials.password) {
            
            AppState.currentUser = usernameValue;
            AppState.isLoggedIn = true;
            
            if (elements.loginError) {
                elements.loginError.classList.add('hidden');
            }
            
            console.log('Login successful, redirecting to upload page');
            hideLoading();
            showPage('upload-page');
            
            // Auto-load demo data for testing
            setTimeout(() => {
                addDemoData();
            }, 1000);
            
        } else {
            if (elements.loginError) {
                elements.loginError.textContent = 'Invalid credentials. Please try again.';
                elements.loginError.classList.remove('hidden');
            }
            hideLoading();
        }
    }, 1000);
    
    return false;
}

function handleLogout() {
    AppState.currentUser = null;
    AppState.isLoggedIn = false;
    AppState.uploadedFiles = [];
    AppState.analysisResults = null;
    
    // Reset forms
    if (elements.loginForm) {
        elements.loginForm.reset();
    }
    if (elements.fileList) {
        elements.fileList.classList.add('hidden');
    }
    if (elements.resultsSection) {
        elements.resultsSection.classList.add('hidden');
    }
    if (elements.filesContainer) {
        elements.filesContainer.innerHTML = '';
    }
    
    showPage('login-page');
}

// File Upload Functions
function setupFileUpload() {
    if (!elements.dropZone || !elements.fileInput) return;
    
    // Drag and drop handlers
    elements.dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        elements.dropZone.classList.add('dragover');
    });
    
    elements.dropZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        elements.dropZone.classList.remove('dragover');
    });
    
    elements.dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        elements.dropZone.classList.remove('dragover');
        const files = Array.from(e.dataTransfer.files);
        handleFileSelection(files);
    });
    
    // Click to upload
    elements.dropZone.addEventListener('click', (e) => {
        // Prevent triggering when clicking on the "Choose Files" button
        if (e.target.classList.contains('btn')) return;
        
        if (elements.fileInput) {
            elements.fileInput.click();
        }
    });
    
    elements.fileInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        handleFileSelection(files);
    });
}

function handleFileSelection(files) {
    const validFiles = files.filter(file => {
        const validTypes = ['.csv', '.xlsx', '.xls'];
        const extension = file.name.toLowerCase().slice(file.name.lastIndexOf('.'));
        return validTypes.includes(extension) && file.size <= 10 * 1024 * 1024; // 10MB limit
    });
    
    if (validFiles.length === 0) {
        alert('Please select valid CSV or Excel files (max 10MB each)');
        return;
    }
    
    AppState.uploadedFiles = validFiles;
    displayFileList(validFiles);
}

function displayFileList(files) {
    if (!elements.filesContainer) return;
    
    elements.filesContainer.innerHTML = '';
    
    files.forEach((file, index) => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        fileItem.innerHTML = `
            <div class="file-info">
                <div class="file-name">${file.name}</div>
                <div class="file-size">${formatBytes(file.size)}</div>
            </div>
            <div class="file-status success">Ready</div>
        `;
        elements.filesContainer.appendChild(fileItem);
    });
    
    if (elements.fileList) {
        elements.fileList.classList.remove('hidden');
    }
}

function processFiles() {
    if (AppState.uploadedFiles.length === 0) {
        console.log('No files to process');
        return;
    }
    
    console.log('Processing files...');
    showLoading();
    
    // Update file status
    document.querySelectorAll('.file-status').forEach(status => {
        status.textContent = 'Processing...';
        status.className = 'file-status processing';
    });
    
    // Simulate file processing and analysis
    setTimeout(() => {
        console.log('Generating analysis results...');
        // Generate mock analysis results
        const mockResults = generateMockAnalysisResults();
        AppState.analysisResults = mockResults;
        
        // Update file status
        document.querySelectorAll('.file-status').forEach(status => {
            status.textContent = 'Completed';
            status.className = 'file-status success';
        });
        
        displayAnalysisResults(mockResults);
        hideLoading();
        console.log('Analysis complete, results displayed');
    }, 3000);
}

function generateMockAnalysisResults() {
    console.log('Generating mock analysis results...');
    return {
        accuracy: 0.94,
        precision: 0.91,
        recall: 0.89,
        f1Score: 0.90,
        classificationReport: {
            'Non-Fraud': { precision: 0.95, recall: 0.97, f1Score: 0.96, support: 1500 },
            'Fraud': { precision: 0.87, recall: 0.81, f1Score: 0.84, support: 500 }
        },
        predictions: generateMockPredictions(2000),
        fraudCount: 180,
        safeCount: 1820,
        totalCount: 2000
    };
}

function generateMockPredictions(count) {
    const predictions = [];
    
    for (let i = 0; i < count; i++) {
        const isFraud = Math.random() < 0.09; // 9% fraud rate
        const riskScore = isFraud 
            ? Math.random() * 0.4 + 0.6  // 0.6-1.0 for fraud
            : Math.random() * 0.6;       // 0.0-0.6 for non-fraud
        
        predictions.push({
            id: `TXN${String(i + 1).padStart(6, '0')}`,
            amount: Math.floor(Math.random() * 10000) + 100,
            riskScore: parseFloat(riskScore.toFixed(3)),
            prediction: isFraud ? 'Fraud' : 'Non-Fraud',
            riskLevel: riskScore > 0.7 ? 'High' : riskScore > 0.4 ? 'Medium' : 'Low'
        });
    }
    
    return predictions.sort((a, b) => b.riskScore - a.riskScore);
}

function displayAnalysisResults(results) {
    console.log('Displaying analysis results...');
    
    // Update metrics
    const accuracyEl = document.getElementById('accuracy');
    const precisionEl = document.getElementById('precision');
    const recallEl = document.getElementById('recall');
    const f1scoreEl = document.getElementById('f1score');
    
    if (accuracyEl) accuracyEl.textContent = `${(results.accuracy * 100).toFixed(1)}%`;
    if (precisionEl) precisionEl.textContent = `${(results.precision * 100).toFixed(1)}%`;
    if (recallEl) recallEl.textContent = `${(results.recall * 100).toFixed(1)}%`;
    if (f1scoreEl) f1scoreEl.textContent = `${(results.f1Score * 100).toFixed(1)}%`;
    
    // Update classification report table
    const tbody = document.getElementById('classification-tbody');
    if (tbody) {
        tbody.innerHTML = '';
        
        Object.keys(results.classificationReport).forEach(className => {
            const data = results.classificationReport[className];
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${className}</td>
                <td>${data.precision.toFixed(3)}</td>
                <td>${data.recall.toFixed(3)}</td>
                <td>${data.f1Score.toFixed(3)}</td>
                <td>${data.support}</td>
            `;
            tbody.appendChild(row);
        });
    }
    
    if (elements.resultsSection) {
        elements.resultsSection.classList.remove('hidden');
        console.log('Results section made visible');
    }
    
    // Enable analytics navigation
    if (elements.navAnalytics) {
        elements.navAnalytics.classList.remove('hidden');
    }
}

// Analytics Functions
function initializeAnalytics() {
    console.log('Initializing analytics dashboard...');
    
    if (!AppState.analysisResults) {
        console.log('No analysis results available');
        return;
    }
    
    const results = AppState.analysisResults;
    
    // Update stats cards
    const fraudCountEl = document.getElementById('fraud-count');
    const safeCountEl = document.getElementById('safe-count');
    const accuracyDisplayEl = document.getElementById('accuracy-display');
    const totalCountEl = document.getElementById('total-count');
    
    if (fraudCountEl) fraudCountEl.textContent = results.fraudCount;
    if (safeCountEl) safeCountEl.textContent = results.safeCount;
    if (accuracyDisplayEl) accuracyDisplayEl.textContent = `${(results.accuracy * 100).toFixed(1)}%`;
    if (totalCountEl) totalCountEl.textContent = results.totalCount;
    
    // Initialize charts with a small delay to ensure elements are ready
    setTimeout(() => {
        initializeCharts(results);
    }, 100);
    
    // Update high-risk table
    updateHighRiskTable(results.predictions);
    
    // Generate AI insights
    generateAIInsights(results);
    
    console.log('Analytics dashboard initialized successfully');
}

function initializeCharts(results) {
    console.log('Initializing charts...');
    
    try {
        // Risk Distribution Pie Chart
        const riskCanvas = document.getElementById('riskChart');
        if (riskCanvas) {
            const riskCtx = riskCanvas.getContext('2d');
            const riskCounts = results.predictions.reduce((acc, pred) => {
                acc[pred.riskLevel] = (acc[pred.riskLevel] || 0) + 1;
                return acc;
            }, {});
            
            new Chart(riskCtx, {
                type: 'pie',
                data: {
                    labels: ['Low Risk', 'Medium Risk', 'High Risk'],
                    datasets: [{
                        data: [riskCounts.Low || 0, riskCounts.Medium || 0, riskCounts.High || 0],
                        backgroundColor: [CHART_COLORS[0], CHART_COLORS[1], CHART_COLORS[2]],
                        borderWidth: 2,
                        borderColor: '#1a1a2e'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            labels: {
                                color: '#f5f5f5'
                            }
                        }
                    }
                }
            });
            console.log('Risk chart created');
        }
        
        // Fraud Probability Distribution
        const probCanvas = document.getElementById('probabilityChart');
        if (probCanvas) {
            const probCtx = probCanvas.getContext('2d');
            const bins = Array(10).fill(0);
            results.predictions.forEach(pred => {
                const binIndex = Math.min(Math.floor(pred.riskScore * 10), 9);
                bins[binIndex]++;
            });
            
            new Chart(probCtx, {
                type: 'bar',
                data: {
                    labels: bins.map((_, i) => `${(i/10).toFixed(1)}-${((i+1)/10).toFixed(1)}`),
                    datasets: [{
                        label: 'Number of Transactions',
                        data: bins,
                        backgroundColor: CHART_COLORS[3],
                        borderColor: CHART_COLORS[0],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: {
                            ticks: { color: '#f5f5f5' },
                            grid: { color: 'rgba(255,255,255,0.1)' }
                        },
                        y: {
                            ticks: { color: '#f5f5f5' },
                            grid: { color: 'rgba(255,255,255,0.1)' }
                        }
                    },
                    plugins: {
                        legend: {
                            labels: { color: '#f5f5f5' }
                        }
                    }
                }
            });
            console.log('Probability chart created');
        }
        
        // Detection Overview Bar Chart
        const detectionCanvas = document.getElementById('detectionChart');
        if (detectionCanvas) {
            const detectionCtx = detectionCanvas.getContext('2d');
            new Chart(detectionCtx, {
                type: 'bar',
                data: {
                    labels: ['Fraud Detected', 'Safe Transactions'],
                    datasets: [{
                        label: 'Count',
                        data: [results.fraudCount, results.safeCount],
                        backgroundColor: [CHART_COLORS[2], CHART_COLORS[0]],
                        borderWidth: 1,
                        borderColor: '#1a1a2e'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: {
                            ticks: { color: '#f5f5f5' },
                            grid: { color: 'rgba(255,255,255,0.1)' }
                        },
                        y: {
                            ticks: { color: '#f5f5f5' },
                            grid: { color: 'rgba(255,255,255,0.1)' }
                        }
                    },
                    plugins: {
                        legend: {
                            labels: { color: '#f5f5f5' }
                        }
                    }
                }
            });
            console.log('Detection chart created');
        }
        
        // Fraud Trend Line Chart
        const trendCanvas = document.getElementById('trendChart');
        if (trendCanvas) {
            const trendCtx = trendCanvas.getContext('2d');
            const trendData = generateTrendData();
            
            new Chart(trendCtx, {
                type: 'line',
                data: {
                    labels: trendData.labels,
                    datasets: [{
                        label: 'Fraud Detection Rate',
                        data: trendData.data,
                        borderColor: CHART_COLORS[1],
                        backgroundColor: CHART_COLORS[1] + '20',
                        tension: 0.4,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: {
                            ticks: { color: '#f5f5f5' },
                            grid: { color: 'rgba(255,255,255,0.1)' }
                        },
                        y: {
                            ticks: { 
                                color: '#f5f5f5',
                                callback: function(value) {
                                    return (value * 100).toFixed(0) + '%';
                                }
                            },
                            grid: { color: 'rgba(255,255,255,0.1)' }
                        }
                    },
                    plugins: {
                        legend: {
                            labels: { color: '#f5f5f5' }
                        }
                    }
                }
            });
            console.log('Trend chart created');
        }
        
        console.log('All charts initialized successfully');
    } catch (error) {
        console.error('Error initializing charts:', error);
    }
}

function generateTrendData() {
    const labels = [];
    const data = [];
    const now = new Date();
    
    for (let i = 11; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        labels.push(date.toLocaleDateString('en', { month: 'short', year: '2-digit' }));
        data.push(Math.random() * 0.15 + 0.05); // 5-20% fraud rate
    }
    
    return { labels, data };
}

function updateHighRiskTable(predictions) {
    const highRiskPredictions = predictions.filter(p => p.riskLevel === 'High').slice(0, 10);
    const tbody = document.getElementById('high-risk-tbody');
    
    if (tbody) {
        tbody.innerHTML = '';
        
        highRiskPredictions.forEach(pred => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${pred.id}</td>
                <td>$${pred.amount.toLocaleString()}</td>
                <td>${pred.riskScore}</td>
                <td>${pred.prediction}</td>
                <td class="risk-${pred.riskLevel.toLowerCase()}">${pred.riskLevel}</td>
            `;
            tbody.appendChild(row);
        });
        console.log('High-risk table updated');
    }
}

async function generateAIInsights(results) {
    const insightsContent = document.getElementById('insights-content');
    
    if (!insightsContent) return;
    
    try {
        // Mock AI insights generation (in real app, this would call Gemini API)
        const insights = generateMockInsights(results);
        insightsContent.innerHTML = insights;
        console.log('AI insights generated');
    } catch (error) {
        console.error('Error generating insights:', error);
        insightsContent.innerHTML = `
            <p>Unable to generate AI insights at this time. Please try again later.</p>
            <p><strong>Key Findings:</strong></p>
            <ul>
                <li>Model achieved ${(results.accuracy * 100).toFixed(1)}% accuracy on the dataset</li>
                <li>Detected ${results.fraudCount} fraudulent transactions out of ${results.totalCount} total</li>
                <li>Fraud detection rate: ${((results.fraudCount / results.totalCount) * 100).toFixed(1)}%</li>
            </ul>
        `;
    }
}

function generateMockInsights(results) {
    const fraudRate = ((results.fraudCount / results.totalCount) * 100).toFixed(1);
    const accuracy = (results.accuracy * 100).toFixed(1);
    
    return `
        <p><strong>🎯 Model Performance Analysis:</strong></p>
        <p>Your fraud detection model demonstrates excellent performance with ${accuracy}% accuracy. The model shows balanced precision and recall, indicating reliable fraud identification capabilities.</p>
        
        <p><strong>📊 Dataset Insights:</strong></p>
        <ul>
            <li>Fraud rate: ${fraudRate}% (${results.fraudCount} out of ${results.totalCount} transactions)</li>
            <li>High-risk transactions identified: ${results.predictions.filter(p => p.riskLevel === 'High').length}</li>
            <li>Average risk score for fraud: ${(results.predictions.filter(p => p.prediction === 'Fraud').reduce((sum, p) => sum + p.riskScore, 0) / results.fraudCount).toFixed(3)}</li>
        </ul>
        
        <p><strong>💡 Recommendations:</strong></p>
        <ul>
            <li>Focus monitoring on transactions with risk scores above 0.7</li>
            <li>Implement real-time alerts for high-risk transactions</li>
            <li>Consider additional feature engineering to improve recall for fraud detection</li>
            <li>Regular model retraining recommended to maintain performance</li>
        </ul>
        
        <p><strong>⚠️ Risk Assessment:</strong></p>
        <p>The current fraud detection system shows strong capability in identifying suspicious transactions. Continue monitoring model performance and consider implementing ensemble methods for enhanced accuracy.</p>
    `;
}

// Event Listeners
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    if (elements.loginForm) {
        elements.loginForm.addEventListener('submit', handleLogin);
        console.log('Login form listener added');
    }
    
    if (elements.logout) {
        elements.logout.addEventListener('click', handleLogout);
    }
    
    if (elements.processFiles) {
        elements.processFiles.addEventListener('click', processFiles);
        console.log('Process files listener added');
    }
    
    if (elements.viewAnalytics) {
        elements.viewAnalytics.addEventListener('click', () => {
            console.log('View Analytics clicked');
            showPage('analytics-page');
            setTimeout(() => initializeAnalytics(), 200);
        });
        console.log('View analytics listener added');
    }
    
    if (elements.navUpload) {
        elements.navUpload.addEventListener('click', () => showPage('upload-page'));
    }
    
    if (elements.navAnalytics) {
        elements.navAnalytics.addEventListener('click', () => {
            console.log('Nav analytics clicked');
            showPage('analytics-page');
            setTimeout(() => initializeAnalytics(), 200);
        });
    }
}

// Initialize Application
function initApp() {
    console.log('Initializing FraudGuard application...');
    
    // Get DOM elements after page load
    elements = getElements();
    console.log('DOM elements loaded:', elements);
    
    // Setup event listeners
    setupEventListeners();
    
    // Setup file upload functionality
    setupFileUpload();
    
    // Show initial page
    showPage('login-page');
    
    console.log('Application initialized successfully');
}

// Start the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, starting application...');
    initApp();
});