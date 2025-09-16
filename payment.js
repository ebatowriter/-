// Stripe Payment System Integration
import { loadStripe } from 'https://js.stripe.com/v3/';
import { auth, db } from './firebase-config.js';
import { doc, updateDoc, addDoc, collection, getDoc } from 'firebase/firestore';

class PaymentService {
    constructor() {
        // 開発環境用のテストキー
        this.stripePublishableKey = 'pk_test_51234567890abcdefghijklmnopqrstuvwxyz';
        this.stripe = null;
        this.elements = null;
        this.cardElement = null;
        
        this.initializeStripe();
    }
    
    async initializeStripe() {
        try {
            this.stripe = await loadStripe(this.stripePublishableKey);
            console.log('Stripe initialized successfully');
        } catch (error) {
            console.error('Stripe initialization error:', error);
        }
    }
    
    // サブスクリプション作成
    async createSubscription(planId = 'monthly_4800') {
        if (!auth.currentUser) {
            showNotification('ログインが必要です', 'error');
            return { success: false, error: 'Authentication required' };
        }
        
        try {
            showLoading('サブスクリプションを設定中...');
            
            // Stripe顧客作成
            const customer = await this.createStripeCustomer();
            
            // 決済方法設定モーダルを表示
            const setupResult = await this.showPaymentSetupModal();
            
            if (!setupResult.success) {
                hideLoading();
                return setupResult;
            }
            
            // サブスクリプション作成API呼び出し（バックエンド）
            const subscriptionResult = await this.callSubscriptionAPI({
                customerId: customer.id,
                paymentMethodId: setupResult.paymentMethodId,
                planId: planId
            });
            
            if (subscriptionResult.success) {
                // Firestoreのサブスクリプション情報更新
                await this.updateSubscriptionInFirestore(subscriptionResult.subscription);
                
                hideLoading();
                showNotification('サブスクリプションが開始されました！', 'success');
                
                // ダッシュボードにリダイレクト
                setTimeout(() => {
                    window.location.href = 'dashboard.html';
                }, 2000);
                
                return { success: true, subscription: subscriptionResult.subscription };
            }
            
        } catch (error) {
            hideLoading();
            console.error('Subscription creation error:', error);
            showNotification('サブスクリプションの作成に失敗しました', 'error');
            return { success: false, error: error.message };
        }
    }
    
    // Stripe顧客作成
    async createStripeCustomer() {
        const user = auth.currentUser;
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        const userData = userDoc.data();
        
        // 模擬APIレスポンス（実際はバックエンドAPI呼び出し）
        return {
            id: 'cus_' + Math.random().toString(36).substr(2, 9),
            email: user.email,
            name: userData.displayName
        };
    }
    
    // 決済方法設定モーダル
    async showPaymentSetupModal() {
        return new Promise((resolve) => {
            const modalHTML = `
                <div id="payment-modal" class="fixed inset-0 bg-black bg-opacity-50 z-50">
                    <div class="flex items-center justify-center min-h-screen px-4">
                        <div class="bg-white rounded-2xl max-w-md w-full p-8">
                            <div class="text-center mb-6">
                                <i class="fas fa-credit-card text-blue-500 text-4xl mb-4"></i>
                                <h3 class="text-2xl font-bold text-gray-800 mb-2">決済方法の設定</h3>
                                <p class="text-gray-600">月額4,800円のサブスクリプション</p>
                                <p class="text-sm text-green-600">7日間無料体験付き</p>
                            </div>
                            
                            <form id="payment-form">
                                <div class="mb-6">
                                    <label class="block text-gray-700 font-semibold mb-2">カード情報</label>
                                    <div id="card-element" class="border border-gray-300 rounded-lg p-4">
                                        <!-- Stripe Elements will create form elements here -->
                                    </div>
                                    <div id="card-errors" class="mt-2 text-red-600 text-sm"></div>
                                </div>
                                
                                <div class="mb-6">
                                    <label class="flex items-center">
                                        <input type="checkbox" required class="mr-2">
                                        <span class="text-sm text-gray-600">
                                            <a href="#" class="text-blue-500 hover:underline">利用規約</a>および
                                            <a href="#" class="text-blue-500 hover:underline">プライバシーポリシー</a>に同意します
                                        </span>
                                    </label>
                                </div>
                                
                                <div class="space-y-3">
                                    <button type="submit" id="submit-payment" 
                                            class="w-full bg-pink-500 text-white py-3 rounded-lg font-semibold hover:bg-pink-600 transition duration-300">
                                        <span id="submit-text">無料体験を開始（7日間）</span>
                                        <div id="spinner" class="hidden loading-spinner inline-block ml-2"></div>
                                    </button>
                                    
                                    <button type="button" onclick="closePaymentModal()" 
                                            class="w-full bg-gray-500 text-white py-3 rounded-lg font-semibold hover:bg-gray-600 transition duration-300">
                                        キャンセル
                                    </button>
                                </div>
                            </form>
                            
                            <div class="mt-6 p-4 bg-blue-50 rounded-lg">
                                <div class="text-sm text-blue-800">
                                    <i class="fas fa-info-circle mr-2"></i>
                                    <strong>無料体験について</strong>
                                </div>
                                <ul class="text-xs text-blue-700 mt-2 space-y-1">
                                    <li>• 7日間完全無料でご利用いただけます</li>
                                    <li>• 体験期間中はいつでもキャンセル可能</li>
                                    <li>• 8日目から月額4,800円の課金が開始されます</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            document.body.insertAdjacentHTML('beforeend', modalHTML);
            
            // Stripe Elements初期化
            this.setupStripeElements();
            
            // フォーム送信処理
            document.getElementById('payment-form').addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const submitButton = document.getElementById('submit-payment');
                const submitText = document.getElementById('submit-text');
                const spinner = document.getElementById('spinner');
                
                submitButton.disabled = true;
                submitText.textContent = '処理中...';
                spinner.classList.remove('hidden');
                
                try {
                    const result = await this.processPaymentMethod();
                    
                    if (result.success) {
                        document.getElementById('payment-modal').remove();
                        resolve(result);
                    } else {
                        throw new Error(result.error);
                    }
                    
                } catch (error) {
                    console.error('Payment processing error:', error);
                    showNotification('決済処理に失敗しました: ' + error.message, 'error');
                    resolve({ success: false, error: error.message });
                } finally {
                    submitButton.disabled = false;
                    submitText.textContent = '無料体験を開始（7日間）';
                    spinner.classList.add('hidden');
                }
            });
            
            // モーダル外クリックで閉じる
            document.getElementById('payment-modal').addEventListener('click', (e) => {
                if (e.target.id === 'payment-modal') {
                    document.getElementById('payment-modal').remove();
                    resolve({ success: false, error: 'User cancelled' });
                }
            });
        });
    }
    
    // Stripe Elements セットアップ
    setupStripeElements() {
        if (!this.stripe) {
            console.error('Stripe not initialized');
            return;
        }
        
        this.elements = this.stripe.elements({
            locale: 'ja',
            appearance: {
                theme: 'stripe',
                variables: {
                    colorPrimary: '#ec4899',
                }
            }
        });
        
        this.cardElement = this.elements.create('card', {
            hidePostalCode: true,
            style: {
                base: {
                    fontSize: '16px',
                    color: '#424770',
                    '::placeholder': {
                        color: '#aab7c4',
                    },
                },
            },
        });
        
        this.cardElement.mount('#card-element');
        
        // エラー表示
        this.cardElement.on('change', (event) => {
            const displayError = document.getElementById('card-errors');
            if (event.error) {
                displayError.textContent = event.error.message;
            } else {
                displayError.textContent = '';
            }
        });
    }
    
    // 決済方法処理
    async processPaymentMethod() {
        const { paymentMethod, error } = await this.stripe.createPaymentMethod({
            type: 'card',
            card: this.cardElement,
            billing_details: {
                name: auth.currentUser.displayName || auth.currentUser.email,
                email: auth.currentUser.email,
            },
        });
        
        if (error) {
            console.error('Payment method creation error:', error);
            return { success: false, error: error.message };
        }
        
        return { success: true, paymentMethodId: paymentMethod.id };
    }
    
    // サブスクリプションAPI呼び出し（バックエンド）
    async callSubscriptionAPI(subscriptionData) {
        // 実際のAPIエンドポイントを呼び出し
        // ここでは模擬レスポンスを返す
        
        console.log('Creating subscription with data:', subscriptionData);
        
        // 模擬レスポンス
        await new Promise(resolve => setTimeout(resolve, 2000)); // 2秒待機
        
        return {
            success: true,
            subscription: {
                id: 'sub_' + Math.random().toString(36).substr(2, 9),
                customer: subscriptionData.customerId,
                status: 'trialing',
                current_period_start: Math.floor(Date.now() / 1000),
                current_period_end: Math.floor((Date.now() + 30 * 24 * 60 * 60 * 1000) / 1000),
                trial_end: Math.floor((Date.now() + 7 * 24 * 60 * 60 * 1000) / 1000),
                plan: {
                    id: subscriptionData.planId,
                    amount: 4800,
                    currency: 'jpy',
                    interval: 'month'
                }
            }
        };
    }
    
    // Firestoreサブスクリプション情報更新
    async updateSubscriptionInFirestore(subscription) {
        const user = auth.currentUser;
        
        // 既存のtrial記録を更新または新規作成
        await addDoc(collection(db, 'subscriptions'), {
            userId: user.uid,
            stripeSubscriptionId: subscription.id,
            stripeCustomerId: subscription.customer,
            status: subscription.status,
            planId: subscription.plan.id,
            currentPeriodStart: new Date(subscription.current_period_start * 1000).toISOString(),
            currentPeriodEnd: new Date(subscription.current_period_end * 1000).toISOString(),
            trialEnd: subscription.trial_end ? 
                new Date(subscription.trial_end * 1000).toISOString() : null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });
        
        console.log('Subscription updated in Firestore');
    }
    
    // 請求履歴取得
    async getBillingHistory() {
        if (!auth.currentUser) return [];
        
        // 実際の実装では、StripeのInvoice APIから取得
        // ここでは模擬データを返す
        return [
            {
                id: 'in_1234567890',
                date: '2024-01-01',
                amount: 4800,
                status: 'paid',
                description: 'LoveCare 月額プラン'
            }
        ];
    }
    
    // サブスクリプション変更
    async changeSubscription(newPlanId) {
        if (!auth.currentUser) {
            showNotification('ログインが必要です', 'error');
            return { success: false };
        }
        
        try {
            showLoading('プランを変更中...');
            
            // Stripe API呼び出し（模擬）
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            hideLoading();
            showNotification('プランを変更しました', 'success');
            
            return { success: true };
            
        } catch (error) {
            hideLoading();
            console.error('Plan change error:', error);
            showNotification('プラン変更に失敗しました', 'error');
            return { success: false, error: error.message };
        }
    }
    
    // サブスクリプション解約
    async cancelSubscription() {
        if (!auth.currentUser) {
            showNotification('ログインが必要です', 'error');
            return { success: false };
        }
        
        const confirmCancel = confirm(
            'サブスクリプションを解約しますか？\n\n' +
            '解約後も現在の請求期間終了まではサービスをご利用いただけます。\n' +
            '解約はいつでも取り消すことができます。'
        );
        
        if (!confirmCancel) {
            return { success: false, error: 'User cancelled' };
        }
        
        try {
            showLoading('解約処理中...');
            
            // Stripe API呼び出し（模擬）
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // Firestoreの状態更新
            // 実際の実装では、Webhookで自動更新される
            
            hideLoading();
            showNotification('解約処理が完了しました。現在の請求期間終了まではサービスをご利用いただけます。', 'success');
            
            return { success: true };
            
        } catch (error) {
            hideLoading();
            console.error('Cancellation error:', error);
            showNotification('解約処理に失敗しました', 'error');
            return { success: false, error: error.message };
        }
    }
    
    // Stripeカスタマーポータル（請求管理）
    async openCustomerPortal() {
        if (!auth.currentUser) {
            showNotification('ログインが必要です', 'error');
            return;
        }
        
        try {
            showLoading('請求管理画面を開いています...');
            
            // 実際の実装では、バックエンドでStripeカスタマーポータルのURLを生成
            const portalUrl = 'https://billing.stripe.com/p/session/test_1234567890';
            
            hideLoading();
            window.open(portalUrl, '_blank');
            
        } catch (error) {
            hideLoading();
            console.error('Customer portal error:', error);
            showNotification('請求管理画面を開けませんでした', 'error');
        }
    }
}

// 決済モーダルを閉じる関数（グローバルスコープ）
window.closePaymentModal = function() {
    const modal = document.getElementById('payment-modal');
    if (modal) {
        modal.remove();
    }
};

// グローバルインスタンス作成
const paymentService = new PaymentService();
window.paymentService = paymentService;

export default paymentService;