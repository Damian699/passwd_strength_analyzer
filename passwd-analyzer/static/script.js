class PasswordAnalyzerApp {
    constructor() {
        this.initializeElements();
        this.attachEventListeners();
        this.isVisible = false;
    }

    initializeElements() {
        this.passwordInput = document.getElementById('passwordInput');
        this.toggleBtn = document.getElementById('toggleVisibility');
        this.analyzeBtn = document.getElementById('analyzeBtn');
        this.strengthFill = document.getElementById('strengthFill');
        this.strengthLabel = document.getElementById('strengthLabel');
        this.feedbackList = document.getElementById('feedbackList');
        this.suggestionsList = document.getElementById('suggestionsList');
        this.crackTime = document.getElementById('crackTime');
        this.passwordLength = document.getElementById('passwordLength');
        
        // Criteria elements
        this.criteria = {
            length: document.getElementById('lengthCriterion'),
            lowercase: document.getElementById('lowercaseCriterion'),
            uppercase: document.getElementById('uppercaseCriterion'),
            digits: document.getElementById('digitsCriterion'),
            special: document.getElementById('specialCriterion')
        };
    }

    attachEventListeners() {
        this.analyzeBtn.addEventListener('click', () => this.analyzePassword());
        this.toggleBtn.addEventListener('click', () => this.togglePasswordVisibility());
        
        // Real-time analysis on input
        this.passwordInput.addEventListener('input', () => {
            clearTimeout(this.debounceTimer);
            this.debounceTimer = setTimeout(() => {
                if (this.passwordInput.value.length > 0) {
                    this.analyzePassword();
                } else {
                    this.resetDisplay();
                }
            }, 500);
        });

        // Enter key support
        this.passwordInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.analyzePassword();
            }
        });
    }

    togglePasswordVisibility() {
        this.isVisible = !this.isVisible;
        this.passwordInput.type = this.isVisible ? 'text' : 'password';
        this.toggleBtn.textContent = this.isVisible ? '🙈' : '👁️';
    }

    async analyzePassword() {
        const password = this.passwordInput.value.trim();
        
        if (!password) {
            this.resetDisplay();
            return;
        }

        try {
            this.showLoadingState();
            
            const response = await fetch('/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ password: password })
            });

            if (!response.ok) {
                throw new Error('Analysis failed');
            }

            const result = await response.json();
            this.displayResults(result);
            
        } catch (error) {
            this.displayError('Failed to analyze password. Please try again.');
            console.error('Analysis error:', error);
        }
    }

    displayResults(result) {
        // Update strength meter
        this.updateStrengthMeter(result);
        
        // Update criteria indicators
        this.updateCriteriaIndicators(result);
        
        // Update feedback
        this.updateFeedback(result.feedback);
        
        // Update suggestions
        this.updateSuggestions(result.suggestions);
        
        // Update security info
        this.updateSecurityInfo(result);
    }

    updateStrengthMeter(result) {
        const strengthLevel = result.strength_level.toLowerCase().replace(' ', '-');
        const scorePercentage = (result.score / 8) * 100;
        
        this.strengthFill.style.width = `${scorePercentage}%`;
        this.strengthFill.className = `strength-fill strength-${strengthLevel}`;
        this.strengthLabel.textContent = result.strength_level;
        this.strengthLabel.className = `strength-label strength-${strengthLevel}`;
    }

    updateCriteriaIndicators(result) {
        // Length criterion (8+ characters)
        this.updateCriterion(this.criteria.length, result.length >= 8);
        
        // Character type criteria
        this.updateCriterion(this.criteria.lowercase, result.has_lowercase);
        this.updateCriterion(this.criteria.uppercase, result.has_uppercase);
        this.updateCriterion(this.criteria.digits, result.has_digits);
        this.updateCriterion(this.criteria.special, result.has_special);
    }

    updateCriterion(element, isMet) {
        element.classList.remove('met', 'unmet');
        element.classList.add(isMet ? 'met' : 'unmet');
    }

    updateFeedback(feedbackItems) {
        this.feedbackList.innerHTML = '';
        
        if (feedbackItems.length === 0) {
            this.feedbackList.innerHTML = '<div class="feedback-item">No specific feedback</div>';
            return;
        }
        
        feedbackItems.forEach(feedback => {
            const item = document.createElement('div');
            item.className = 'feedback-item';
            item.textContent = feedback;
            this.feedbackList.appendChild(item);
        });
    }

    updateSuggestions(suggestions) {
        this.suggestionsList.innerHTML = '';
        
        if (suggestions.length === 0) {
            this.suggestionsList.innerHTML = '<div class="suggestion-item">No suggestions available</div>';
            return;
        }
        
        suggestions.forEach(suggestion => {
            const item = document.createElement('div');
            item.className = 'suggestion-item';
            item.textContent = suggestion;
            this.suggestionsList.appendChild(item);
        });
    }

    updateSecurityInfo(result) {
        this.crackTime.textContent = result.crack_time;
        this.passwordLength.textContent = result.length;
    }

    showLoadingState() {
        this.strengthLabel.textContent = 'Analyzing...';
        this.strengthFill.style.width = '50%';
        this.strengthFill.style.background = 'linear-gradient(90deg, #3498db, #2980b9)';
        this.strengthFill.style.animation = 'pulse 1.5s infinite';
    }

    resetDisplay() {
        this.strengthFill.style.width = '0%';
        this.strengthLabel.textContent = 'Enter a password';
        this.strengthLabel.style.color = '#2c3e50';
        
        // Reset criteria
        Object.values(this.criteria).forEach(criterion => {
            criterion.classList.remove('met', 'unmet');
        });
        
        // Reset feedback and suggestions
        this.feedbackList.innerHTML = '<div class="feedback-item">Enter a password to see analysis</div>';
        this.suggestionsList.innerHTML = '<div class="suggestion-item">Password analysis will appear here</div>';
        
        // Reset security info
        this.crackTime.textContent = '-';
        this.passwordLength.textContent = '0';
    }

    displayError(message) {
        this.feedbackList.innerHTML = `<div class="feedback-item" style="color: #e74c3c;">${message}</div>`;
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new PasswordAnalyzerApp();
});

// Add CSS animation for loading state
const style = document.createElement('style');
style.textContent = `
    @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: 0.7; }
        100% { opacity: 1; }
    }
`;
document.head.appendChild(style);