# LoveCare サブスクリプション管理システム設計書

## 🏗️ システムアーキテクチャ

### 1. 決済管理層 (Payment Layer)

#### Stripe統合例
```javascript
// Stripe Subscription作成
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

async function createSubscription(customerId, priceId, trialDays = 7) {
    const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ price: priceId }], // 月額4,800円のPrice ID
        trial_period_days: trialDays,
        payment_behavior: 'default_incomplete',
        payment_settings: { save_default_payment_method: 'on_subscription' },
        expand: ['latest_invoice.payment_intent'],
    });
    
    return subscription;
}

// Webhookハンドリング
app.post('/webhook/stripe', (req, res) => {
    const event = stripe.webhooks.constructEvent(
        req.body,
        req.headers['stripe-signature'],
        process.env.STRIPE_WEBHOOK_SECRET
    );
    
    switch (event.type) {
        case 'customer.subscription.created':
            handleSubscriptionCreated(event.data.object);
            break;
        case 'customer.subscription.updated':
            handleSubscriptionUpdated(event.data.object);
            break;
        case 'invoice.payment_succeeded':
            handlePaymentSucceeded(event.data.object);
            break;
        case 'invoice.payment_failed':
            handlePaymentFailed(event.data.object);
            break;
    }
    
    res.json({received: true});
});
```

### 2. ユーザー管理システム

#### データベース設計 (Firebase Firestore)

```javascript
// Users Collection
users/{userId} = {
    email: "user@example.com",
    displayName: "田中太郎",
    phone: "090-1234-5678",
    createdAt: timestamp,
    updatedAt: timestamp,
    profile: {
        age: 28,
        gender: "male",
        relationshipStatus: "single",
        concerns: ["communication", "dating"]
    }
}

// Subscriptions Collection
subscriptions/{subscriptionId} = {
    userId: "user123",
    stripeSubscriptionId: "sub_1234567890",
    status: "active", // active, canceled, past_due, trialing
    currentPeriodStart: timestamp,
    currentPeriodEnd: timestamp,
    trialEnd: timestamp,
    planId: "monthly_4800",
    createdAt: timestamp,
    canceledAt: null,
    pausedAt: null
}

// Counseling Sessions Collection
sessions/{sessionId} = {
    userId: "user123",
    counselorId: "counselor456",
    scheduledAt: timestamp,
    duration: 50, // minutes
    status: "scheduled", // scheduled, completed, canceled, no_show
    meetingLink: "https://zoom.us/j/123456789",
    notes: "カウンセラー用メモ（非公開）",
    feedback: {
        rating: 5,
        comment: "とても良いセッションでした"
    }
}

// Chat Messages Collection
chatMessages/{messageId} = {
    userId: "user123",
    counselorId: "counselor456", // nullの場合はAIまたはサポート
    message: "パートナーとの関係で悩んでいます",
    timestamp: timestamp,
    type: "user", // user, counselor, system
    isRead: false,
    threadId: "thread123"
}

// Meditation Content Collection
meditationContent/{contentId} = {
    title: "恋愛の不安を和らげる瞑想",
    description: "パートナーシップの悩みに効果的な...",
    audioUrl: "https://storage.googleapis.com/meditation1.mp3",
    duration: 15, // minutes
    category: "relationship", // relationship, self_love, communication
    difficulty: "beginner", // beginner, intermediate, advanced
    tags: ["anxiety", "relationship", "healing"],
    listenCount: 1250,
    rating: 4.8
}
```

### 3. カウンセラー管理システム

```javascript
// Counselors Collection
counselors/{counselorId} = {
    profile: {
        name: "佐藤花子",
        title: "恋愛心理カウンセラー",
        qualifications: [
            "臨床心理士",
            "恋愛心理学修士",
            "NLP認定プラクティショナー"
        ],
        experience: "恋愛カウンセリング歴8年",
        specialties: ["恋愛依存", "コミュニケーション", "自己肯定感"],
        bio: "恋愛関係の悩みを専門とし...",
        photoUrl: "https://...",
        rating: 4.9,
        reviewCount: 156
    },
    availability: {
        timezone: "Asia/Tokyo",
        weeklySchedule: {
            monday: [
                { start: "09:00", end: "12:00" },
                { start: "14:00", end: "18:00" }
            ],
            tuesday: [...],
            // ...
        },
        exceptions: [
            { date: "2024-01-15", available: false, reason: "研修" }
        ]
    },
    compensation: {
        sessionRate: 2400, // 4800円の50%
        paymentSchedule: "monthly",
        bankAccount: "encrypted_bank_info"
    },
    performance: {
        totalSessions: 450,
        completionRate: 96.5,
        averageRating: 4.9,
        responseTime: 2.5 // hours average
    }
}

// Session Assignments
sessionAssignments/{assignmentId} = {
    userId: "user123",
    counselorId: "counselor456",
    sessionId: "session789",
    assignedAt: timestamp,
    matchingScore: 8.5, // AIによる適合度スコア
    reason: "コミュニケーション専門性が高いため"
}
```

### 4. 予約システム

```javascript
// カウンセラーとのマッチング & 予約システム
class BookingSystem {
    async findAvailableCounselors(userId, preferredDateTime) {
        // 1. ユーザーの過去のセッション履歴を確認
        const userHistory = await getUserSessionHistory(userId);
        
        // 2. 利用可能なカウンセラーを取得
        const availableCounselors = await getCounselorsAvailability(preferredDateTime);
        
        // 3. AIマッチングスコア計算
        const matchedCounselors = availableCounselors.map(counselor => ({
            ...counselor,
            matchingScore: calculateMatchingScore(userHistory, counselor)
        })).sort((a, b) => b.matchingScore - a.matchingScore);
        
        return matchedCounselors;
    }
    
    async bookSession(userId, counselorId, dateTime) {
        const session = await db.collection('sessions').add({
            userId,
            counselorId,
            scheduledAt: dateTime,
            status: 'scheduled',
            meetingLink: await generateZoomMeeting(dateTime),
            createdAt: new Date()
        });
        
        // 通知送信
        await sendConfirmationEmail(userId, session.id);
        await sendCounselorNotification(counselorId, session.id);
        
        return session;
    }
}
```

### 5. チャットサポートシステム

```javascript
// Real-time Chat System (Firebase + Socket.io)
class ChatSystem {
    constructor() {
        this.io = require('socket.io')(server);
        this.setupSocketHandlers();
    }
    
    setupSocketHandlers() {
        this.io.on('connection', (socket) => {
            socket.on('join-room', async (data) => {
                const { userId, threadId } = data;
                
                // ユーザー認証確認
                const user = await authenticateUser(socket.handshake.auth.token);
                if (!user || user.subscription?.status !== 'active') {
                    socket.emit('error', { message: 'アクセス権限がありません' });
                    return;
                }
                
                socket.join(`chat-${threadId}`);
                
                // 未読メッセージを取得
                const unreadMessages = await getUnreadMessages(threadId, userId);
                socket.emit('unread-messages', unreadMessages);
            });
            
            socket.on('send-message', async (data) => {
                const { threadId, message, userId } = data;
                
                // メッセージ保存
                const messageDoc = await db.collection('chatMessages').add({
                    threadId,
                    userId,
                    message,
                    timestamp: new Date(),
                    type: 'user',
                    isRead: false
                });
                
                // リアルタイム配信
                this.io.to(`chat-${threadId}`).emit('new-message', {
                    id: messageDoc.id,
                    ...data,
                    timestamp: new Date()
                });
                
                // カウンセラーに通知
                await notifyCounselorNewMessage(threadId, message);
            });
        });
    }
}
```

### 6. 課金管理・売上分析

```javascript
// Revenue Analytics
class RevenueAnalytics {
    async getMonthlyRevenue(year, month) {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);
        
        const payments = await db.collection('payments')
            .where('createdAt', '>=', startDate)
            .where('createdAt', '<=', endDate)
            .where('status', '==', 'succeeded')
            .get();
        
        const revenue = payments.docs.reduce((total, doc) => {
            return total + doc.data().amount;
        }, 0);
        
        return {
            revenue,
            subscriptionCount: await getActiveSubscriptionCount(),
            churnRate: await calculateChurnRate(month, year),
            newSignups: await getNewSignupsCount(month, year)
        };
    }
    
    async calculateCounselorPayments(counselorId, month, year) {
        const sessions = await db.collection('sessions')
            .where('counselorId', '==', counselorId)
            .where('status', '==', 'completed')
            .where('completedAt', '>=', new Date(year, month - 1, 1))
            .where('completedAt', '<=', new Date(year, month, 0))
            .get();
        
        const totalSessions = sessions.size;
        const paymentPerSession = 2400; // 4800円の50%
        const totalPayment = totalSessions * paymentPerSession;
        
        return {
            counselorId,
            sessions: totalSessions,
            totalPayment,
            month,
            year
        };
    }
}
```

### 7. 自動化システム

```javascript
// Automation Scripts
class SubscriptionAutomation {
    
    // 毎日実行: 無料体験終了チェック
    async checkTrialEndingSoon() {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const endingTrials = await db.collection('subscriptions')
            .where('status', '==', 'trialing')
            .where('trialEnd', '<=', tomorrow)
            .get();
        
        for (const doc of endingTrials.docs) {
            const subscription = doc.data();
            await sendTrialEndingEmail(subscription.userId);
        }
    }
    
    // 毎週実行: セッション予約リマインダー
    async sendSessionReminders() {
        const nextWeek = new Date();
        nextWeek.setDate(nextWeek.getDate() + 7);
        
        const upcomingSessions = await db.collection('sessions')
            .where('status', '==', 'scheduled')
            .where('scheduledAt', '<=', nextWeek)
            .get();
        
        for (const doc of upcomingSessions.docs) {
            const session = doc.data();
            await sendSessionReminder(session.userId, session);
        }
    }
    
    // 月次実行: カウンセラー報酬計算
    async calculateMonthlyPayouts() {
        const counselors = await db.collection('counselors').get();
        
        for (const counselorDoc of counselors.docs) {
            const payment = await this.calculateCounselorPayments(
                counselorDoc.id,
                new Date().getMonth() + 1,
                new Date().getFullYear()
            );
            
            await createPayoutRequest(payment);
        }
    }
}
```

## 🛠️ 実装フェーズ

### Phase 1: MVP (最小機能製品) - 1-2ヶ月
- [ ] Stripe決済統合
- [ ] Firebase認証・基本DB
- [ ] 簡単な予約システム
- [ ] Zoom統合
- [ ] 基本的なメール通知

### Phase 2: 本格運用 - 3-4ヶ月
- [ ] リアルタイムチャット
- [ ] AI マッチングシステム
- [ ] 詳細な分析ダッシュボード
- [ ] カウンセラー管理パネル
- [ ] 瞑想コンテンツ管理

### Phase 3: スケール対応 - 5-6ヶ月
- [ ] モバイルアプリ
- [ ] 高度なAI機能
- [ ] 多言語対応
- [ ] エンタープライズ機能

## 💰 運用コスト見積もり

### 月間200ユーザーの場合:
- **Stripe手数料**: 96万円 × 3.6% = 約34,560円
- **Firebase**: 約5,000円
- **Zoom Pro**: 約2,000円
- **メール送信**: 約1,000円
- **サーバー**: 約10,000円
- **合計**: 約52,560円 (売上の5.5%)

### 売上分析:
- **総売上**: 96万円
- **決済手数料**: -34,560円
- **インフラ**: -18,000円
- **カウンセラー報酬**: -48万円 (50%)
- **純利益**: 約427,440円 (44.5%)

## 🔒 セキュリティ・コンプライアンス

### データ保護:
- **暗号化**: 全データのエンドツーエンド暗号化
- **プライバシー**: 個人情報保護法遵守
- **バックアップ**: 自動バックアップ・災害復旧
- **監査ログ**: 全アクションの記録

### 医療機密:
- **カウンセリング記録**: 厳格なアクセス制御
- **録画データ**: 暗号化保存・期限管理
- **メッセージ**: エンドツーエンド暗号化

この設計書に基づいて段階的に実装していけば、スケーラブルで収益性の高いサブスクリプションサービスを構築できます。