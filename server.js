const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
const admin = require('firebase-admin');

// Firebase Admin SDK初期化
if (!admin.apps.length) {
    // 本番環境では環境変数からservice accountを読み込み
    // 開発環境では簡単な設定を使用
    try {
        admin.initializeApp({
            credential: admin.credential.applicationDefault(),
            databaseURL: process.env.FIREBASE_DATABASE_URL
        });
    } catch (error) {
        console.log('Firebase Admin initialization skipped for development');
    }
}

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// 静的ファイル提供
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.get('/counselor-admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'counselor-admin.html'));
});

// ============================================
// Chat API Routes
// ============================================

// チャットルーム管理
const chatRooms = new Map();
const activeUsers = new Map();

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    
    // ユーザー認証とルーム参加
    socket.on('join-chat', (data) => {
        const { userId, userName, userType } = data; // userType: 'user' or 'counselor'
        
        socket.userId = userId;
        socket.userName = userName;
        socket.userType = userType;
        
        activeUsers.set(userId, {
            socketId: socket.id,
            userName,
            userType,
            joinedAt: new Date()
        });
        
        // ユーザーのチャットルームに参加
        const roomId = userType === 'counselor' ? 'counselor-room' : `user-${userId}`;
        socket.join(roomId);
        
        console.log(`${userName} joined chat as ${userType}`);
        
        // カウンセラーの場合、アクティブユーザーリストを送信
        if (userType === 'counselor') {
            socket.emit('active-users', Array.from(activeUsers.values()).filter(u => u.userType === 'user'));
        }
        
        // 過去のメッセージを送信
        const messages = getChatHistory(roomId);
        socket.emit('chat-history', messages);
    });
    
    // メッセージ送信
    socket.on('send-message', (data) => {
        const { message, targetUserId } = data;
        const senderId = socket.userId;
        const senderName = socket.userName;
        const senderType = socket.userType;
        
        const messageData = {
            id: Date.now().toString(),
            senderId,
            senderName,
            senderType,
            message,
            timestamp: new Date(),
            targetUserId
        };
        
        // メッセージを保存
        saveChatMessage(messageData);
        
        // メッセージを送信
        if (senderType === 'counselor' && targetUserId) {
            // カウンセラーから特定のユーザーへ
            const targetUser = activeUsers.get(targetUserId);
            if (targetUser) {
                io.to(targetUser.socketId).emit('new-message', messageData);
            }
            socket.emit('message-sent', messageData);
        } else if (senderType === 'user') {
            // ユーザーからカウンセラーへ
            socket.to('counselor-room').emit('new-message', messageData);
            socket.emit('message-sent', messageData);
        }
    });
    
    // 切断処理
    socket.on('disconnect', () => {
        if (socket.userId) {
            activeUsers.delete(socket.userId);
            console.log(`${socket.userName} disconnected`);
            
            // カウンセラーにユーザーリスト更新を送信
            socket.to('counselor-room').emit('active-users', 
                Array.from(activeUsers.values()).filter(u => u.userType === 'user'));
        }
    });
});

// チャット履歴取得
function getChatHistory(roomId) {
    if (!chatRooms.has(roomId)) {
        chatRooms.set(roomId, []);
    }
    return chatRooms.get(roomId).slice(-50); // 最新50件
}

// チャットメッセージ保存
function saveChatMessage(messageData) {
    const roomId = messageData.senderType === 'counselor' 
        ? `user-${messageData.targetUserId}` 
        : `user-${messageData.senderId}`;
    
    if (!chatRooms.has(roomId)) {
        chatRooms.set(roomId, []);
    }
    
    chatRooms.get(roomId).push(messageData);
    
    // 最大100件まで保持
    if (chatRooms.get(roomId).length > 100) {
        chatRooms.get(roomId).shift();
    }
}

// ============================================
// Booking API Routes
// ============================================

// セッション予約データ（本番環境ではデータベースを使用）
const sessions = new Map();
const counselors = new Map();

// カウンセラー初期データ
counselors.set('counselor-1', {
    id: 'counselor-1',
    name: '佐藤 花子',
    specialties: ['恋愛コミュニケーション', '関係性改善'],
    rating: 4.8,
    experience: '5年',
    availability: {
        monday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
        tuesday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
        wednesday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
        thursday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'],
        friday: ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']
    }
});

counselors.set('counselor-2', {
    id: 'counselor-2',
    name: '田中 太郎',
    specialties: ['恋愛不安', '自己肯定感'],
    rating: 4.9,
    experience: '3年',
    availability: {
        monday: ['10:00', '11:00', '13:00', '14:00', '15:00'],
        tuesday: ['10:00', '11:00', '13:00', '14:00', '15:00'],
        wednesday: ['10:00', '11:00', '13:00', '14:00', '15:00'],
        thursday: ['10:00', '11:00', '13:00', '14:00', '15:00'],
        friday: ['10:00', '11:00', '13:00', '14:00', '15:00']
    }
});

// カウンセラー一覧取得
app.get('/api/counselors', (req, res) => {
    const counselorList = Array.from(counselors.values());
    res.json(counselorList);
});

// 利用可能な時間枠取得
app.get('/api/counselors/:counselorId/availability', (req, res) => {
    const { counselorId } = req.params;
    const { date } = req.query;
    
    const counselor = counselors.get(counselorId);
    if (!counselor) {
        return res.status(404).json({ error: 'Counselor not found' });
    }
    
    const dayOfWeek = new Date(date).toLocaleDateString('en-US', { weekday: 'lowercase' });
    const availableSlots = counselor.availability[dayOfWeek] || [];
    
    // 既に予約済みの時間を除外
    const bookedSlots = Array.from(sessions.values())
        .filter(session => session.counselorId === counselorId && session.date === date)
        .map(session => session.time);
    
    const freeSlots = availableSlots.filter(slot => !bookedSlots.includes(slot));
    
    res.json({ availableSlots: freeSlots });
});

// セッション予約
app.post('/api/sessions/book', (req, res) => {
    const { userId, counselorId, date, time, topic } = req.body;
    
    // バリデーション
    if (!userId || !counselorId || !date || !time) {
        return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const counselor = counselors.get(counselorId);
    if (!counselor) {
        return res.status(404).json({ error: 'Counselor not found' });
    }
    
    // 既に予約済みかチェック
    const existingSession = Array.from(sessions.values())
        .find(session => session.counselorId === counselorId && session.date === date && session.time === time);
    
    if (existingSession) {
        return res.status(409).json({ error: 'Time slot already booked' });
    }
    
    // セッション作成
    const sessionId = `session-${Date.now()}`;
    const session = {
        id: sessionId,
        userId,
        counselorId,
        counselorName: counselor.name,
        date,
        time,
        topic: topic || '恋愛相談',
        status: 'scheduled',
        createdAt: new Date(),
        duration: 50 // 分
    };
    
    sessions.set(sessionId, session);
    
    res.json({ success: true, session });
});

// ユーザーのセッション一覧取得
app.get('/api/sessions/user/:userId', (req, res) => {
    const { userId } = req.params;
    
    const userSessions = Array.from(sessions.values())
        .filter(session => session.userId === userId)
        .sort((a, b) => new Date(a.date + ' ' + a.time) - new Date(b.date + ' ' + b.time));
    
    res.json(userSessions);
});

// カウンセラーのセッション一覧取得
app.get('/api/sessions/counselor/:counselorId', (req, res) => {
    const { counselorId } = req.params;
    
    const counselorSessions = Array.from(sessions.values())
        .filter(session => session.counselorId === counselorId)
        .sort((a, b) => new Date(a.date + ' ' + a.time) - new Date(b.date + ' ' + b.time));
    
    res.json(counselorSessions);
});

// セッションキャンセル
app.post('/api/sessions/:sessionId/cancel', (req, res) => {
    const { sessionId } = req.params;
    const session = sessions.get(sessionId);
    
    if (!session) {
        return res.status(404).json({ error: 'Session not found' });
    }
    
    session.status = 'cancelled';
    session.cancelledAt = new Date();
    
    res.json({ success: true, session });
});

// ============================================
// Meditation API Routes
// ============================================

// 瞑想コンテンツ
const meditationContent = [
    {
        id: 'anxiety-relief',
        title: '恋愛不安の緩和',
        description: '恋愛における不安感を軽減し、心を落ち着かせる瞑想',
        duration: 15,
        level: 'beginner',
        category: 'anxiety',
        audioUrl: '/audio/anxiety-relief.mp3', // 実際の音声ファイルは未実装
        transcript: '深く息を吸って... ゆっくりと吐き出してください...',
        tags: ['不安軽減', 'リラックス', '初級']
    },
    {
        id: 'self-love',
        title: '自己肯定感向上',
        description: '自分を受け入れ、愛することを学ぶ瞑想プログラム',
        duration: 20,
        level: 'intermediate',
        category: 'self-esteem',
        audioUrl: '/audio/self-love.mp3',
        transcript: 'あなたはありのままで価値ある存在です...',
        tags: ['自己受容', '自信向上', '中級']
    },
    {
        id: 'communication',
        title: '関係性改善',
        description: 'パートナーとのコミュニケーション向上を促す瞑想',
        duration: 12,
        level: 'beginner',
        category: 'relationship',
        audioUrl: '/audio/communication.mp3',
        transcript: '相手の立場に立って考えてみましょう...',
        tags: ['コミュニケーション', '共感', '初級']
    }
];

// 瞑想コンテンツ一覧取得
app.get('/api/meditation/content', (req, res) => {
    const { category, level } = req.query;
    
    let filteredContent = [...meditationContent];
    
    if (category) {
        filteredContent = filteredContent.filter(item => item.category === category);
    }
    
    if (level) {
        filteredContent = filteredContent.filter(item => item.level === level);
    }
    
    res.json(filteredContent);
});

// 特定の瞑想コンテンツ取得
app.get('/api/meditation/content/:id', (req, res) => {
    const { id } = req.params;
    const content = meditationContent.find(item => item.id === id);
    
    if (!content) {
        return res.status(404).json({ error: 'Content not found' });
    }
    
    res.json(content);
});

// ユーザーの瞑想履歴記録
app.post('/api/meditation/record', (req, res) => {
    const { userId, contentId, duration, completed } = req.body;
    
    // 実際の実装ではデータベースに保存
    const record = {
        userId,
        contentId,
        duration,
        completed,
        recordedAt: new Date()
    };
    
    console.log('Meditation recorded:', record);
    
    res.json({ success: true, record });
});

// ============================================
// Notification API Routes
// ============================================

// 通知履歴（本番環境ではデータベースを使用）
const notifications = new Map();

// 通知送信
app.post('/api/notifications/send', (req, res) => {
    const { userId, type, title, message, data } = req.body;
    
    const notification = {
        id: `notif-${Date.now()}`,
        userId,
        type, // 'session-reminder', 'chat-message', 'system', etc.
        title,
        message,
        data: data || {},
        read: false,
        createdAt: new Date()
    };
    
    if (!notifications.has(userId)) {
        notifications.set(userId, []);
    }
    
    notifications.get(userId).push(notification);
    
    // Socket.ioでリアルタイム通知
    const user = activeUsers.get(userId);
    if (user) {
        io.to(user.socketId).emit('new-notification', notification);
    }
    
    res.json({ success: true, notification });
});

// ユーザーの通知一覧取得
app.get('/api/notifications/user/:userId', (req, res) => {
    const { userId } = req.params;
    const userNotifications = notifications.get(userId) || [];
    
    // 新しい順にソート
    const sortedNotifications = userNotifications.sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
    );
    
    res.json(sortedNotifications);
});

// 通知既読マーク
app.post('/api/notifications/:notificationId/read', (req, res) => {
    const { notificationId } = req.params;
    let found = false;
    
    for (const userNotifications of notifications.values()) {
        const notification = userNotifications.find(n => n.id === notificationId);
        if (notification) {
            notification.read = true;
            found = true;
            break;
        }
    }
    
    if (found) {
        res.json({ success: true });
    } else {
        res.status(404).json({ error: 'Notification not found' });
    }
});

// ============================================
// Health Check
// ============================================

app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date(),
        services: {
            chat: 'active',
            booking: 'active',
            meditation: 'active',
            notifications: 'active'
        }
    });
});

// 404 ハンドラー
app.use((req, res) => {
    if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API endpoint not found' });
    } else {
        res.sendFile(path.join(__dirname, 'index.html'));
    }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`LoveCare Server running on port ${PORT}`);
    console.log(`Available services:`);
    console.log(`- Web: http://localhost:${PORT}`);
    console.log(`- API: http://localhost:${PORT}/api/health`);
    console.log(`- WebSocket: ws://localhost:${PORT}`);
});

module.exports = app;