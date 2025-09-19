// Real-time Chat System
class ChatSystem {
    constructor() {
        this.socket = null;
        this.currentUser = null;
        this.isConnected = false;
        this.chatWindow = null;
        this.messageHistory = [];
        this.isMinimized = false;
        
        this.init();
    }
    
    init() {
        // Socket.IO接続
        this.connectSocket();
        
        // DOMイベント設定
        this.setupEventListeners();
        
        // 認証状態監視
        if (window.authService) {
            window.authService.onAuthStateChanged((user) => {
                if (user) {
                    this.currentUser = user;
                    this.joinChat();
                } else {
                    this.disconnect();
                }
            });
        }
    }
    
    connectSocket() {
        try {
            this.socket = io();
            
            this.socket.on('connect', () => {
                console.log('Chat connected');
                this.isConnected = true;
                this.showConnectionStatus('connected');
            });
            
            this.socket.on('disconnect', () => {
                console.log('Chat disconnected');
                this.isConnected = false;
                this.showConnectionStatus('disconnected');
            });
            
            this.socket.on('chat-history', (messages) => {
                this.messageHistory = messages;
                this.displayMessages(messages);
            });
            
            this.socket.on('new-message', (message) => {
                this.messageHistory.push(message);
                this.displayMessage(message);
                this.showNewMessageNotification(message);
            });
            
            this.socket.on('message-sent', (message) => {
                this.messageHistory.push(message);
                this.displayMessage(message, true);
            });
            
            this.socket.on('active-users', (users) => {
                if (this.currentUser && this.currentUser.userType === 'counselor') {
                    this.displayActiveUsers(users);
                }
            });
            
        } catch (error) {
            console.error('Socket connection error:', error);
        }
    }
    
    setupEventListeners() {
        // チャット開始ボタンのイベント
        document.addEventListener('click', (e) => {
            if (e.target.matches('.chat-open-btn') || e.target.closest('.chat-open-btn')) {
                this.openChat();
            }
            
            if (e.target.matches('#chat-close-btn')) {
                this.closeChat();
            }
            
            if (e.target.matches('#chat-minimize-btn')) {
                this.minimizeChat();
            }
            
            if (e.target.matches('#chat-send-btn')) {
                this.sendMessage();
            }
        });
        
        // Enter キーでメッセージ送信
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.target.matches('#chat-message-input')) {
                e.preventDefault();
                this.sendMessage();
            }
        });
    }
    
    joinChat() {
        if (!this.socket || !this.currentUser) return;
        
        const userData = {
            userId: this.currentUser.uid,
            userName: this.currentUser.displayName || this.currentUser.email.split('@')[0],
            userType: this.getUserType()
        };
        
        this.socket.emit('join-chat', userData);
    }
    
    getUserType() {
        // 実際の実装では権限管理システムで判定
        // 簡易実装として email domain で判定
        if (this.currentUser.email.includes('@counselor.lovecare.jp')) {
            return 'counselor';
        }
        return 'user';
    }
    
    openChat() {
        if (!window.authService?.requireAuth()) return;
        
        if (this.chatWindow) {
            this.chatWindow.style.display = 'block';
            this.isMinimized = false;
            this.updateChatHeader();
            return;
        }
        
        this.createChatWindow();
        this.joinChat();
    }
    
    createChatWindow() {
        const chatHTML = `
            <div id="chat-window" class="fixed bottom-4 right-4 w-96 bg-white rounded-lg shadow-2xl border-2 border-pink-200 z-50 flex flex-col max-h-96">
                <!-- Header -->
                <div id="chat-header" class="bg-gradient-to-r from-pink-500 to-pink-600 text-white p-4 rounded-t-lg flex items-center justify-between">
                    <div class="flex items-center space-x-2">
                        <i class="fas fa-comments"></i>
                        <span class="font-semibold">LoveCareサポート</span>
                        <div id="connection-status" class="w-2 h-2 bg-green-400 rounded-full"></div>
                    </div>
                    <div class="flex items-center space-x-2">
                        <button id="chat-minimize-btn" class="text-white hover:text-gray-200 p-1">
                            <i class="fas fa-minus"></i>
                        </button>
                        <button id="chat-close-btn" class="text-white hover:text-gray-200 p-1">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                </div>
                
                <!-- Messages Area -->
                <div id="chat-messages" class="flex-1 overflow-y-auto p-4 space-y-3 min-h-64 max-h-64">
                    <div class="text-center text-gray-500 text-sm">
                        カウンセラーに接続しています...
                    </div>
                </div>
                
                <!-- Input Area -->
                <div id="chat-input-area" class="border-t p-4">
                    <div class="flex space-x-2">
                        <input 
                            type="text" 
                            id="chat-message-input" 
                            placeholder="メッセージを入力..."
                            class="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-pink-500 text-sm"
                        >
                        <button 
                            id="chat-send-btn" 
                            class="bg-pink-500 text-white px-4 py-2 rounded-lg hover:bg-pink-600 transition duration-200">
                            <i class="fas fa-paper-plane"></i>
                        </button>
                    </div>
                    <div class="text-xs text-gray-500 mt-2">
                        営業時間: 平日 10:00-18:00 | 時間外は翌営業日に回答
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', chatHTML);
        this.chatWindow = document.getElementById('chat-window');
        this.updateChatHeader();
    }
    
    updateChatHeader() {
        const header = document.getElementById('chat-header');
        const inputArea = document.getElementById('chat-input-area');
        
        if (this.isMinimized) {
            header.classList.add('rounded-b-lg');
            document.getElementById('chat-messages').style.display = 'none';
            inputArea.style.display = 'none';
            this.chatWindow.style.height = 'auto';
        } else {
            header.classList.remove('rounded-b-lg');
            document.getElementById('chat-messages').style.display = 'block';
            inputArea.style.display = 'block';
        }
    }
    
    minimizeChat() {
        this.isMinimized = !this.isMinimized;
        this.updateChatHeader();
    }
    
    closeChat() {
        if (this.chatWindow) {
            this.chatWindow.remove();
            this.chatWindow = null;
        }
        this.isMinimized = false;
    }
    
    sendMessage() {
        const input = document.getElementById('chat-message-input');
        const message = input.value.trim();
        
        if (!message || !this.socket || !this.isConnected) return;
        
        const messageData = {
            message,
            targetUserId: this.getTargetUserId()
        };
        
        this.socket.emit('send-message', messageData);
        input.value = '';
    }
    
    getTargetUserId() {
        // カウンセラーの場合は選択されたユーザー、一般ユーザーの場合は null
        if (this.getUserType() === 'counselor') {
            return this.selectedUserId || null;
        }
        return null;
    }
    
    displayMessages(messages) {
        const messagesContainer = document.getElementById('chat-messages');
        if (!messagesContainer) return;
        
        messagesContainer.innerHTML = '';
        
        if (messages.length === 0) {
            messagesContainer.innerHTML = `
                <div class="text-center text-gray-500 text-sm">
                    <i class="fas fa-heart text-pink-400 text-2xl mb-2"></i>
                    <p>こんにちは！お気軽にご相談ください。</p>
                </div>
            `;
            return;
        }
        
        messages.forEach(message => this.displayMessage(message, false, false));
        this.scrollToBottom();
    }
    
    displayMessage(message, animate = true, scroll = true) {
        const messagesContainer = document.getElementById('chat-messages');
        if (!messagesContainer) return;
        
        const isOwn = message.senderId === this.currentUser?.uid;
        const isFromCounselor = message.senderType === 'counselor';
        
        const messageElement = document.createElement('div');
        messageElement.className = `flex ${isOwn ? 'justify-end' : 'justify-start'} ${animate ? 'opacity-0' : ''}`;
        
        const timestamp = new Date(message.timestamp).toLocaleTimeString('ja-JP', {
            hour: '2-digit',
            minute: '2-digit'
        });
        
        messageElement.innerHTML = `
            <div class="max-w-xs lg:max-w-md">
                <div class="${isOwn ? 'bg-pink-500 text-white' : isFromCounselor ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'} rounded-lg px-4 py-2">
                    ${!isOwn && message.senderName ? `<div class="text-xs font-semibold mb-1">${message.senderName}</div>` : ''}
                    <div class="text-sm">${this.escapeHtml(message.message)}</div>
                </div>
                <div class="text-xs text-gray-500 mt-1 ${isOwn ? 'text-right' : 'text-left'}">
                    ${timestamp}
                </div>
            </div>
        `;
        
        messagesContainer.appendChild(messageElement);
        
        if (animate) {
            setTimeout(() => {
                messageElement.classList.remove('opacity-0');
                messageElement.classList.add('opacity-100', 'transition-opacity', 'duration-300');
            }, 100);
        }
        
        if (scroll) {
            this.scrollToBottom();
        }
    }
    
    scrollToBottom() {
        const messagesContainer = document.getElementById('chat-messages');
        if (messagesContainer) {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }
    }
    
    showConnectionStatus(status) {
        const statusElement = document.getElementById('connection-status');
        if (!statusElement) return;
        
        if (status === 'connected') {
            statusElement.className = 'w-2 h-2 bg-green-400 rounded-full';
        } else {
            statusElement.className = 'w-2 h-2 bg-red-400 rounded-full';
        }
    }
    
    showNewMessageNotification(message) {
        // チャットウィンドウが閉じているか最小化されている場合の通知
        if (!this.chatWindow || this.isMinimized) {
            this.showNotificationBadge();
        }
        
        // ブラウザ通知（権限がある場合）
        if (Notification.permission === 'granted') {
            new Notification('LoveCare - 新しいメッセージ', {
                body: message.message,
                icon: '/favicon.ico'
            });
        }
    }
    
    showNotificationBadge() {
        // チャット開始ボタンに通知バッジを表示
        const chatButtons = document.querySelectorAll('.chat-open-btn');
        chatButtons.forEach(btn => {
            let badge = btn.querySelector('.notification-badge');
            if (!badge) {
                badge = document.createElement('div');
                badge.className = 'notification-badge absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full';
                btn.style.position = 'relative';
                btn.appendChild(badge);
            }
        });
    }
    
    clearNotificationBadge() {
        const badges = document.querySelectorAll('.notification-badge');
        badges.forEach(badge => badge.remove());
    }
    
    displayActiveUsers(users) {
        // カウンセラー用：アクティブユーザー一覧表示
        // 実装は省略（カウンセラー専用機能）
    }
    
    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
    
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
        }
        this.isConnected = false;
        this.currentUser = null;
        this.closeChat();
    }
    
    // 通知権限をリクエスト
    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }
}

// グローバルチャットシステムインスタンス
window.chatSystem = new ChatSystem();

// 通知権限リクエスト
document.addEventListener('DOMContentLoaded', () => {
    if (window.chatSystem) {
        window.chatSystem.requestNotificationPermission();
    }
});

// チャット機能をダッシュボードに統合
function openChat() {
    if (window.chatSystem) {
        window.chatSystem.openChat();
    } else {
        showNotification('チャット機能を初期化中です...', 'info');
    }
}

// 既存の関数を上書き
window.openChat = openChat;