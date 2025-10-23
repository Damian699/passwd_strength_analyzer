from flask import Flask, render_template, request, jsonify
import re
import hashlib
import requests

app = Flask(__name__)

class PasswordAnalyzer:
    def __init__(self):
        self.common_passwords = self.load_common_passwords()
    
    def load_common_passwords(self):
        """Load a list of common passwords to check against"""
        try:
            # You can replace this with a more comprehensive list
            common = [
                "password", "123456", "12345678", "1234", "qwerty", "12345", 
                "dragon", "baseball", "football", "letmein", "monkey", "abc123",
                "password1", "admin", "welcome", "sunshine", "master", "hello"
            ]
            return set(common)
        except:
            return set()
    
    def check_password_strength(self, password):
        """Analyze password strength and return detailed results"""
        if not password:
            return self.empty_response()
        
        score = 0
        feedback = []
        
        # Length check
        if len(password) >= 12:
            score += 3
        elif len(password) >= 8:
            score += 2
            if len(password) < 12:
                feedback.append("Consider using at least 12 characters for better security")
        else:
            feedback.append("Password is too short (minimum 8 characters recommended)")
        
        # Lowercase check
        if re.search(r'[a-z]', password):
            score += 1
        else:
            feedback.append("Add lowercase letters")
        
        # Uppercase check
        if re.search(r'[A-Z]', password):
            score += 1
        else:
            feedback.append("Add uppercase letters")
        
        # Digit check
        if re.search(r'\d', password):
            score += 1
        else:
            feedback.append("Add numbers")
        
        # Special character check
        if re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
            score += 2
        else:
            feedback.append("Add special characters (!@#$% etc.)")
        
        # Common password check
        if password.lower() in self.common_passwords:
            score = 1
            feedback.append("This is a very common password - choose something more unique")
        
        # Sequential characters check
        if self.has_sequential_chars(password):
            score -= 1
            feedback.append("Avoid sequential characters (e.g., 123, abc)")
        
        # Repeated characters check
        if self.has_repeated_chars(password):
            score -= 1
            feedback.append("Avoid repeated characters (e.g., aaa, 111)")
        
        # Calculate strength level
        strength_level = self.calculate_strength_level(score)
        
        # Generate suggestions
        suggestions = self.generate_suggestions(password, strength_level)
        
        # Estimate crack time
        crack_time = self.estimate_crack_time(password)
        
        return {
            'score': max(0, score),
            'strength_level': strength_level,
            'feedback': feedback,
            'suggestions': suggestions,
            'crack_time': crack_time,
            'length': len(password),
            'has_lowercase': bool(re.search(r'[a-z]', password)),
            'has_uppercase': bool(re.search(r'[A-Z]', password)),
            'has_digits': bool(re.search(r'\d', password)),
            'has_special': bool(re.search(r'[!@#$%^&*(),.?":{}|<>]', password))
        }
    
    def has_sequential_chars(self, password):
        """Check for sequential characters"""
        for i in range(len(password) - 2):
            if (ord(password[i+1]) == ord(password[i]) + 1 and 
                ord(password[i+2]) == ord(password[i]) + 2):
                return True
        return False
    
    def has_repeated_chars(self, password):
        """Check for repeated characters"""
        for i in range(len(password) - 2):
            if password[i] == password[i+1] == password[i+2]:
                return True
        return False
    
    def calculate_strength_level(self, score):
        """Calculate password strength level"""
        if score >= 8:
            return "Very Strong"
        elif score >= 6:
            return "Strong"
        elif score >= 4:
            return "Medium"
        elif score >= 2:
            return "Weak"
        else:
            return "Very Weak"
    
    def generate_suggestions(self, password, strength_level):
        """Generate password improvement suggestions"""
        suggestions = []
        
        if strength_level in ["Very Weak", "Weak"]:
            suggestions.extend([
                "Use a longer password (12+ characters)",
                "Combine uppercase and lowercase letters",
                "Include numbers and special characters",
                "Avoid common words and patterns"
            ])
        elif strength_level == "Medium":
            suggestions.extend([
                "Increase length to 14+ characters",
                "Add more special characters",
                "Avoid personal information",
                "Consider using a passphrase"
            ])
        elif strength_level == "Strong":
            suggestions.extend([
                "Your password is good!",
                "Consider using a password manager",
                "Enable two-factor authentication where available"
            ])
        else:  # Very Strong
            suggestions.extend([
                "Excellent password strength!",
                "Remember to use unique passwords for different accounts",
                "Consider using a password manager for convenience"
            ])
        
        return suggestions
    
    def estimate_crack_time(self, password):
        """Estimate how long it would take to crack the password"""
        # Simple estimation based on character set and length
        char_set_size = 0
        if any(c.islower() for c in password):
            char_set_size += 26
        if any(c.isupper() for c in password):
            char_set_size += 26
        if any(c.isdigit() for c in password):
            char_set_size += 10
        if any(not c.isalnum() for c in password):
            char_set_size += 32  # common special characters
        
        if char_set_size == 0:
            return "Instantly"
        
        # Very rough estimation (guesses per second)
        guesses_per_second = 1e9  # 1 billion guesses per second
        
        possible_combinations = char_set_size ** len(password)
        seconds = possible_combinations / guesses_per_second
        
        if seconds < 1:
            return "Instantly"
        elif seconds < 60:
            return "Seconds"
        elif seconds < 3600:
            return "Minutes"
        elif seconds < 86400:
            return "Hours"
        elif seconds < 2592000:
            return "Days"
        elif seconds < 31536000:
            return "Months"
        else:
            return "Years"
    
    def empty_response(self):
        """Return empty response structure"""
        return {
            'score': 0,
            'strength_level': "Very Weak",
            'feedback': ["Enter a password to analyze"],
            'suggestions': [],
            'crack_time': "Instantly",
            'length': 0,
            'has_lowercase': False,
            'has_uppercase': False,
            'has_digits': False,
            'has_special': False
        }

# Initialize analyzer
analyzer = PasswordAnalyzer()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/analyze', methods=['POST'])
def analyze_password():
    data = request.get_json()
    password = data.get('password', '')
    
    # Don't process extremely long passwords
    if len(password) > 100:
        return jsonify({
            'error': 'Password too long for analysis'
        })
    
    result = analyzer.check_password_strength(password)
    return jsonify(result)

if __name__ == '__main__':
    app.run(debug=True)