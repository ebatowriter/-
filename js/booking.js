// Session Booking System
class BookingSystem {
    constructor() {
        this.counselors = [];
        this.selectedCounselor = null;
        this.selectedDate = null;
        this.selectedTime = null;
        this.availableSlots = [];
        
        this.init();
    }
    
    async init() {
        await this.loadCounselors();
        this.setupEventListeners();
    }
    
    async loadCounselors() {
        try {
            const response = await fetch('/api/counselors');
            this.counselors = await response.json();
        } catch (error) {
            console.error('Failed to load counselors:', error);
            showNotification('カウンセラー情報の取得に失敗しました', 'error');
        }
    }
    
    setupEventListeners() {
        document.addEventListener('click', (e) => {
            if (e.target.matches('#book-session-btn') || e.target.closest('#book-session-btn')) {
                this.openBookingModal();
            }
            
            if (e.target.matches('#booking-modal-close') || e.target.closest('#booking-modal-close')) {
                this.closeBookingModal();
            }
            
            if (e.target.matches('.counselor-select-btn')) {
                this.selectCounselor(e.target.dataset.counselorId);
            }
            
            if (e.target.matches('.time-slot-btn')) {
                this.selectTimeSlot(e.target.dataset.time);
            }
            
            if (e.target.matches('#confirm-booking-btn')) {
                this.confirmBooking();
            }
            
            if (e.target.matches('#emergency-session-btn')) {
                this.bookEmergencySession();
            }
        });
        
        document.addEventListener('change', (e) => {
            if (e.target.matches('#booking-date-input')) {
                this.onDateChange(e.target.value);
            }
        });
    }
    
    async openBookingModal() {
        if (!window.authService?.requireAuth()) return;
        
        const modalHTML = `
            <div id="booking-modal" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                <div class="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                    <div class="p-6 border-b border-gray-200">
                        <div class="flex items-center justify-between">
                            <h2 class="text-2xl font-bold text-gray-800">
                                <i class="fas fa-calendar-plus text-pink-500 mr-2"></i>
                                セッション予約
                            </h2>
                            <button id="booking-modal-close" class="text-gray-400 hover:text-gray-600">
                                <i class="fas fa-times text-xl"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="p-6">
                        <!-- ステップ表示 -->
                        <div class="flex items-center justify-center mb-8">
                            <div class="flex items-center space-x-4">
                                <div id="step-1" class="flex items-center">
                                    <div class="w-8 h-8 bg-pink-500 text-white rounded-full flex items-center justify-center text-sm font-bold">1</div>
                                    <span class="ml-2 text-pink-600 font-semibold">カウンセラー選択</span>
                                </div>
                                <div class="w-8 h-px bg-gray-300"></div>
                                <div id="step-2" class="flex items-center opacity-50">
                                    <div class="w-8 h-8 bg-gray-300 text-gray-600 rounded-full flex items-center justify-center text-sm font-bold">2</div>
                                    <span class="ml-2 text-gray-600">日時選択</span>
                                </div>
                                <div class="w-8 h-px bg-gray-300"></div>
                                <div id="step-3" class="flex items-center opacity-50">
                                    <div class="w-8 h-8 bg-gray-300 text-gray-600 rounded-full flex items-center justify-center text-sm font-bold">3</div>
                                    <span class="ml-2 text-gray-600">確認</span>
                                </div>
                            </div>
                        </div>
                        
                        <!-- ステップ1: カウンセラー選択 -->
                        <div id="counselor-selection" class="step-content">
                            <h3 class="text-lg font-semibold text-gray-800 mb-4">カウンセラーを選択してください</h3>
                            <div id="counselor-grid" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                ${this.renderCounselorList()}
                            </div>
                        </div>
                        
                        <!-- ステップ2: 日時選択 -->
                        <div id="datetime-selection" class="step-content hidden">
                            <h3 class="text-lg font-semibold text-gray-800 mb-4">日時を選択してください</h3>
                            <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <div>
                                    <label class="block text-gray-700 font-medium mb-2">日付</label>
                                    <input type="date" 
                                           id="booking-date-input" 
                                           min="${this.getTodayString()}" 
                                           max="${this.getMaxDateString()}"
                                           class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-pink-500">
                                </div>
                                <div>
                                    <label class="block text-gray-700 font-medium mb-2">時間</label>
                                    <div id="time-slots" class="grid grid-cols-3 gap-2">
                                        <!-- 時間枠は動的に生成 -->
                                    </div>
                                </div>
                            </div>
                            
                            <div class="mt-6">
                                <label class="block text-gray-700 font-medium mb-2">相談内容（任意）</label>
                                <select id="session-topic" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-pink-500">
                                    <option value="">選択してください</option>
                                    <option value="恋愛コミュニケーション">恋愛コミュニケーション</option>
                                    <option value="関係性の悩み">関係性の悩み</option>
                                    <option value="恋愛不安">恋愛不安</option>
                                    <option value="自己肯定感">自己肯定感</option>
                                    <option value="パートナー探し">パートナー探し</option>
                                    <option value="その他">その他</option>
                                </select>
                            </div>
                        </div>
                        
                        <!-- ステップ3: 確認 -->
                        <div id="booking-confirmation" class="step-content hidden">
                            <h3 class="text-lg font-semibold text-gray-800 mb-4">予約内容を確認してください</h3>
                            <div id="booking-summary" class="bg-gray-50 rounded-lg p-6">
                                <!-- 予約サマリーは動的に生成 -->
                            </div>
                        </div>
                        
                        <!-- ボタンエリア -->
                        <div class="flex items-center justify-between mt-8 pt-6 border-t">
                            <button id="booking-back-btn" class="px-6 py-2 text-gray-600 hover:text-gray-800 hidden">
                                <i class="fas fa-arrow-left mr-2"></i>戻る
                            </button>
                            <div class="flex space-x-3">
                                <button id="booking-modal-close" class="px-6 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">
                                    キャンセル
                                </button>
                                <button id="booking-next-btn" class="px-6 py-3 bg-pink-500 text-white rounded-lg hover:bg-pink-600 disabled:bg-gray-300 disabled:cursor-not-allowed" disabled>
                                    次へ
                                </button>
                                <button id="confirm-booking-btn" class="px-6 py-3 bg-pink-500 text-white rounded-lg hover:bg-pink-600 hidden">
                                    予約確定
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        this.setupModalNavigation();
    }
    
    renderCounselorList() {
        return this.counselors.map(counselor => `
            <div class="border border-gray-200 rounded-lg p-4 hover:border-pink-300 transition duration-200 cursor-pointer counselor-card" data-counselor-id="${counselor.id}">
                <div class="flex items-start space-x-4">
                    <div class="w-16 h-16 bg-pink-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-user-md text-pink-500 text-xl"></i>
                    </div>
                    <div class="flex-1">
                        <h4 class="font-semibold text-gray-800">${counselor.name}</h4>
                        <div class="flex items-center mt-1">
                            <div class="flex text-yellow-400">
                                ${Array.from({length: 5}, (_, i) => 
                                    `<i class="fas fa-star ${i < Math.floor(counselor.rating) ? '' : 'text-gray-300'}"></i>`
                                ).join('')}
                            </div>
                            <span class="ml-2 text-sm text-gray-600">${counselor.rating}</span>
                        </div>
                        <p class="text-sm text-gray-600 mt-1">経験: ${counselor.experience}</p>
                        <div class="flex flex-wrap gap-1 mt-2">
                            ${counselor.specialties.map(specialty => 
                                `<span class="px-2 py-1 bg-pink-100 text-pink-700 text-xs rounded-full">${specialty}</span>`
                            ).join('')}
                        </div>
                        <button class="counselor-select-btn mt-3 w-full bg-pink-500 text-white py-2 rounded-lg hover:bg-pink-600 transition duration-200" data-counselor-id="${counselor.id}">
                            選択
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    setupModalNavigation() {
        let currentStep = 1;
        
        document.getElementById('booking-next-btn').addEventListener('click', () => {
            if (currentStep === 1 && this.selectedCounselor) {
                currentStep = 2;
                this.showStep(currentStep);
            } else if (currentStep === 2 && this.selectedDate && this.selectedTime) {
                currentStep = 3;
                this.showStep(currentStep);
                this.showBookingSummary();
            }
        });
        
        document.getElementById('booking-back-btn').addEventListener('click', () => {
            if (currentStep > 1) {
                currentStep--;
                this.showStep(currentStep);
            }
        });
    }
    
    showStep(step) {
        // ステップ表示更新
        for (let i = 1; i <= 3; i++) {
            const stepElement = document.getElementById(`step-${i}`);
            if (i <= step) {
                stepElement.classList.remove('opacity-50');
                const circle = stepElement.querySelector('div');
                const text = stepElement.querySelector('span');
                circle.className = 'w-8 h-8 bg-pink-500 text-white rounded-full flex items-center justify-center text-sm font-bold';
                text.className = 'ml-2 text-pink-600 font-semibold';
            } else {
                stepElement.classList.add('opacity-50');
            }
        }
        
        // コンテンツ表示切り替え
        document.querySelectorAll('.step-content').forEach(content => content.classList.add('hidden'));
        
        if (step === 1) {
            document.getElementById('counselor-selection').classList.remove('hidden');
            document.getElementById('booking-back-btn').classList.add('hidden');
            document.getElementById('booking-next-btn').classList.remove('hidden');
            document.getElementById('confirm-booking-btn').classList.add('hidden');
        } else if (step === 2) {
            document.getElementById('datetime-selection').classList.remove('hidden');
            document.getElementById('booking-back-btn').classList.remove('hidden');
            document.getElementById('booking-next-btn').classList.remove('hidden');
            document.getElementById('confirm-booking-btn').classList.add('hidden');
        } else if (step === 3) {
            document.getElementById('booking-confirmation').classList.remove('hidden');
            document.getElementById('booking-back-btn').classList.remove('hidden');
            document.getElementById('booking-next-btn').classList.add('hidden');
            document.getElementById('confirm-booking-btn').classList.remove('hidden');
        }
        
        this.updateNextButton();
    }
    
    selectCounselor(counselorId) {
        this.selectedCounselor = this.counselors.find(c => c.id === counselorId);
        
        // UI更新
        document.querySelectorAll('.counselor-card').forEach(card => {
            if (card.dataset.counselorId === counselorId) {
                card.classList.add('ring-2', 'ring-pink-500', 'bg-pink-50');
            } else {
                card.classList.remove('ring-2', 'ring-pink-500', 'bg-pink-50');
            }
        });
        
        this.updateNextButton();
        showNotification(`${this.selectedCounselor.name}を選択しました`, 'success');
    }
    
    async onDateChange(date) {
        this.selectedDate = date;
        this.selectedTime = null;
        
        if (this.selectedCounselor && date) {
            await this.loadAvailableSlots(this.selectedCounselor.id, date);
            this.renderTimeSlots();
        }
        
        this.updateNextButton();
    }
    
    async loadAvailableSlots(counselorId, date) {
        try {
            const response = await fetch(`/api/counselors/${counselorId}/availability?date=${date}`);
            const data = await response.json();
            this.availableSlots = data.availableSlots;
        } catch (error) {
            console.error('Failed to load available slots:', error);
            this.availableSlots = [];
            showNotification('利用可能時間の取得に失敗しました', 'error');
        }
    }
    
    renderTimeSlots() {
        const timeSlotsContainer = document.getElementById('time-slots');
        if (!timeSlotsContainer) return;
        
        if (this.availableSlots.length === 0) {
            timeSlotsContainer.innerHTML = '<p class="text-gray-500 text-sm col-span-3 text-center py-4">この日は空きがありません</p>';
            return;
        }
        
        timeSlotsContainer.innerHTML = this.availableSlots.map(time => `
            <button class="time-slot-btn px-3 py-2 border border-gray-300 rounded-lg text-sm hover:border-pink-500 hover:bg-pink-50 transition duration-200" 
                    data-time="${time}">
                ${time}
            </button>
        `).join('');
    }
    
    selectTimeSlot(time) {
        this.selectedTime = time;
        
        // UI更新
        document.querySelectorAll('.time-slot-btn').forEach(btn => {
            if (btn.dataset.time === time) {
                btn.classList.add('bg-pink-500', 'text-white', 'border-pink-500');
                btn.classList.remove('border-gray-300');
            } else {
                btn.classList.remove('bg-pink-500', 'text-white', 'border-pink-500');
                btn.classList.add('border-gray-300');
            }
        });
        
        this.updateNextButton();
    }
    
    updateNextButton() {
        const nextBtn = document.getElementById('booking-next-btn');
        if (!nextBtn) return;
        
        const step1Valid = this.selectedCounselor;
        const step2Valid = this.selectedDate && this.selectedTime;
        
        const currentStep = document.getElementById('counselor-selection').classList.contains('hidden') ? 
            (document.getElementById('datetime-selection').classList.contains('hidden') ? 3 : 2) : 1;
        
        if ((currentStep === 1 && step1Valid) || (currentStep === 2 && step2Valid)) {
            nextBtn.disabled = false;
        } else {
            nextBtn.disabled = true;
        }
    }
    
    showBookingSummary() {
        const summaryContainer = document.getElementById('booking-summary');
        const topic = document.getElementById('session-topic').value || '一般相談';
        
        const dateObj = new Date(this.selectedDate);
        const formattedDate = dateObj.toLocaleDateString('ja-JP', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
        });
        
        summaryContainer.innerHTML = `
            <div class="space-y-4">
                <div class="flex items-center justify-between py-3 border-b">
                    <span class="text-gray-600">カウンセラー</span>
                    <span class="font-semibold">${this.selectedCounselor.name}</span>
                </div>
                <div class="flex items-center justify-between py-3 border-b">
                    <span class="text-gray-600">日時</span>
                    <span class="font-semibold">${formattedDate} ${this.selectedTime}</span>
                </div>
                <div class="flex items-center justify-between py-3 border-b">
                    <span class="text-gray-600">セッション時間</span>
                    <span class="font-semibold">50分</span>
                </div>
                <div class="flex items-center justify-between py-3 border-b">
                    <span class="text-gray-600">相談内容</span>
                    <span class="font-semibold">${topic}</span>
                </div>
                <div class="bg-pink-50 p-4 rounded-lg">
                    <p class="text-sm text-pink-700">
                        <i class="fas fa-info-circle mr-2"></i>
                        予約完了後、セッション開始15分前にリマインダーメールをお送りします。
                    </p>
                </div>
            </div>
        `;
    }
    
    async confirmBooking() {
        const topic = document.getElementById('session-topic').value || '一般相談';
        
        const bookingData = {
            userId: window.authService.currentUser.uid,
            counselorId: this.selectedCounselor.id,
            date: this.selectedDate,
            time: this.selectedTime,
            topic: topic
        };
        
        try {
            showLoading('予約を確定しています...');
            
            const response = await fetch('/api/sessions/book', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(bookingData)
            });
            
            const result = await response.json();
            
            hideLoading();
            
            if (result.success) {
                showNotification('セッションの予約が完了しました！', 'success');
                this.closeBookingModal();
                
                // ダッシュボードのセッション情報を更新
                if (typeof loadUpcomingSessions === 'function') {
                    loadUpcomingSessions();
                }
            } else {
                throw new Error(result.error || '予約に失敗しました');
            }
            
        } catch (error) {
            hideLoading();
            console.error('Booking error:', error);
            showNotification(error.message || '予約に失敗しました', 'error');
        }
    }
    
    closeBookingModal() {
        const modal = document.getElementById('booking-modal');
        if (modal) {
            modal.remove();
        }
        
        // 選択状態をリセット
        this.selectedCounselor = null;
        this.selectedDate = null;
        this.selectedTime = null;
        this.availableSlots = [];
    }
    
    async bookEmergencySession() {
        if (!window.authService?.requireAuth()) return;
        
        // 緊急セッションの簡易予約
        const result = await showConfirm(
            '緊急セッション予約',
            '今すぐ利用可能なカウンセラーとの緊急セッションを予約しますか？\n（通常料金に加えて¥1,000の緊急対応料金が発生します）'
        );
        
        if (result) {
            showNotification('緊急セッションの手配を開始しました。担当者より3分以内にご連絡いたします。', 'info');
        }
    }
    
    getTodayString() {
        return new Date().toISOString().split('T')[0];
    }
    
    getMaxDateString() {
        const maxDate = new Date();
        maxDate.setDate(maxDate.getDate() + 30); // 30日後まで予約可能
        return maxDate.toISOString().split('T')[0];
    }
}

// グローバルインスタンス
window.bookingSystem = new BookingSystem();

// 既存の関数を上書き
function bookNewSession() {
    if (window.bookingSystem) {
        window.bookingSystem.openBookingModal();
    }
}

function bookEmergencySession() {
    if (window.bookingSystem) {
        window.bookingSystem.bookEmergencySession();
    }
}

// グローバル関数として公開
window.bookNewSession = bookNewSession;
window.bookEmergencySession = bookEmergencySession;