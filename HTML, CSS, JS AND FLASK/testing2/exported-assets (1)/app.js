// Application State
const AppState = {
    currentUser: null,
    currentPage: 'login',
    uploadedFiles: [],
    analysisResults: null,
    isLoggedIn: false,
    isDarkMode: true,
    soundEnabled: true,
    hapticEnabled: true,
    realTimeMonitoring: {
        isActive: false,
        transactionsPerSecond: 0,
        fraudDetected: 0,
        accuracyRate: 99.8,
        approvedCount: 0,
        rejectedCount: 0,
        flaggedCount: 0,
        streamPaused: false,
        transactionStream: [],
        alerts: []
    }
};

// Premium Sound Effects
const SoundEffects = {
    click: () => {
        if (AppState.soundEnabled) {
            // Create a subtle click sound using Web Audio API
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1);
            
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.1);
        }
    },
    
    success: () => {
        if (AppState.soundEnabled) {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(523, audioContext.currentTime); // C5
            oscillator.frequency.setValueAtTime(659, audioContext.currentTime + 0.1); // E5
            oscillator.frequency.setValueAtTime(784, audioContext.currentTime + 0.2); // G5
            
            gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.3);
        }
    },
    
    error: () => {
        if (AppState.soundEnabled) {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(100, audioContext.currentTime + 0.2);
            
            gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        }
    }
};

// Premium Haptic Feedback
const HapticFeedback = {
    light: () => {
        if (AppState.hapticEnabled && navigator.vibrate) {
            navigator.vibrate(10);
        }
    },
    
    medium: () => {
        if (AppState.hapticEnabled && navigator.vibrate) {
            navigator.vibrate(20);
        }
    },
    
    heavy: () => {
        if (AppState.hapticEnabled && navigator.vibrate) {
            navigator.vibrate([50, 30, 50]);
        }
    }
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

// Modern Chart colors for Chart.js
const CHART_COLORS = [
    '#6366f1', // Indigo
    '#06b6d4', // Cyan
    '#10b981', // Emerald
    '#f59e0b', // Amber
    '#ef4444', // Rose
    '#8b5cf6', // Violet
    '#06d6a0', // Mint
    '#f97316', // Orange
    '#ec4899', // Pink
    '#84cc16'  // Lime
];

// Risk Level Colors
const RISK_LEVEL_COLORS = {
    'LOW': '#10b981',      // Green
    'MEDIUM': '#f59e0b',   // Amber
    'HIGH': '#f97316',     // Orange
    'CRITICAL': '#ef4444'  // Red
};

// DOM Elements
function getElements() {
    return {
        loginPage: document.getElementById('login-page'),
        uploadPage: document.getElementById('upload-page'),
        analyticsPage: document.getElementById('analytics-page'),
        realtimePage: document.getElementById('realtime-page'),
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
        navRealtime: document.getElementById('nav-realtime'),
        navAnalytics: document.getElementById('nav-analytics'),
        logout: document.getElementById('logout'),
        usernameInput: document.getElementById('username'),
        passwordInput: document.getElementById('password'),
        themeToggle: document.getElementById('theme-toggle'),
        // Real-time monitoring elements
        transactionsPerSecond: document.getElementById('transactions-per-second'),
        fraudDetected: document.getElementById('fraud-detected'),
        accuracyRate: document.getElementById('accuracy-rate'),
        transactionStream: document.getElementById('transaction-stream'),
        alertsList: document.getElementById('alerts-list'),
        approvedCount: document.getElementById('approved-count'),
        rejectedCount: document.getElementById('rejected-count'),
        flaggedCount: document.getElementById('flagged-count'),
        pauseStream: document.getElementById('pause-stream'),
        clearStream: document.getElementById('clear-stream'),
        alertSeverityFilter: document.getElementById('alert-severity-filter')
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
    
    // Initialize real-time monitoring if needed
    if (pageId === 'realtime-page') {
        initializeRealTimeMonitoring();
    }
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

// Theme Management
function toggleTheme() {
    AppState.isDarkMode = !AppState.isDarkMode;
    const body = document.body;
    
    if (AppState.isDarkMode) {
        body.setAttribute('data-color-scheme', 'dark');
        body.classList.remove('light-theme');
        body.classList.add('dark-theme');
    } else {
        body.setAttribute('data-color-scheme', 'light');
        body.classList.remove('dark-theme');
        body.classList.add('light-theme');
    }
    
    // Save theme preference
    localStorage.setItem('fraudguard-theme', AppState.isDarkMode ? 'dark' : 'light');
    
    // Update theme toggle icon
    updateThemeToggleIcon();
}

function updateThemeToggleIcon() {
    if (!elements.themeToggle) return;
    
    const icon = elements.themeToggle.querySelector('svg');
    if (icon) {
        if (AppState.isDarkMode) {
            // Sun icon for light mode
            icon.innerHTML = `
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1" x2="12" y2="3"/>
                <line x1="12" y1="21" x2="12" y2="23"/>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1" y1="12" x2="3" y2="12"/>
                <line x1="21" y1="12" x2="23" y2="12"/>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            `;
        } else {
            // Moon icon for dark mode
            icon.innerHTML = `
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            `;
        }
    }
}

function initializeTheme() {
    const savedTheme = localStorage.getItem('fraudguard-theme');
    if (savedTheme) {
        AppState.isDarkMode = savedTheme === 'dark';
    } else {
        // Default to dark mode
        AppState.isDarkMode = true;
    }
    
    const body = document.body;
    if (AppState.isDarkMode) {
        body.setAttribute('data-color-scheme', 'dark');
        body.classList.add('dark-theme');
    } else {
        body.setAttribute('data-color-scheme', 'light');
        body.classList.add('light-theme');
    }
    
    updateThemeToggleIcon();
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
    
    // Add premium feedback
    SoundEffects.click();
    HapticFeedback.light();
    
    const usernameValue = elements.usernameInput ? elements.usernameInput.value.trim() : '';
    const passwordValue = elements.passwordInput ? elements.passwordInput.value.trim() : '';
    
    console.log('Login attempt:', { username: usernameValue, password: passwordValue });
    
    // Validate inputs
    if (!usernameValue || !passwordValue) {
        if (elements.loginError) {
            elements.loginError.textContent = 'Please enter both username and password.';
            elements.loginError.classList.remove('hidden');
        }
        SoundEffects.error();
        HapticFeedback.medium();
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
            SoundEffects.success();
            HapticFeedback.heavy();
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
            SoundEffects.error();
            HapticFeedback.medium();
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
                type: 'doughnut',
                data: {
                    labels: ['Low Risk', 'Medium Risk', 'High Risk', 'Critical Risk'],
                    datasets: [{
                        data: [
                            riskCounts.Low || 0, 
                            riskCounts.Medium || 0, 
                            riskCounts.High || 0,
                            riskCounts.Critical || 0
                        ],
                        backgroundColor: [
                            RISK_LEVEL_COLORS.LOW,
                            RISK_LEVEL_COLORS.MEDIUM,
                            RISK_LEVEL_COLORS.HIGH,
                            RISK_LEVEL_COLORS.CRITICAL
                        ],
                        borderColor: [
                            '#ffffff',
                            '#ffffff',
                            '#ffffff',
                            '#ffffff'
                        ],
                        borderWidth: 3,
                        hoverOffset: 10
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '60%',
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                color: '#e2e8f0',
                                padding: 20,
                                font: {
                                    family: 'Space Grotesk, sans-serif',
                                    size: 13,
                                    weight: '500'
                                },
                                usePointStyle: true,
                                pointStyle: 'circle'
                            }
                        },
                        tooltip: {
                            backgroundColor: 'rgba(15, 23, 42, 0.95)',
                            titleColor: '#f1f5f9',
                            bodyColor: '#e2e8f0',
                            borderColor: 'rgba(99, 102, 241, 0.3)',
                            borderWidth: 1,
                            cornerRadius: 12,
                            displayColors: true,
                            callbacks: {
                                label: function(context) {
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((context.parsed / total) * 100).toFixed(1);
                                    return `${context.label}: ${context.parsed} (${percentage}%)`;
                                }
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
                        label: 'Risk Score Distribution',
                        data: bins,
                        backgroundColor: bins.map((_, i) => {
                            const ratio = i / 9;
                            if (ratio < 0.3) return RISK_LEVEL_COLORS.LOW;
                            if (ratio < 0.6) return RISK_LEVEL_COLORS.MEDIUM;
                            if (ratio < 0.8) return RISK_LEVEL_COLORS.HIGH;
                            return RISK_LEVEL_COLORS.CRITICAL;
                        }),
                        borderColor: bins.map((_, i) => {
                            const ratio = i / 9;
                            if (ratio < 0.3) return RISK_LEVEL_COLORS.LOW;
                            if (ratio < 0.6) return RISK_LEVEL_COLORS.MEDIUM;
                            if (ratio < 0.8) return RISK_LEVEL_COLORS.HIGH;
                            return RISK_LEVEL_COLORS.CRITICAL;
                        }),
                        borderWidth: 2,
                        borderRadius: 8,
                        borderSkipped: false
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
    
    if (elements.navRealtime) {
        elements.navRealtime.addEventListener('click', () => {
            console.log('Nav realtime clicked');
            showPage('realtime-page');
        });
    }
    
    if (elements.navAnalytics) {
        elements.navAnalytics.addEventListener('click', () => {
            console.log('Nav analytics clicked');
            showPage('analytics-page');
            setTimeout(() => initializeAnalytics(), 200);
        });
    }
    
    if (elements.themeToggle) {
        elements.themeToggle.addEventListener('click', () => {
            SoundEffects.click();
            HapticFeedback.light();
            toggleTheme();
        });
        console.log('Theme toggle listener added');
    }
    
    // Add sound effects to all buttons
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn') || e.target.classList.contains('nav-link')) {
            SoundEffects.click();
            HapticFeedback.light();
        }
    });
}

// Real-Time Monitoring Functions
function initializeRealTimeMonitoring() {
    console.log('Initializing real-time monitoring...');
    
    // Start real-time monitoring
    AppState.realTimeMonitoring.isActive = true;
    
    // Start transaction simulation
    startTransactionSimulation();
    
    // Update metrics display
    updateRealTimeMetrics();
    
    // Setup real-time event listeners
    setupRealTimeEventListeners();
    
    console.log('Real-time monitoring initialized');
}

function startTransactionSimulation() {
    if (!AppState.realTimeMonitoring.isActive) return;
    
    // Simulate transactions every 1-3 seconds
    const interval = Math.random() * 2000 + 1000;
    
    setTimeout(() => {
        if (AppState.realTimeMonitoring.isActive && !AppState.realTimeMonitoring.streamPaused) {
            generateRandomTransaction();
            startTransactionSimulation();
        }
    }, interval);
}

function generateRandomTransaction() {
    const transactionTypes = ['credit_card', 'bank_transfer', 'crypto', 'mobile_payment', 'online_purchase'];
    const statuses = ['legitimate', 'suspicious', 'fraud'];
    const amounts = [50, 100, 250, 500, 1000, 2500, 5000, 10000];
    
    const transaction = {
        id: 'TXN-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase(),
        type: transactionTypes[Math.floor(Math.random() * transactionTypes.length)],
        amount: amounts[Math.floor(Math.random() * amounts.length)],
        status: statuses[Math.floor(Math.random() * statuses.length)],
        timestamp: new Date().toLocaleTimeString(),
        merchant: 'Merchant ' + Math.floor(Math.random() * 1000),
        location: 'Location ' + Math.floor(Math.random() * 100)
    };
    
    // Add to stream
    AppState.realTimeMonitoring.transactionStream.unshift(transaction);
    
    // Keep only last 50 transactions
    if (AppState.realTimeMonitoring.transactionStream.length > 50) {
        AppState.realTimeMonitoring.transactionStream = AppState.realTimeMonitoring.transactionStream.slice(0, 50);
    }
    
    // Update metrics
    updateTransactionMetrics(transaction);
    
    // Add to UI
    addTransactionToStream(transaction);
    
    // Generate alert if suspicious or fraud
    if (transaction.status === 'suspicious' || transaction.status === 'fraud') {
        generateAlert(transaction);
    }
}

function updateTransactionMetrics(transaction) {
    AppState.realTimeMonitoring.transactionsPerSecond = Math.floor(Math.random() * 10) + 1;
    
    if (transaction.status === 'fraud') {
        AppState.realTimeMonitoring.fraudDetected++;
        AppState.realTimeMonitoring.rejectedCount++;
    } else if (transaction.status === 'suspicious') {
        AppState.realTimeMonitoring.flaggedCount++;
    } else {
        AppState.realTimeMonitoring.approvedCount++;
    }
    
    // Update accuracy rate
    const total = AppState.realTimeMonitoring.approvedCount + AppState.realTimeMonitoring.rejectedCount + AppState.realTimeMonitoring.flaggedCount;
    if (total > 0) {
        AppState.realTimeMonitoring.accuracyRate = ((AppState.realTimeMonitoring.approvedCount / total) * 100).toFixed(1);
    }
}

function addTransactionToStream(transaction) {
    if (!elements.transactionStream) return;
    
    const transactionElement = document.createElement('div');
    transactionElement.className = `transaction-item ${transaction.status}`;
    
    const statusIcon = transaction.status === 'fraud' ? '🚨' : 
                      transaction.status === 'suspicious' ? '⚠️' : '✅';
    
    transactionElement.innerHTML = `
        <div class="transaction-info">
            <div class="transaction-id">${transaction.id}</div>
            <div class="transaction-details">
                ${transaction.type.toUpperCase()} • $${transaction.amount} • ${transaction.merchant} • ${transaction.timestamp}
            </div>
        </div>
        <div class="transaction-status ${transaction.status}">
            ${statusIcon} ${transaction.status.toUpperCase()}
        </div>
    `;
    
    // Add to top of stream
    elements.transactionStream.insertBefore(transactionElement, elements.transactionStream.firstChild);
    
    // Remove old transactions if too many
    const transactions = elements.transactionStream.querySelectorAll('.transaction-item');
    if (transactions.length > 20) {
        transactions[transactions.length - 1].remove();
    }
}

function generateAlert(transaction) {
    const alert = {
        id: 'ALERT-' + Date.now(),
        title: `Suspicious Transaction Detected`,
        description: `Transaction ${transaction.id} flagged as ${transaction.status}`,
        severity: transaction.status === 'fraud' ? 'critical' : 'high',
        timestamp: new Date().toLocaleTimeString(),
        transactionId: transaction.id
    };
    
    AppState.realTimeMonitoring.alerts.unshift(alert);
    
    // Keep only last 20 alerts
    if (AppState.realTimeMonitoring.alerts.length > 20) {
        AppState.realTimeMonitoring.alerts = AppState.realTimeMonitoring.alerts.slice(0, 20);
    }
    
    // Add to UI
    addAlertToUI(alert);
    
    // Play alert sound
    if (alert.severity === 'critical') {
        SoundEffects.error();
        HapticFeedback.heavy();
    } else {
        SoundEffects.click();
        HapticFeedback.medium();
    }
}

function addAlertToUI(alert) {
    if (!elements.alertsList) return;
    
    const alertElement = document.createElement('div');
    alertElement.className = `alert-item ${alert.severity}`;
    
    const severityIcon = alert.severity === 'critical' ? '🚨' : 
                        alert.severity === 'high' ? '⚠️' : 
                        alert.severity === 'medium' ? '⚡' : 'ℹ️';
    
    alertElement.innerHTML = `
        <div class="alert-info">
            <div class="alert-title">${alert.title}</div>
            <div class="alert-description">${alert.description} • ${alert.timestamp}</div>
        </div>
        <div class="alert-severity ${alert.severity}">
            ${severityIcon} ${alert.severity.toUpperCase()}
        </div>
    `;
    
    // Add to top of alerts
    elements.alertsList.insertBefore(alertElement, elements.alertsList.firstChild);
    
    // Remove old alerts if too many
    const alerts = elements.alertsList.querySelectorAll('.alert-item');
    if (alerts.length > 15) {
        alerts[alerts.length - 1].remove();
    }
}

function updateRealTimeMetrics() {
    if (!AppState.realTimeMonitoring.isActive) return;
    
    // Update metric displays
    if (elements.transactionsPerSecond) {
        elements.transactionsPerSecond.textContent = AppState.realTimeMonitoring.transactionsPerSecond;
    }
    
    if (elements.fraudDetected) {
        elements.fraudDetected.textContent = AppState.realTimeMonitoring.fraudDetected;
    }
    
    if (elements.accuracyRate) {
        elements.accuracyRate.textContent = AppState.realTimeMonitoring.accuracyRate + '%';
    }
    
    if (elements.approvedCount) {
        elements.approvedCount.textContent = AppState.realTimeMonitoring.approvedCount;
    }
    
    if (elements.rejectedCount) {
        elements.rejectedCount.textContent = AppState.realTimeMonitoring.rejectedCount;
    }
    
    if (elements.flaggedCount) {
        elements.flaggedCount.textContent = AppState.realTimeMonitoring.flaggedCount;
    }
    
    // Update every second
    setTimeout(updateRealTimeMetrics, 1000);
}

function setupRealTimeEventListeners() {
    // Pause/Resume stream
    if (elements.pauseStream) {
        elements.pauseStream.addEventListener('click', () => {
            AppState.realTimeMonitoring.streamPaused = !AppState.realTimeMonitoring.streamPaused;
            elements.pauseStream.innerHTML = AppState.realTimeMonitoring.streamPaused ? 
                '<i class="fas fa-play"></i> Resume' : 
                '<i class="fas fa-pause"></i> Pause';
            SoundEffects.click();
            HapticFeedback.light();
        });
    }
    
    // Clear stream
    if (elements.clearStream) {
        elements.clearStream.addEventListener('click', () => {
            AppState.realTimeMonitoring.transactionStream = [];
            AppState.realTimeMonitoring.alerts = [];
            if (elements.transactionStream) {
                elements.transactionStream.innerHTML = '';
            }
            if (elements.alertsList) {
                elements.alertsList.innerHTML = '';
            }
            SoundEffects.click();
            HapticFeedback.light();
        });
    }
    
    // Alert severity filter
    if (elements.alertSeverityFilter) {
        elements.alertSeverityFilter.addEventListener('change', (e) => {
            const severity = e.target.value;
            const alerts = elements.alertsList.querySelectorAll('.alert-item');
            
            alerts.forEach(alert => {
                if (severity === 'all' || alert.classList.contains(severity)) {
                    alert.style.display = 'flex';
                } else {
                    alert.style.display = 'none';
                }
            });
            
            SoundEffects.click();
            HapticFeedback.light();
        });
    }
}

// Initialize Application
function initApp() {
    console.log('Initializing Fraud Detection application...');
    
    // Initialize theme first
    initializeTheme();
    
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