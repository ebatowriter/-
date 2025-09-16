# LoveCare サブスク実装ガイド

## 🎯 Phase別実装戦略

### 📊 Phase 1: 即座開始 (1-2週間) - Stripe + Memberstack

#### Step 1: Stripe設定
```bash
# 1. Stripアカウント作成
# https://dashboard.stripe.com/register

# 2. 商品・価格作成
月額プラン: ¥4,800
無料体験: 7日間
決済方法: クレジットカード、デビットカード
```

#### Step 2: Memberstack統合
```html
<!-- 既存のindex.htmlに追加 -->
<script src="https://api.memberstack.io/static/memberstack.js" 
        data-memberstack-id="YOUR_MEMBERSTACK_ID"></script>

<!-- サインアップボタンを変更 -->
<button data-ms-action="signup" data-ms-plan="pln_lovecare-monthly-4800">
    無料体験を始める
</button>

<!-- ログインボタンを追加 -->
<button data-ms-action="login">
    ログイン
</button>

<!-- 会員限定コンテンツ -->
<div data-ms-content="members">
    <h3>会員限定エリア</h3>
    <p>カウンセラー予約、チャット、瞑想コンテンツ</p>
</div>
```

#### Step 3: 会員ページ作成
```html
<!-- member-dashboard.html -->
<!DOCTYPE html>
<html lang="ja">
<head>
    <meta charset="UTF-8">
    <title>LoveCare 会員ダッシュボード</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="https://api.memberstack.io/static/memberstack.js" 
            data-memberstack-id="YOUR_MEMBERSTACK_ID"></script>
</head>
<body>
    <div data-ms-content="members">
        <div class="container mx-auto px-4 py-8">
            <h1 class="text-3xl font-bold mb-8">会員ダッシュボード</h1>
            
            <!-- サブスクリプション状態 -->
            <div class="bg-white p-6 rounded-lg shadow mb-8">
                <h2 class="text-xl font-semibold mb-4">契約状況</h2>
                <div data-ms-member="plan-name" class="text-green-600 font-semibold"></div>
                <div data-ms-member="status" class="text-sm text-gray-600"></div>
                <button data-ms-action="manage-billing" 
                        class="mt-4 bg-blue-500 text-white px-4 py-2 rounded">
                    請求設定を管理
                </button>
            </div>
            
            <!-- カウンセリング予約 -->
            <div class="bg-white p-6 rounded-lg shadow mb-8">
                <h2 class="text-xl font-semibold mb-4">カウンセリング予約</h2>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="border p-4 rounded">
                        <h3 class="font-semibold">次回予約</h3>
                        <p class="text-gray-600">2024年1月20日 14:00</p>
                        <p class="text-sm text-gray-500">カウンセラー: 佐藤花子</p>
                    </div>
                    <div class="border p-4 rounded">
                        <h3 class="font-semibold">新規予約</h3>
                        <button class="bg-pink-500 text-white px-4 py-2 rounded mt-2">
                            予約する
                        </button>
                    </div>
                </div>
            </div>
            
            <!-- 24時間チャット -->
            <div class="bg-white p-6 rounded-lg shadow mb-8">
                <h2 class="text-xl font-semibold mb-4">24時間チャットサポート</h2>
                <div class="border-2 border-dashed border-gray-300 p-8 text-center">
                    <p class="text-gray-600 mb-4">チャット機能は開発中です</p>
                    <button class="bg-green-500 text-white px-4 py-2 rounded">
                        チャットを開始
                    </button>
                </div>
            </div>
            
            <!-- 瞑想コンテンツ -->
            <div class="bg-white p-6 rounded-lg shadow">
                <h2 class="text-xl font-semibold mb-4">瞑想・マインドフルネス</h2>
                <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div class="border p-4 rounded">
                        <h3 class="font-semibold">恋愛不安の瞑想</h3>
                        <p class="text-sm text-gray-600">15分</p>
                        <button class="bg-purple-500 text-white px-3 py-1 rounded mt-2 text-sm">
                            再生
                        </button>
                    </div>
                    <div class="border p-4 rounded">
                        <h3 class="font-semibold">自己肯定感の向上</h3>
                        <p class="text-sm text-gray-600">20分</p>
                        <button class="bg-purple-500 text-white px-3 py-1 rounded mt-2 text-sm">
                            再生
                        </button>
                    </div>
                    <div class="border p-4 rounded">
                        <h3 class="font-semibold">コミュニケーション改善</h3>
                        <p class="text-sm text-gray-600">12分</p>
                        <button class="bg-purple-500 text-white px-3 py-1 rounded mt-2 text-sm">
                            再生
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
    
    <!-- ログアウト -->
    <div class="fixed bottom-4 right-4">
        <button data-ms-action="logout" 
                class="bg-red-500 text-white px-4 py-2 rounded shadow-lg">
            ログアウト
        </button>
    </div>
</body>
</html>
```

### 📱 Phase 2: 本格システム (2-8週間) - Supabase + Next.js

#### Step 1: Supabase プロジェクト設定
```sql
-- データベーステーブル作成

-- ユーザープロフィール
CREATE TABLE user_profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    display_name TEXT,
    phone TEXT,
    age INTEGER,
    gender TEXT,
    relationship_status TEXT,
    concerns TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- サブスクリプション
CREATE TABLE subscriptions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES user_profiles(id),
    stripe_subscription_id TEXT UNIQUE,
    status TEXT NOT NULL, -- active, canceled, past_due, trialing
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    trial_end TIMESTAMPTZ,
    plan_id TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    canceled_at TIMESTAMPTZ,
    paused_at TIMESTAMPTZ
);

-- カウンセラー
CREATE TABLE counselors (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    title TEXT,
    qualifications TEXT[],
    specialties TEXT[],
    bio TEXT,
    photo_url TEXT,
    rating DECIMAL(3,2),
    review_count INTEGER DEFAULT 0,
    hourly_rate INTEGER, -- セッション単価
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- カウンセリングセッション
CREATE TABLE counseling_sessions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES user_profiles(id),
    counselor_id UUID REFERENCES counselors(id),
    scheduled_at TIMESTAMPTZ NOT NULL,
    duration INTEGER DEFAULT 50, -- minutes
    status TEXT DEFAULT 'scheduled', -- scheduled, completed, canceled, no_show
    meeting_link TEXT,
    notes TEXT, -- カウンセラー用
    feedback_rating INTEGER CHECK (feedback_rating >= 1 AND feedback_rating <= 5),
    feedback_comment TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- チャットメッセージ
CREATE TABLE chat_messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES user_profiles(id),
    counselor_id UUID REFERENCES counselors(id),
    thread_id UUID NOT NULL,
    message TEXT NOT NULL,
    message_type TEXT DEFAULT 'user', -- user, counselor, system
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 瞑想コンテンツ
CREATE TABLE meditation_content (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    audio_url TEXT NOT NULL,
    duration INTEGER, -- minutes
    category TEXT, -- relationship, self_love, communication
    difficulty TEXT, -- beginner, intermediate, advanced
    tags TEXT[],
    listen_count INTEGER DEFAULT 0,
    rating DECIMAL(3,2),
    is_premium BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 支払い履歴
CREATE TABLE payments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES user_profiles(id),
    subscription_id UUID REFERENCES subscriptions(id),
    stripe_payment_intent_id TEXT,
    amount INTEGER, -- 円 (4800)
    currency TEXT DEFAULT 'jpy',
    status TEXT, -- succeeded, failed, pending
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### Step 2: Next.js アプリケーション構築
```bash
# プロジェクト作成
npx create-next-app@latest lovecare-app --typescript --tailwind --eslint

cd lovecare-app

# 必要なパッケージインストール
npm install @supabase/supabase-js @supabase/auth-helpers-nextjs
npm install stripe @stripe/stripe-js
npm install @headlessui/react @heroicons/react
npm install date-fns uuid
```

#### Step 3: 認証設定
```typescript
// lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// types/database.ts
export interface UserProfile {
  id: string
  display_name: string | null
  phone: string | null
  age: number | null
  gender: string | null
  relationship_status: string | null
  concerns: string[]
  created_at: string
  updated_at: string
}

export interface Subscription {
  id: string
  user_id: string
  stripe_subscription_id: string
  status: 'active' | 'canceled' | 'past_due' | 'trialing'
  current_period_start: string
  current_period_end: string
  trial_end: string | null
  plan_id: string
  created_at: string
  canceled_at: string | null
  paused_at: string | null
}
```

#### Step 4: サブスク管理API
```typescript
// pages/api/webhooks/stripe.ts
import { NextApiRequest, NextApiResponse } from 'next'
import Stripe from 'stripe'
import { supabase } from '../../../lib/supabase'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).end('Method Not Allowed')
    return
  }

  const sig = req.headers['stripe-signature']!
  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret)
  } catch (err) {
    console.log(`Webhook signature verification failed.`, err)
    return res.status(400).send(`Webhook Error: ${err}`)
  }

  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
      const subscription = event.data.object as Stripe.Subscription
      await handleSubscriptionChange(subscription)
      break
      
    case 'invoice.payment_succeeded':
      const invoice = event.data.object as Stripe.Invoice
      await handlePaymentSucceeded(invoice)
      break
      
    case 'invoice.payment_failed':
      const failedInvoice = event.data.object as Stripe.Invoice
      await handlePaymentFailed(failedInvoice)
      break
      
    default:
      console.log(`Unhandled event type ${event.type}`)
  }

  res.json({ received: true })
}

async function handleSubscriptionChange(subscription: Stripe.Subscription) {
  const { error } = await supabase
    .from('subscriptions')
    .upsert({
      stripe_subscription_id: subscription.id,
      status: subscription.status,
      current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
      trial_end: subscription.trial_end ? 
        new Date(subscription.trial_end * 1000).toISOString() : null,
    })
    
  if (error) {
    console.error('Subscription update error:', error)
  }
}
```

### 🛡️ セキュリティ実装

```typescript
// middleware.ts - 認証ガード
import { createMiddlewareClient } from '@supabase/auth-helpers-nextjs'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function middleware(req: NextRequest) {
  const res = NextResponse.next()
  const supabase = createMiddlewareClient({ req, res })

  const {
    data: { session },
  } = await supabase.auth.getSession()

  // 会員限定ページの保護
  if (req.nextUrl.pathname.startsWith('/dashboard')) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', req.url))
    }
    
    // サブスクリプション状態確認
    const { data: subscription } = await supabase
      .from('subscriptions')
      .select('status')
      .eq('user_id', session.user.id)
      .single()
    
    if (!subscription || subscription.status !== 'active') {
      return NextResponse.redirect(new URL('/subscribe', req.url))
    }
  }

  return res
}

export const config = {
  matcher: ['/dashboard/:path*']
}
```

## 🎯 運用管理ツール

### 1. 管理ダッシュボード (Admin Panel)
```typescript
// pages/admin/dashboard.tsx
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

interface AdminStats {
  totalUsers: number
  activeSubscriptions: number
  monthlyRevenue: number
  churnRate: number
  totalSessions: number
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [recentSignups, setRecentSignups] = useState([])
  
  useEffect(() => {
    loadDashboardData()
  }, [])
  
  const loadDashboardData = async () => {
    // KPI取得
    const { data: subscriptions } = await supabase
      .from('subscriptions')
      .select('*')
    
    const activeCount = subscriptions?.filter(s => s.status === 'active').length || 0
    const monthlyRevenue = activeCount * 4800
    
    setStats({
      totalUsers: subscriptions?.length || 0,
      activeSubscriptions: activeCount,
      monthlyRevenue,
      churnRate: 5.2, // 計算ロジックを実装
      totalSessions: 0 // 計算ロジックを実装
    })
  }
  
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">LoveCare 管理ダッシュボード</h1>
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">総ユーザー数</h3>
          <p className="text-2xl font-bold text-blue-600">{stats?.totalUsers}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">有効サブスク</h3>
          <p className="text-2xl font-bold text-green-600">{stats?.activeSubscriptions}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">月間売上</h3>
          <p className="text-2xl font-bold text-purple-600">
            ¥{stats?.monthlyRevenue.toLocaleString()}
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">解約率</h3>
          <p className="text-2xl font-bold text-red-600">{stats?.churnRate}%</p>
        </div>
      </div>
      
      {/* 管理機能 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* ユーザー管理 */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">ユーザー管理</h2>
          <div className="space-y-2">
            <button className="w-full bg-blue-500 text-white p-3 rounded text-left">
              新規サインアップ確認
            </button>
            <button className="w-full bg-yellow-500 text-white p-3 rounded text-left">
              サブスク状態確認
            </button>
            <button className="w-full bg-red-500 text-white p-3 rounded text-left">
              解約リクエスト処理
            </button>
          </div>
        </div>
        
        {/* カウンセラー管理 */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">カウンセラー管理</h2>
          <div className="space-y-2">
            <button className="w-full bg-green-500 text-white p-3 rounded text-left">
              セッション予約状況
            </button>
            <button className="w-full bg-purple-500 text-white p-3 rounded text-left">
              報酬計算・支払い
            </button>
            <button className="w-full bg-indigo-500 text-white p-3 rounded text-left">
              パフォーマンス分析
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
```

### 2. 自動化スクリプト
```bash
# cron jobs設定 (サーバーで実行)

# 毎日9:00 - 無料体験終了通知
0 9 * * * node /path/to/scripts/trial-ending-notification.js

# 毎週月曜日10:00 - セッションリマインダー
0 10 * * 1 node /path/to/scripts/session-reminders.js

# 毎月1日9:00 - カウンセラー報酬計算
0 9 1 * * node /path/to/scripts/calculate-payouts.js

# 毎日0:00 - データバックアップ
0 0 * * * node /path/to/scripts/backup-database.js
```

## 💰 コスト計算 (月200ユーザー)

### 収益:
- **月額売上**: ¥4,800 × 200名 = **¥960,000**

### 支出:
- **決済手数料**: ¥960,000 × 3.6% = **¥34,560**
- **カウンセラー報酬**: ¥960,000 × 50% = **¥480,000**
- **インフラコスト**: 
  - Supabase Pro: $25 = **¥3,750**
  - Stripe: 上記に含む
  - Zoom Pro: $15 × 5 = **¥11,250**
  - ドメイン・SSL: **¥2,000**
- **運営費**: **¥20,000** (メール送信、監視ツールなど)

### **純利益**: ¥960,000 - ¥551,560 = **¥408,440** (42.5%)

## 🚀 すぐに始められるアクション

1. **今すぐ**: Stripeアカウント作成・商品設定
2. **1週間以内**: Memberstackで基本サブスク実装
3. **1ヶ月以内**: Zoom統合・カウンセラー募集開始
4. **3ヶ月以内**: 本格的なシステムへ移行
5. **6ヶ月以内**: モバイルアプリ・AI機能追加

この段階的アプローチなら、すぐに収益を上げながら、徐々にシステムを拡張していけます！