// Dashboard JavaScript Functions

// ダッシュボード初期化
document.addEventListener('DOMContentLoaded', function() {
    initializeDashboard();
});

function initializeDashboard() {
    console.log('Dashboard initialized');
    
    // 認証状態チェック
    if (window.authService) {
        // 認証済みの場合、ユーザーデータを読み込み
        if (window.authService.currentUser) {
            loadDashboardData();
        }
    }
}

// ダッシュボードデータ読み込み
async function loadDashboardData() {
    try {
        // ユーザーの統計情報を読み込み
        await loadUserStats();
        await loadUpcomingSessions();
        await loadRecentMessages();
        
    } catch (error) {
        console.error('Dashboard data loading error:', error);
        showNotification('データの読み込みに失敗しました', 'error');
    }
}

// ユーザー統計情報読み込み
async function loadUserStats() {
    // 模擬データ（実際はFirestoreから取得）
    const stats = {
        monthlySessions: 2,
        chatMessages: 24,
        meditationTime: '45分'
    };
    
    document.getElementById('monthly-sessions').textContent = stats.monthlySessions;
    document.getElementById('chat-messages').textContent = stats.chatMessages;
    document.getElementById('meditation-time').textContent = stats.meditationTime;
}

// 予定セッション読み込み
async function loadUpcomingSessions() {
    // 模擬データ（実際はFirestoreから取得）
    const sessions = [
        {
            id: 'session1',
            counselorName: '佐藤 花子',
            date: '2024-01-20',
            time: '14:00-14:50',
            topic: '恋愛コミュニケーション相談',
            meetingLink: 'https://zoom.us/j/123456789'
        }
    ];
    
    const container = document.getElementById('upcoming-sessions');
    container.innerHTML = '';
    
    if (sessions.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8 text-gray-500">
                <i class="fas fa-calendar-times text-4xl mb-4"></i>
                <p>予定されているセッションはありません</p>
                <button onclick="bookNewSession()" class="mt-4 bg-pink-500 text-white px-4 py-2 rounded-lg">
                    セッションを予約する
                </button>
            </div>
        `;
        return;
    }
    
    sessions.forEach(session => {
        const sessionHTML = `
            <div class="border border-gray-200 rounded-lg p-4">
                <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-4">
                        <div class="w-12 h-12 bg-pink-100 rounded-full flex items-center justify-center">
                            <i class="fas fa-user-md text-pink-500"></i>
                        </div>
                        <div>
                            <h3 class="font-semibold text-gray-800">${session.counselorName}カウンセラー</h3>
                            <p class="text-gray-600">${session.date} ${session.time}</p>
                            <p class="text-sm text-gray-500">${session.topic}</p>
                        </div>
                    </div>
                    <div class="flex items-center space-x-2">
                        <button onclick="joinSession('${session.id}')" class="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600">
                            参加
                        </button>
                        <button onclick="rescheduleSession('${session.id}')" class="bg-gray-500 text-white px-3 py-1 rounded text-sm hover:bg-gray-600">
                            変更
                        </button>
                    </div>
                </div>
            </div>
        `;
        container.insertAdjacentHTML('beforeend', sessionHTML);
    });
}

// 最近のメッセージ読み込み
async function loadRecentMessages() {
    // 実装済みの模擬データを使用
    console.log('Recent messages loaded');
}

// セッション予約
function bookNewSession() {
    if (!window.authService?.requireAuth()) return;
    
    showNotification('セッション予約機能は開発中です', 'info');
    
    // 予約モーダルを表示（今後実装）
    const bookingModal = `
        <div id="booking-modal" class="fixed inset-0 bg-black bg-opacity-50 z-50">
            <div class="flex items-center justify-center min-h-screen px-4">
                <div class="bg-white rounded-2xl max-w-2xl w-full p-8">
                    <div class="flex items-center justify-between mb-6">
                        <h3 class="text-2xl font-bold text-gray-800">新しいセッションを予約</h3>
                        <button onclick="closeBookingModal()" class="text-gray-500 hover:text-gray-700">
                            <i class="fas fa-times text-xl"></i>
                        </button>
                    </div>
                    
                    <div class="space-y-6">
                        <div>
                            <label class="block text-gray-700 font-semibold mb-2">相談内容</label>
                            <select class="w-full border border-gray-300 rounded-lg px-4 py-3">
                                <option value="">選択してください</option>
                                <option value="communication">コミュニケーション改善</option>
                                <option value="anxiety">恋愛不安・嫉妬</option>
                                <option value="relationship">関係性の悩み</option>
                                <option value="dating">出会い・恋活</option>
                                <option value="breakup">別れ・復縁</option>
                                <option value="other">その他</option>
                            </select>
                        </div>
                        
                        <div>
                            <label class="block text-gray-700 font-semibold mb-2">希望日時</label>
                            <div class="grid grid-cols-2 gap-4">
                                <input type="date" class="border border-gray-300 rounded-lg px-4 py-3">
                                <select class="border border-gray-300 rounded-lg px-4 py-3">
                                    <option value="">時間を選択</option>
                                    <option value="09:00">09:00</option>
                                    <option value="10:00">10:00</option>
                                    <option value="11:00">11:00</option>
                                    <option value="13:00">13:00</option>
                                    <option value="14:00">14:00</option>
                                    <option value="15:00">15:00</option>
                                    <option value="16:00">16:00</option>
                                    <option value="17:00">17:00</option>
                                </select>
                            </div>
                        </div>
                        
                        <div>
                            <label class="block text-gray-700 font-semibold mb-2">カウンセラーの希望</label>
                            <select class="w-full border border-gray-300 rounded-lg px-4 py-3">
                                <option value="">自動マッチング（推奨）</option>
                                <option value="counselor1">佐藤 花子（恋愛コミュニケーション専門）</option>
                                <option value="counselor2">田中 太郎（自己肯定感向上専門）</option>
                                <option value="counselor3">山田 美咲（関係性改善専門）</option>
                            </select>
                        </div>
                        
                        <div>
                            <label class="block text-gray-700 font-semibold mb-2">詳細・要望</label>
                            <textarea rows="4" class="w-full border border-gray-300 rounded-lg px-4 py-3" 
                                      placeholder="具体的な悩みや相談したい内容をお書きください"></textarea>
                        </div>
                        
                        <div class="flex space-x-4">
                            <button onclick="submitBooking()" 
                                    class="flex-1 bg-pink-500 text-white py-3 rounded-lg font-semibold hover:bg-pink-600 transition duration-300">
                                予約を確定
                            </button>
                            <button onclick="closeBookingModal()" 
                                    class="flex-1 bg-gray-500 text-white py-3 rounded-lg font-semibold hover:bg-gray-600 transition duration-300">
                                キャンセル
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', bookingModal);
}

function closeBookingModal() {
    const modal = document.getElementById('booking-modal');
    if (modal) modal.remove();
}

function submitBooking() {
    showNotification('予約リクエストを送信しました！カウンセラーからの確認をお待ちください。', 'success');
    closeBookingModal();
    
    // 実際の実装では、Firestoreに予約データを保存
    // セッション予約データの構造例:
    // {
    //     userId: 'user123',
    //     topic: 'communication',
    //     preferredDate: '2024-01-20',
    //     preferredTime: '14:00',
    //     counselorPreference: 'auto',
    //     details: 'パートナーとの会話がうまくいかない...',
    //     status: 'pending',
    //     createdAt: new Date()
    // }
}

// 緊急セッション予約
function bookEmergencySession() {
    if (!window.authService?.requireAuth()) return;
    
    const confirmEmergency = confirm(
        '緊急相談を予約しますか？\n\n' +
        '緊急相談は24時間以内にカウンセラーから連絡いたします。\n' +
        '生命に関わる緊急事態の場合は、救急サービス（119番）や\n' +
        '自殺防止ホットライン（#9999）にお電話ください。'
    );
    
    if (confirmEmergency) {
        showNotification('緊急相談リクエストを送信しました。24時間以内にご連絡いたします。', 'success');
        
        // 実際の実装では緊急フラグを付けてFirestoreに保存
        // 同時にカウンセラーとサポートチームに即座に通知
    }
}

// セッション参加
function joinSession(sessionId) {
    if (!window.authService?.requireAuth()) return;
    
    showNotification('セッションに参加しています...', 'info');
    
    // Zoom統合例
    const meetingUrl = 'https://zoom.us/j/123456789?pwd=example';
    
    // 新しいタブでZoomミーティングを開く
    window.open(meetingUrl, '_blank');
    
    // セッション開始を記録
    recordSessionStart(sessionId);
}

function recordSessionStart(sessionId) {
    // Firestoreでセッション開始を記録
    // {
    //     sessionId: sessionId,
    //     startedAt: new Date(),
    //     status: 'in_progress'
    // }
    console.log(`Session ${sessionId} started`);
}

// セッション変更
function rescheduleSession(sessionId) {
    if (!window.authService?.requireAuth()) return;
    
    const rescheduleModal = `
        <div id="reschedule-modal" class="fixed inset-0 bg-black bg-opacity-50 z-50">
            <div class="flex items-center justify-center min-h-screen px-4">
                <div class="bg-white rounded-2xl max-w-md w-full p-8">
                    <h3 class="text-2xl font-bold text-gray-800 mb-6">セッション変更</h3>
                    
                    <div class="space-y-4">
                        <div>
                            <label class="block text-gray-700 font-semibold mb-2">新しい希望日</label>
                            <input type="date" class="w-full border border-gray-300 rounded-lg px-4 py-3">
                        </div>
                        
                        <div>
                            <label class="block text-gray-700 font-semibold mb-2">新しい希望時間</label>
                            <select class="w-full border border-gray-300 rounded-lg px-4 py-3">
                                <option value="">時間を選択</option>
                                <option value="09:00">09:00</option>
                                <option value="10:00">10:00</option>
                                <option value="11:00">11:00</option>
                                <option value="13:00">13:00</option>
                                <option value="14:00">14:00</option>
                                <option value="15:00">15:00</option>
                                <option value="16:00">16:00</option>
                                <option value="17:00">17:00</option>
                            </select>
                        </div>
                        
                        <div>
                            <label class="block text-gray-700 font-semibold mb-2">変更理由</label>
                            <textarea rows="3" class="w-full border border-gray-300 rounded-lg px-4 py-3" 
                                      placeholder="変更理由をお聞かせください"></textarea>
                        </div>
                        
                        <div class="flex space-x-4">
                            <button onclick="submitReschedule('${sessionId}')" 
                                    class="flex-1 bg-blue-500 text-white py-3 rounded-lg font-semibold hover:bg-blue-600 transition duration-300">
                                変更リクエスト
                            </button>
                            <button onclick="closeRescheduleModal()" 
                                    class="flex-1 bg-gray-500 text-white py-3 rounded-lg font-semibold hover:bg-gray-600 transition duration-300">
                                キャンセル
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', rescheduleModal);
}

function closeRescheduleModal() {
    const modal = document.getElementById('reschedule-modal');
    if (modal) modal.remove();
}

function submitReschedule(sessionId) {
    showNotification('変更リクエストを送信しました！カウンセラーからの確認をお待ちください。', 'success');
    closeRescheduleModal();
}

// チャット機能
function openChat() {
    if (!window.authService?.requireAuth()) return;
    
    const chatWindow = `
        <div id="chat-window" class="fixed bottom-4 right-4 w-96 h-96 bg-white rounded-lg shadow-xl border z-50">
            <div class="bg-green-500 text-white p-4 rounded-t-lg flex items-center justify-between">
                <div class="flex items-center space-x-2">
                    <i class="fas fa-comments"></i>
                    <span class="font-semibold">24時間サポートチャット</span>
                </div>
                <button onclick="closeChat()" class="text-white hover:text-gray-200">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div id="chat-messages" class="h-64 overflow-y-auto p-4 space-y-3">
                <div class="flex items-start space-x-2">
                    <div class="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                        <i class="fas fa-robot text-green-500 text-xs"></i>
                    </div>
                    <div class="bg-gray-100 rounded-lg p-2 max-w-xs">
                        <p class="text-sm">こんにちは！何かお手伝いできることはありますか？</p>
                    </div>
                </div>
            </div>
            
            <div class="p-4 border-t">
                <div class="flex space-x-2">
                    <input id="chat-input" type="text" 
                           class="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm" 
                           placeholder="メッセージを入力...">
                    <button onclick="sendChatMessage()" 
                            class="bg-green-500 text-white px-3 py-2 rounded-lg hover:bg-green-600">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', chatWindow);
    
    // Enter キーで送信
    document.getElementById('chat-input').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendChatMessage();
        }
    });
}

function closeChat() {
    const chatWindow = document.getElementById('chat-window');
    if (chatWindow) chatWindow.remove();
}

function sendChatMessage() {
    const input = document.getElementById('chat-input');
    const message = input.value.trim();
    
    if (!message) return;
    
    const messagesContainer = document.getElementById('chat-messages');
    
    // ユーザーメッセージを追加
    const userMessageHTML = `
        <div class="flex items-start space-x-2 flex-row-reverse">
            <div class="w-6 h-6 bg-pink-100 rounded-full flex items-center justify-center">
                <i class="fas fa-user text-pink-500 text-xs"></i>
            </div>
            <div class="bg-pink-100 rounded-lg p-2 max-w-xs">
                <p class="text-sm">${message}</p>
            </div>
        </div>
    `;
    
    messagesContainer.insertAdjacentHTML('beforeend', userMessageHTML);
    input.value = '';
    
    // 自動返信（模擬）
    setTimeout(() => {
        const botResponse = getBotResponse(message);
        const botMessageHTML = `
            <div class="flex items-start space-x-2">
                <div class="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                    <i class="fas fa-robot text-green-500 text-xs"></i>
                </div>
                <div class="bg-gray-100 rounded-lg p-2 max-w-xs">
                    <p class="text-sm">${botResponse}</p>
                </div>
            </div>
        `;
        messagesContainer.insertAdjacentHTML('beforeend', botMessageHTML);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }, 1000);
    
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function getBotResponse(message) {
    const responses = [
        'ありがとうございます。詳しくお聞かせください。',
        'そのような状況は辛いですね。カウンセラーとのセッションで詳しく相談されることをお勧めします。',
        'お気持ちをお聞かせいただき、ありがとうございます。24時間以内にカウンセラーからご連絡いたします。',
        'その件について、専門のカウンセラーに相談されることをお勧めします。セッションの予約はいかがですか？'
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
}

// 瞑想機能
function startMeditation() {
    if (!window.authService?.requireAuth()) return;
    
    showNotification('瞑想ライブラリを開いています...', 'info');
    
    // 瞑想選択モーダル
    const meditationModal = `
        <div id="meditation-modal" class="fixed inset-0 bg-black bg-opacity-50 z-50">
            <div class="flex items-center justify-center min-h-screen px-4">
                <div class="bg-white rounded-2xl max-w-lg w-full p-8">
                    <div class="text-center mb-6">
                        <i class="fas fa-om text-purple-500 text-4xl mb-4"></i>
                        <h3 class="text-2xl font-bold text-gray-800 mb-2">瞑想を選択</h3>
                        <p class="text-gray-600">今日の気分に合った瞑想をお選びください</p>
                    </div>
                    
                    <div class="space-y-4">
                        <button onclick="playMeditation('anxiety')" 
                                class="w-full bg-purple-100 hover:bg-purple-200 p-4 rounded-lg text-left transition duration-300">
                            <div class="flex items-center justify-between">
                                <div>
                                    <h4 class="font-semibold text-gray-800">恋愛不安の緩和</h4>
                                    <p class="text-sm text-gray-600">15分 • 心配事を手放す</p>
                                </div>
                                <i class="fas fa-play-circle text-purple-500 text-2xl"></i>
                            </div>
                        </button>
                        
                        <button onclick="playMeditation('self-love')" 
                                class="w-full bg-purple-100 hover:bg-purple-200 p-4 rounded-lg text-left transition duration-300">
                            <div class="flex items-center justify-between">
                                <div>
                                    <h4 class="font-semibold text-gray-800">自己肯定感向上</h4>
                                    <p class="text-sm text-gray-600">20分 • 自分を愛する</p>
                                </div>
                                <i class="fas fa-play-circle text-purple-500 text-2xl"></i>
                            </div>
                        </button>
                        
                        <button onclick="playMeditation('communication')" 
                                class="w-full bg-purple-100 hover:bg-purple-200 p-4 rounded-lg text-left transition duration-300">
                            <div class="flex items-center justify-between">
                                <div>
                                    <h4 class="font-semibold text-gray-800">関係性改善</h4>
                                    <p class="text-sm text-gray-600">12分 • つながりを深める</p>
                                </div>
                                <i class="fas fa-play-circle text-purple-500 text-2xl"></i>
                            </div>
                        </button>
                    </div>
                    
                    <button onclick="closeMeditationModal()" 
                            class="w-full mt-6 bg-gray-500 text-white py-3 rounded-lg hover:bg-gray-600 transition duration-300">
                        閉じる
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', meditationModal);
}

function closeMeditationModal() {
    const modal = document.getElementById('meditation-modal');
    if (modal) modal.remove();
}

function playMeditation(type) {
    closeMeditationModal();
    
    const meditationData = {
        anxiety: {
            title: '恋愛不安の緩和',
            duration: 15,
            description: '心配事を手放し、安らぎを見つける瞑想'
        },
        'self-love': {
            title: '自己肯定感向上',
            duration: 20,
            description: '自分自身を愛し、受け入れる瞑想'
        },
        communication: {
            title: '関係性改善',
            duration: 12,
            description: 'パートナーとのつながりを深める瞑想'
        }
    };
    
    const meditation = meditationData[type];
    
    showNotification(`「${meditation.title}」を開始します（${meditation.duration}分）`, 'success');
    
    // 実際の実装では音声ファイルを再生
    // 瞑想プレーヤーのモーダルを表示
    createMeditationPlayer(meditation);
}

function createMeditationPlayer(meditation) {
    const playerHTML = `
        <div id="meditation-player" class="fixed inset-0 bg-black bg-opacity-75 z-50">
            <div class="flex items-center justify-center min-h-screen px-4">
                <div class="bg-white rounded-2xl max-w-md w-full p-8 text-center">
                    <i class="fas fa-om text-purple-500 text-6xl mb-6"></i>
                    <h3 class="text-2xl font-bold text-gray-800 mb-2">${meditation.title}</h3>
                    <p class="text-gray-600 mb-6">${meditation.description}</p>
                    
                    <div class="mb-6">
                        <div class="text-4xl font-bold text-purple-600 mb-2" id="meditation-timer">
                            ${meditation.duration}:00
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-2">
                            <div class="bg-purple-500 h-2 rounded-full transition-all duration-1000" 
                                 id="meditation-progress" style="width: 0%"></div>
                        </div>
                    </div>
                    
                    <div class="flex justify-center space-x-4">
                        <button onclick="pauseMeditation()" 
                                class="bg-purple-500 text-white p-3 rounded-full hover:bg-purple-600">
                            <i class="fas fa-pause"></i>
                        </button>
                        <button onclick="stopMeditation()" 
                                class="bg-red-500 text-white p-3 rounded-full hover:bg-red-600">
                            <i class="fas fa-stop"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', playerHTML);
    
    // タイマー開始
    startMeditationTimer(meditation.duration);
}

function startMeditationTimer(minutes) {
    let totalSeconds = minutes * 60;
    let currentSeconds = totalSeconds;
    
    window.meditationInterval = setInterval(() => {
        currentSeconds--;
        
        const minutes = Math.floor(currentSeconds / 60);
        const seconds = currentSeconds % 60;
        
        document.getElementById('meditation-timer').textContent = 
            `${minutes}:${seconds.toString().padStart(2, '0')}`;
        
        const progress = ((totalSeconds - currentSeconds) / totalSeconds) * 100;
        document.getElementById('meditation-progress').style.width = progress + '%';
        
        if (currentSeconds <= 0) {
            clearInterval(window.meditationInterval);
            showNotification('瞑想が完了しました！お疲れ様でした。', 'success');
            stopMeditation();
        }
    }, 1000);
}

function pauseMeditation() {
    if (window.meditationInterval) {
        clearInterval(window.meditationInterval);
        window.meditationInterval = null;
        showNotification('瞑想を一時停止しました', 'info');
    } else {
        // 再開機能は簡略化
        showNotification('瞑想を再開するには、もう一度開始してください', 'info');
    }
}

function stopMeditation() {
    if (window.meditationInterval) {
        clearInterval(window.meditationInterval);
        window.meditationInterval = null;
    }
    
    const player = document.getElementById('meditation-player');
    if (player) player.remove();
}

// ワークブックダウンロード
function downloadWorkbook() {
    if (!window.authService?.requireAuth()) return;
    
    showNotification('ワークブックをダウンロードしています...', 'info');
    
    // 模擬ダウンロード
    setTimeout(() => {
        showNotification('コミュニケーション改善ワークブックをダウンロードしました！', 'success');
    }, 2000);
    
    // 実際の実装では、PDFファイルのダウンロードリンクを生成
}

// 請求管理
function manageBilling() {
    if (!window.authService?.requireAuth()) return;
    
    showNotification('請求管理ページに移動しています...', 'info');
    
    // Stripeの顧客ポータルにリダイレクト（実装時）
    // window.location.href = stripeCustomerPortalUrl;
}

// サブスクリプション解約
function cancelSubscription() {
    if (!window.authService?.requireAuth()) return;
    
    const confirmCancel = confirm(
        'サブスクリプションを解約しますか？\n\n' +
        '解約後も現在の請求期間の終了まで（' + 
        document.getElementById('subscription-details').textContent + '）まで' +
        'サービスをご利用いただけます。'
    );
    
    if (confirmCancel) {
        showNotification('解約処理を開始しました。詳細は後ほどメールでお送りします。', 'success');
        
        // 実際の実装では、Stripe APIで解約処理
    }
}

// グローバル関数として登録
window.bookNewSession = bookNewSession;
window.bookEmergencySession = bookEmergencySession;
window.joinSession = joinSession;
window.rescheduleSession = rescheduleSession;
window.openChat = openChat;
window.closeChat = closeChat;
window.sendChatMessage = sendChatMessage;
window.startMeditation = startMeditation;
window.playMeditation = playMeditation;
window.pauseMeditation = pauseMeditation;
window.stopMeditation = stopMeditation;
window.downloadWorkbook = downloadWorkbook;
window.manageBilling = manageBilling;
window.cancelSubscription = cancelSubscription;

console.log('Dashboard functions loaded');