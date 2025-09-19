// Notification System
class NotificationSystem {
    constructor() {
        this.notifications = [];
        this.unreadCount = 0;
        this.socket = null;
        this.notificationContainer = null;
        
        this.init();
    }
    
    init() {
        this.createNotificationContainer();
        this.setupEventListeners();
        this.connectSocket();
        this.requestNotificationPermission();
        
        if (window.authService) {
            window.authService.onAuthStateChanged((user) => {
                if (user) {
                    this.loadNotifications();
                    this.setupPeriodicChecks();
                } else {
                    this.clearNotifications();
                }
            });
        }
    }
    
    createNotificationContainer() {
        if (document.getElementById('notification-container')) return;
        
        const container = document.createElement('div');
        container.id = 'notification-container';
        container.className = 'fixed top-4 right-4 z-50 space-y-2 max-w-sm';
        document.body.appendChild(container);
        
        this.notificationContainer = container;
    }
    
    setupEventListeners() {
        // 通知ベル/ドロップダウンの実装
        document.addEventListener('click', (e) => {
            if (e.target.matches('#notification-bell') || e.target.closest('#notification-bell')) {
                this.toggleNotificationDropdown();
            }
            
            if (e.target.matches('.notification-item')) {
                this.markAsRead(e.target.dataset.notificationId);
            }
            
            if (e.target.matches('#clear-all-notifications')) {
                this.clearAllNotifications();
            }
        });
        
        // 通知許可の再要求
        document.addEventListener('click', (e) => {
            if (e.target.matches('#enable-notifications')) {
                this.requestNotificationPermission();
            }
        });
    }
    
    connectSocket() {
        // チャットシステムのソケットを再利用
        if (window.chatSystem && window.chatSystem.socket) {
            this.socket = window.chatSystem.socket;
            
            this.socket.on('new-notification', (notification) => {
                this.addNotification(notification);
                this.showToast(notification);
                this.playNotificationSound();
            });
        }
    }
    
    async loadNotifications() {
        if (!window.authService?.currentUser) return;
        
        try {
            const response = await fetch(`/api/notifications/user/${window.authService.currentUser.uid}`);
            if (response.ok) {
                this.notifications = await response.json();
                this.updateUnreadCount();
                this.updateNotificationBell();
            }
        } catch (error) {
            console.error('Failed to load notifications:', error);
            // モックデータでフォールバック
            this.loadMockNotifications();
        }
    }
    
    loadMockNotifications() {
        this.notifications = [
            {
                id: 'notif-1',
                type: 'session-reminder',
                title: 'セッション開始15分前',
                message: '佐藤 花子カウンセラーとのセッションが15分後に開始されます。',
                read: false,
                createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString()
            },
            {
                id: 'notif-2',
                type: 'chat-message',
                title: '新しいメッセージ',
                message: 'カウンセラーから返信が届いています。',
                read: false,
                createdAt: new Date(Date.now() - 30 * 60 * 1000).toISOString()
            },
            {
                id: 'notif-3',
                type: 'system',
                title: '新機能のお知らせ',
                message: '瞑想ライブラリに新しいコンテンツが追加されました。',
                read: true,
                createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
            }
        ];
        
        this.updateUnreadCount();
        this.updateNotificationBell();
    }
    
    addNotification(notification) {
        this.notifications.unshift(notification);
        
        // 古い通知を削除（最大50件）
        if (this.notifications.length > 50) {
            this.notifications = this.notifications.slice(0, 50);
        }
        
        this.updateUnreadCount();
        this.updateNotificationBell();
        
        // ローカルストレージに保存
        this.saveToLocalStorage();
    }
    
    updateUnreadCount() {
        this.unreadCount = this.notifications.filter(n => !n.read).length;
    }
    
    updateNotificationBell() {
        const bell = document.getElementById('notification-bell');
        const badge = document.getElementById('notification-badge');
        
        if (bell && badge) {
            if (this.unreadCount > 0) {
                badge.textContent = this.unreadCount > 99 ? '99+' : this.unreadCount.toString();
                badge.classList.remove('hidden');
                bell.classList.add('text-pink-500');
            } else {
                badge.classList.add('hidden');
                bell.classList.remove('text-pink-500');
            }
        }
    }
    
    showToast(notification) {
        const toast = document.createElement('div');
        toast.className = 'notification-toast bg-white rounded-lg shadow-lg border-l-4 border-pink-500 p-4 transform translate-x-full transition-transform duration-300';
        
        const iconMap = {
            'session-reminder': 'fa-calendar-alt',
            'chat-message': 'fa-comments',
            'system': 'fa-info-circle',
            'payment': 'fa-credit-card',
            'default': 'fa-bell'
        };
        
        const icon = iconMap[notification.type] || iconMap.default;
        
        toast.innerHTML = `
            <div class="flex items-start">
                <div class="flex-shrink-0">
                    <i class="fas ${icon} text-pink-500 text-lg"></i>
                </div>
                <div class="ml-3 flex-1">
                    <div class="text-sm font-medium text-gray-900">${notification.title}</div>
                    <div class="text-sm text-gray-600 mt-1">${notification.message}</div>
                </div>
                <button class="ml-3 flex-shrink-0 text-gray-400 hover:text-gray-600" onclick="this.parentElement.parentElement.remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        this.notificationContainer.appendChild(toast);
        
        // アニメーション
        setTimeout(() => {
            toast.classList.remove('translate-x-full');
        }, 100);
        
        // 自動削除
        setTimeout(() => {
            if (toast.parentNode) {
                toast.classList.add('translate-x-full');
                setTimeout(() => {
                    if (toast.parentNode) {
                        toast.remove();
                    }
                }, 300);
            }
        }, 5000);
    }
    
    toggleNotificationDropdown() {
        let dropdown = document.getElementById('notification-dropdown');
        
        if (dropdown) {
            dropdown.remove();
            return;
        }
        
        const bellElement = document.getElementById('notification-bell');
        if (!bellElement) return;
        
        dropdown = document.createElement('div');
        dropdown.id = 'notification-dropdown';
        dropdown.className = 'absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-96 overflow-hidden';
        
        dropdown.innerHTML = `
            <div class="p-4 border-b border-gray-200">
                <div class="flex items-center justify-between">
                    <h3 class="text-lg font-semibold text-gray-800">通知</h3>
                    ${this.unreadCount > 0 ? `
                        <button id="clear-all-notifications" class="text-sm text-pink-500 hover:text-pink-600">
                            すべて既読
                        </button>
                    ` : ''}
                </div>
            </div>
            
            <div class="max-h-64 overflow-y-auto">
                ${this.notifications.length === 0 ? `
                    <div class="p-4 text-center text-gray-500">
                        <i class="fas fa-bell-slash text-2xl mb-2"></i>
                        <p>通知はありません</p>
                    </div>
                ` : this.notifications.map(notification => this.renderNotificationItem(notification)).join('')}
            </div>
            
            ${Notification.permission !== 'granted' ? `
                <div class="p-4 border-t border-gray-200 bg-gray-50">
                    <button id="enable-notifications" class="w-full text-sm text-pink-500 hover:text-pink-600">
                        <i class="fas fa-bell mr-2"></i>ブラウザ通知を有効にする
                    </button>
                </div>
            ` : ''}
        `;
        
        // ベル要素の親に相対位置を追加
        bellElement.parentElement.style.position = 'relative';
        bellElement.parentElement.appendChild(dropdown);
        
        // 外側クリックで閉じる
        setTimeout(() => {
            document.addEventListener('click', function closeDropdown(e) {
                if (!dropdown.contains(e.target) && !bellElement.contains(e.target)) {
                    dropdown.remove();
                    document.removeEventListener('click', closeDropdown);
                }
            });
        }, 100);
    }
    
    renderNotificationItem(notification) {
        const timeAgo = this.getTimeAgo(new Date(notification.createdAt));
        const iconMap = {
            'session-reminder': 'fa-calendar-alt',
            'chat-message': 'fa-comments',
            'system': 'fa-info-circle',
            'payment': 'fa-credit-card'
        };
        
        const icon = iconMap[notification.type] || 'fa-bell';
        
        return `
            <div class="notification-item p-4 hover:bg-gray-50 cursor-pointer border-b border-gray-100 ${!notification.read ? 'bg-pink-50' : ''}" 
                 data-notification-id="${notification.id}">
                <div class="flex items-start">
                    <div class="flex-shrink-0 mr-3">
                        <div class="w-8 h-8 bg-pink-100 rounded-full flex items-center justify-center">
                            <i class="fas ${icon} text-pink-500 text-sm"></i>
                        </div>
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-start justify-between">
                            <div class="font-medium text-gray-900 text-sm">${notification.title}</div>
                            ${!notification.read ? '<div class="w-2 h-2 bg-pink-500 rounded-full ml-2 mt-1"></div>' : ''}
                        </div>
                        <div class="text-sm text-gray-600 mt-1">${notification.message}</div>
                        <div class="text-xs text-gray-500 mt-2">${timeAgo}</div>
                    </div>
                </div>
            </div>
        `;
    }
    
    async markAsRead(notificationId) {
        const notification = this.notifications.find(n => n.id === notificationId);
        if (!notification || notification.read) return;
        
        notification.read = true;
        this.updateUnreadCount();
        this.updateNotificationBell();
        this.saveToLocalStorage();
        
        // サーバーに既読状態を送信
        try {
            await fetch(`/api/notifications/${notificationId}/read`, {
                method: 'POST'
            });
        } catch (error) {
            console.error('Failed to mark notification as read:', error);
        }
        
        // UIを更新
        const dropdown = document.getElementById('notification-dropdown');
        if (dropdown) {
            dropdown.remove();
            this.toggleNotificationDropdown();
        }
    }
    
    async clearAllNotifications() {
        this.notifications.forEach(n => n.read = true);
        this.updateUnreadCount();
        this.updateNotificationBell();
        this.saveToLocalStorage();
        
        // UIを更新
        const dropdown = document.getElementById('notification-dropdown');
        if (dropdown) {
            dropdown.remove();
        }
        
        showNotification('すべての通知を既読にしました', 'success');
    }
    
    clearNotifications() {
        this.notifications = [];
        this.unreadCount = 0;
        this.updateNotificationBell();
        localStorage.removeItem('notifications');
    }
    
    getTimeAgo(date) {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMins / 60);
        const diffDays = Math.floor(diffHours / 24);
        
        if (diffMins < 1) return 'たった今';
        if (diffMins < 60) return `${diffMins}分前`;
        if (diffHours < 24) return `${diffHours}時間前`;
        if (diffDays < 7) return `${diffDays}日前`;
        
        return date.toLocaleDateString('ja-JP');
    }
    
    playNotificationSound() {
        // 簡単な通知音（実際の音声ファイルは未実装）
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
            oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
            
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.2);
        } catch (error) {
            // 音声再生に失敗した場合は無視
        }
    }
    
    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    showNotification('ブラウザ通知が有効になりました', 'success');
                    
                    // テスト通知
                    setTimeout(() => {
                        this.showBrowserNotification({
                            title: 'LoveCare通知テスト',
                            message: 'ブラウザ通知が正常に動作しています！'
                        });
                    }, 1000);
                }
            });
        }
    }
    
    showBrowserNotification(notification) {
        if (Notification.permission !== 'granted') return;
        
        const browserNotification = new Notification(notification.title, {
            body: notification.message,
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: 'lovecare-notification',
            requireInteraction: false
        });
        
        browserNotification.onclick = () => {
            window.focus();
            browserNotification.close();
            
            // 関連ページに移動
            if (notification.type === 'session-reminder') {
                // ダッシュボードのセッション部分にスクロール
                if (window.location.pathname === '/dashboard') {
                    const sessionsSection = document.getElementById('upcoming-sessions');
                    if (sessionsSection) {
                        sessionsSection.scrollIntoView({ behavior: 'smooth' });
                    }
                }
            } else if (notification.type === 'chat-message') {
                // チャットを開く
                if (window.openChat) {
                    window.openChat();
                }
            }
        };
        
        // 自動で閉じる
        setTimeout(() => {
            browserNotification.close();
        }, 5000);
    }
    
    setupPeriodicChecks() {
        // 定期的に新しい通知をチェック（5分ごと）
        setInterval(() => {
            this.loadNotifications();
        }, 5 * 60 * 1000);
        
        // セッションリマインダーをチェック
        this.setupSessionReminders();
    }
    
    setupSessionReminders() {
        // 今後のセッションをチェックして15分前に通知
        setInterval(async () => {
            if (!window.authService?.currentUser) return;
            
            try {
                const response = await fetch(`/api/sessions/user/${window.authService.currentUser.uid}`);
                if (response.ok) {
                    const sessions = await response.json();
                    const now = new Date();
                    
                    sessions.forEach(session => {
                        if (session.status !== 'scheduled') return;
                        
                        const sessionDate = new Date(`${session.date} ${session.time}`);
                        const timeDiff = sessionDate.getTime() - now.getTime();
                        const minutesDiff = Math.floor(timeDiff / 60000);
                        
                        // 15分前に通知（14-16分の範囲で一度だけ）
                        if (minutesDiff >= 14 && minutesDiff <= 16) {
                            const reminderKey = `reminder_${session.id}`;
                            if (!localStorage.getItem(reminderKey)) {
                                localStorage.setItem(reminderKey, 'sent');
                                
                                const notification = {
                                    id: `reminder_${session.id}_${Date.now()}`,
                                    type: 'session-reminder',
                                    title: 'セッション開始15分前',
                                    message: `${session.counselorName}とのセッションが15分後に開始されます。`,
                                    read: false,
                                    createdAt: new Date().toISOString(),
                                    data: { sessionId: session.id }
                                };
                                
                                this.addNotification(notification);
                                this.showToast(notification);
                                this.showBrowserNotification(notification);
                                this.playNotificationSound();
                            }
                        }
                    });
                }
            } catch (error) {
                console.error('Failed to check session reminders:', error);
            }
        }, 60000); // 1分ごとにチェック
    }
    
    saveToLocalStorage() {
        localStorage.setItem('notifications', JSON.stringify(this.notifications));
    }
    
    // 通知ベルをヘッダーに追加
    addNotificationBellToHeader() {
        const header = document.querySelector('header nav');
        if (!header || document.getElementById('notification-bell')) return;
        
        const bellContainer = document.createElement('div');
        bellContainer.className = 'relative';
        bellContainer.innerHTML = `
            <button id="notification-bell" class="relative p-2 text-gray-700 hover:text-pink-500 transition duration-200">
                <i class="fas fa-bell text-xl"></i>
                <span id="notification-badge" class="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center hidden"></span>
            </button>
        `;
        
        // ヘッダーの適切な位置に挿入
        const userMenu = header.querySelector('.relative');
        if (userMenu) {
            userMenu.parentNode.insertBefore(bellContainer, userMenu);
        } else {
            header.appendChild(bellContainer);
        }
    }
}

// グローバル通知システムインスタンス
window.notificationSystem = new NotificationSystem();

// DOM読み込み完了後に通知ベルを追加
document.addEventListener('DOMContentLoaded', () => {
    if (window.notificationSystem) {
        setTimeout(() => {
            window.notificationSystem.addNotificationBellToHeader();
        }, 100);
    }
});