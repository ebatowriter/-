// LoveCare JavaScript Functionality

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

// Initialize App
function initializeApp() {
    setupMobileMenu();
    setupSmoothScrolling();
    setupFormHandlers();
    setupAnimations();
    setupModalHandlers();
    console.log('LoveCare app initialized successfully');
}

// Mobile Menu Setup
function setupMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', function() {
            mobileMenu.classList.toggle('hidden');
        });
        
        // Close mobile menu when clicking on links
        const mobileLinks = mobileMenu.querySelectorAll('a');
        mobileLinks.forEach(link => {
            link.addEventListener('click', () => {
                mobileMenu.classList.add('hidden');
            });
        });
    }
}

// Smooth Scrolling Setup
function setupSmoothScrolling() {
    // Smooth scrolling for navigation links
    const navLinks = document.querySelectorAll('a[href^="#"]');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            const targetElement = document.getElementById(targetId);
            
            if (targetElement) {
                const headerHeight = document.querySelector('header').offsetHeight;
                const targetPosition = targetElement.offsetTop - headerHeight - 20;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// Scroll to specific sections
function scrollToSignup() {
    openSignupModal();
}

function scrollToFeatures() {
    const featuresSection = document.getElementById('features');
    if (featuresSection) {
        const headerHeight = document.querySelector('header').offsetHeight;
        const targetPosition = featuresSection.offsetTop - headerHeight - 20;
        
        window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
        });
    }
}

// Form Handlers
function setupFormHandlers() {
    // Contact form handler
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', handleContactFormSubmit);
    }
    
    // Signup form handler
    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        signupForm.addEventListener('submit', handleSignupFormSubmit);
    }
}

// Contact Form Submit Handler
async function handleContactFormSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const formObject = {};
    
    formData.forEach((value, key) => {
        formObject[key] = value;
    });
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<div class="loading-spinner inline-block mr-2"></div>送信中...';
    submitBtn.disabled = true;
    
    try {
        // Simulate API call
        await simulateApiCall(2000);
        
        // Show success message
        showNotification('お問い合わせを受け付けました。24時間以内にご返信いたします。', 'success');
        e.target.reset();
        
    } catch (error) {
        console.error('Contact form submission error:', error);
        showNotification('送信に失敗しました。もう一度お試しください。', 'error');
    } finally {
        // Restore button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Signup Form Submit Handler (Firebase + Stripe統合)
async function handleSignupFormSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const formObject = {};
    
    formData.forEach((value, key) => {
        formObject[key] = value;
    });
    
    // Validate form
    if (!formObject.name || !formObject.email) {
        showNotification('必須項目を入力してください。', 'error');
        return;
    }
    
    if (!isValidEmail(formObject.email)) {
        showNotification('有効なメールアドレスを入力してください。', 'error');
        return;
    }
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<div class="loading-spinner inline-block mr-2"></div>処理中...';
    submitBtn.disabled = true;
    
    try {
        // Firebase認証でアカウント作成
        const signupResult = await window.authService.signUp(
            formObject.email, 
            'temporary-password-' + Math.random().toString(36), // 仮パスワード
            {
                displayName: formObject.name,
                phone: formObject.phone || '',
                concerns: ['general'] // デフォルトの悩み
            }
        );
        
        if (signupResult.success) {
            // Close signup modal
            closeSignupModal();
            
            // Stripe決済システムへ進む
            if (window.paymentService) {
                const paymentResult = await window.paymentService.createSubscription();
                
                if (paymentResult.success) {
                    showWelcomeModal();
                } else {
                    showNotification('決済設定をスキップして、ダッシュボードにアクセスできます。', 'info');
                    setTimeout(() => {
                        window.location.href = 'dashboard.html';
                    }, 2000);
                }
            } else {
                // Payment service not available - show welcome
                showWelcomeModal();
            }
            
        } else {
            throw new Error(signupResult.error);
        }
        
    } catch (error) {
        console.error('Signup form submission error:', error);
        showNotification('申し込みに失敗しました: ' + error.message, 'error');
    } finally {
        // Restore button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// Email validation
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Simulate API call
function simulateApiCall(delay = 1000) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            // 90% success rate for demo
            if (Math.random() > 0.1) {
                resolve('Success');
            } else {
                reject(new Error('API Error'));
            }
        }, delay);
    });
}

// Modal Handlers
function setupModalHandlers() {
    // Close modal when clicking outside
    const modal = document.getElementById('signup-modal');
    if (modal) {
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                closeSignupModal();
            }
        });
    }
    
    // Close modal with Escape key
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            closeSignupModal();
        }
    });
}

// Open Signup Modal
function openSignupModal() {
    const modal = document.getElementById('signup-modal');
    if (modal) {
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        
        // Focus on first input
        const firstInput = modal.querySelector('input');
        if (firstInput) {
            setTimeout(() => firstInput.focus(), 100);
        }
    }
}

// Close Signup Modal
function closeSignupModal() {
    const modal = document.getElementById('signup-modal');
    if (modal) {
        modal.classList.add('hidden');
        document.body.style.overflow = 'auto';
        
        // Reset form
        const form = document.getElementById('signup-form');
        if (form) {
            form.reset();
        }
    }
}

// Welcome Modal (after successful signup)
function showWelcomeModal() {
    const welcomeHtml = `
        <div id="welcome-modal" class="fixed inset-0 bg-black bg-opacity-50 z-50">
            <div class="flex items-center justify-center min-h-screen px-4">
                <div class="bg-white rounded-2xl max-w-lg w-full p-8 text-center">
                    <div class="mb-6">
                        <i class="fas fa-check-circle text-green-500 text-6xl mb-4"></i>
                        <h3 class="text-3xl font-bold text-gray-800 mb-2">ようこそLoveCareへ！</h3>
                        <p class="text-gray-600">7日間の無料体験が開始されました</p>
                    </div>
                    
                    <div class="bg-pink-50 p-6 rounded-lg mb-6">
                        <h4 class="font-bold text-pink-800 mb-3">次のステップ</h4>
                        <ul class="text-left space-y-2 text-pink-700">
                            <li class="flex items-center">
                                <i class="fas fa-envelope mr-2"></i>
                                メールでアカウント情報をお送りしました
                            </li>
                            <li class="flex items-center">
                                <i class="fas fa-calendar mr-2"></i>
                                初回カウンセリングの予約を承ります
                            </li>
                            <li class="flex items-center">
                                <i class="fas fa-mobile-alt mr-2"></i>
                                チャットサポートがすぐに利用可能です
                            </li>
                        </ul>
                    </div>
                    
                    <button onclick="closeWelcomeModal()" 
                            class="w-full bg-pink-500 text-white py-3 rounded-lg font-semibold hover:bg-pink-600 transition duration-300">
                        今すぐ始める
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', welcomeHtml);
}

// Close Welcome Modal
function closeWelcomeModal() {
    const modal = document.getElementById('welcome-modal');
    if (modal) {
        modal.remove();
    }
}

// Notification System
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());
    
    const notificationClass = type === 'success' ? 'bg-green-500' : 
                             type === 'error' ? 'bg-red-500' : 
                             'bg-blue-500';
    
    const notification = document.createElement('div');
    notification.className = `notification fixed top-4 right-4 ${notificationClass} text-white px-6 py-4 rounded-lg shadow-lg z-50 transform translate-x-full transition-transform duration-300`;
    notification.innerHTML = `
        <div class="flex items-center">
            <span class="mr-3">
                ${type === 'success' ? '<i class="fas fa-check"></i>' : 
                  type === 'error' ? '<i class="fas fa-times"></i>' : 
                  '<i class="fas fa-info"></i>'}
            </span>
            <span>${message}</span>
            <button onclick="this.parentElement.parentElement.remove()" class="ml-4 text-white hover:text-gray-200">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Slide in animation
    setTimeout(() => {
        notification.classList.remove('translate-x-full');
    }, 100);
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.classList.add('translate-x-full');
            setTimeout(() => {
                if (notification.parentElement) {
                    notification.remove();
                }
            }, 300);
        }
    }, 5000);
}

// Animations Setup
function setupAnimations() {
    // Intersection Observer for scroll animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const element = entry.target;
                
                // Add animation classes based on element type
                if (element.classList.contains('animate-on-scroll')) {
                    element.classList.add('fade-in-up');
                }
                
                // Animate stats numbers
                if (element.classList.contains('stat-number')) {
                    animateNumber(element);
                }
                
                // Stop observing once animated
                observer.unobserve(element);
            }
        });
    }, observerOptions);
    
    // Observe elements for animation
    const elementsToAnimate = document.querySelectorAll('.animate-on-scroll, .stat-number');
    elementsToAnimate.forEach(element => {
        observer.observe(element);
    });
}

// Animate numbers (for stats)
function animateNumber(element) {
    const finalNumber = parseInt(element.textContent.replace(/[^0-9]/g, ''));
    const duration = 2000; // 2 seconds
    const stepTime = Math.abs(Math.floor(duration / finalNumber));
    let currentNumber = 0;
    
    const timer = setInterval(() => {
        currentNumber += Math.ceil(finalNumber / 50);
        if (currentNumber >= finalNumber) {
            currentNumber = finalNumber;
            clearInterval(timer);
        }
        
        // Format number with original prefix/suffix
        const originalText = element.textContent;
        const prefix = originalText.split(/[0-9]/)[0];
        const suffix = originalText.split(/[0-9]/).pop();
        
        element.textContent = prefix + currentNumber.toLocaleString() + suffix;
    }, stepTime);
}

// Scroll-based header background
window.addEventListener('scroll', function() {
    const header = document.querySelector('header');
    if (header) {
        if (window.scrollY > 100) {
            header.classList.add('backdrop-blur-md', 'bg-white/90');
        } else {
            header.classList.remove('backdrop-blur-md', 'bg-white/90');
        }
    }
});

// Lazy loading for images (if any are added later)
function setupLazyLoading() {
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.classList.remove('lazy');
                    imageObserver.unobserve(img);
                }
            });
        });
        
        const lazyImages = document.querySelectorAll('img[data-src]');
        lazyImages.forEach(img => imageObserver.observe(img));
    }
}

// Price calculator (if needed for different plans)
function calculatePrice(months = 1) {
    const basePrice = 4800;
    let discount = 0;
    
    if (months >= 12) discount = 0.2; // 20% annual discount
    else if (months >= 6) discount = 0.1; // 10% semi-annual discount
    
    const totalPrice = basePrice * months * (1 - discount);
    const monthlyPrice = totalPrice / months;
    
    return {
        monthlyPrice: Math.round(monthlyPrice),
        totalPrice: Math.round(totalPrice),
        savings: Math.round(basePrice * months - totalPrice)
    };
}

// Error handling
window.addEventListener('error', function(e) {
    console.error('Global error:', e.error);
    // Don't show error notifications to users in production
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        showNotification('アプリケーションエラーが発生しました。', 'error');
    }
});

// Performance monitoring
if (window.performance && window.performance.getEntriesByType) {
    window.addEventListener('load', function() {
        setTimeout(() => {
            const perfData = window.performance.getEntriesByType('navigation')[0];
            console.log('Page load time:', Math.round(perfData.loadEventEnd - perfData.fetchStart), 'ms');
        }, 1000);
    });
}

// Accessibility improvements
document.addEventListener('keydown', function(e) {
    // Tab navigation improvements
    if (e.key === 'Tab') {
        document.body.classList.add('keyboard-navigation');
    }
});

document.addEventListener('mousedown', function() {
    document.body.classList.remove('keyboard-navigation');
});

// Export functions for global access
window.LoveCare = {
    openSignupModal,
    closeSignupModal,
    scrollToSignup,
    scrollToFeatures,
    showNotification,
    calculatePrice
};

console.log('LoveCare JavaScript loaded successfully');