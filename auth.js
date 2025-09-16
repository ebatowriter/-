// Authentication System
import { 
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    sendPasswordResetEmail
} from 'firebase/auth';
import { 
    doc, 
    setDoc, 
    getDoc, 
    updateDoc, 
    collection, 
    addDoc,
    query,
    where,
    getDocs,
    orderBy,
    limit
} from 'firebase/firestore';
import { auth, db } from './firebase-config.js';

class AuthService {
    constructor() {
        this.currentUser = null;
        this.userProfile = null;
        this.subscriptionStatus = null;
        
        // 認証状態の監視
        onAuthStateChanged(auth, async (user) => {
            this.currentUser = user;
            if (user) {
                await this.loadUserProfile();
                await this.loadSubscriptionStatus();
                this.updateUI(true);
            } else {
                this.userProfile = null;
                this.subscriptionStatus = null;
                this.updateUI(false);
            }
        });
    }
    
    // ユーザー登録
    async signUp(email, password, userInfo) {
        try {
            showLoading('アカウントを作成中...');
            
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // プロフィール更新
            await updateProfile(user, {
                displayName: userInfo.displayName
            });
            
            // Firestoreにユーザープロフィール保存
            await setDoc(doc(db, 'users', user.uid), {
                email: user.email,
                displayName: userInfo.displayName,
                phone: userInfo.phone || '',
                age: userInfo.age || null,
                gender: userInfo.gender || '',
                relationshipStatus: userInfo.relationshipStatus || '',
                concerns: userInfo.concerns || [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                isActive: true
            });
            
            // 初期サブスクリプション記録 (無料体験)
            await addDoc(collection(db, 'subscriptions'), {
                userId: user.uid,
                status: 'trialing',
                planId: 'trial-7-days',
                trialStartDate: new Date().toISOString(),
                trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
                createdAt: new Date().toISOString(),
                stripeSubscriptionId: null,
                stripeCustomerId: null
            });
            
            hideLoading();
            showNotification('アカウントが作成されました！7日間の無料体験を開始します。', 'success');
            
            return { success: true, user };
            
        } catch (error) {
            hideLoading();
            console.error('Signup error:', error);
            
            let errorMessage = 'アカウント作成に失敗しました。';
            
            switch (error.code) {
                case 'auth/email-already-in-use':
                    errorMessage = 'このメールアドレスは既に使用されています。';
                    break;
                case 'auth/weak-password':
                    errorMessage = 'パスワードが短すぎます。6文字以上で設定してください。';
                    break;
                case 'auth/invalid-email':
                    errorMessage = '有効なメールアドレスを入力してください。';
                    break;
            }
            
            showNotification(errorMessage, 'error');
            return { success: false, error: errorMessage };
        }
    }
    
    // ログイン
    async signIn(email, password) {
        try {
            showLoading('ログイン中...');
            
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            hideLoading();
            showNotification('ログインしました！', 'success');
            
            return { success: true, user };
            
        } catch (error) {
            hideLoading();
            console.error('Signin error:', error);
            
            let errorMessage = 'ログインに失敗しました。';
            
            switch (error.code) {
                case 'auth/user-not-found':
                    errorMessage = 'アカウントが見つかりません。';
                    break;
                case 'auth/wrong-password':
                    errorMessage = 'パスワードが間違っています。';
                    break;
                case 'auth/invalid-email':
                    errorMessage = '有効なメールアドレスを入力してください。';
                    break;
            }
            
            showNotification(errorMessage, 'error');
            return { success: false, error: errorMessage };
        }
    }
    
    // ログアウト
    async logout() {
        try {
            await signOut(auth);
            showNotification('ログアウトしました', 'success');
            return { success: true };
        } catch (error) {
            console.error('Logout error:', error);
            showNotification('ログアウトに失敗しました', 'error');
            return { success: false, error: error.message };
        }
    }
    
    // ユーザープロフィール読み込み
    async loadUserProfile() {
        if (!this.currentUser) return null;
        
        try {
            const userDoc = await getDoc(doc(db, 'users', this.currentUser.uid));
            if (userDoc.exists()) {
                this.userProfile = userDoc.data();
                return this.userProfile;
            }
        } catch (error) {
            console.error('Profile loading error:', error);
        }
        return null;
    }
    
    // サブスクリプション状態読み込み
    async loadSubscriptionStatus() {
        if (!this.currentUser) return null;
        
        try {
            const q = query(
                collection(db, 'subscriptions'),
                where('userId', '==', this.currentUser.uid),
                orderBy('createdAt', 'desc'),
                limit(1)
            );
            
            const querySnapshot = await getDocs(q);
            if (!querySnapshot.empty) {
                this.subscriptionStatus = querySnapshot.docs[0].data();
                return this.subscriptionStatus;
            }
        } catch (error) {
            console.error('Subscription loading error:', error);
        }
        return null;
    }
    
    // プロフィール更新
    async updateProfile(updatedData) {
        if (!this.currentUser) return { success: false, error: 'ログインが必要です' };
        
        try {
            showLoading('プロフィールを更新中...');
            
            await updateDoc(doc(db, 'users', this.currentUser.uid), {
                ...updatedData,
                updatedAt: new Date().toISOString()
            });
            
            // ローカル状態も更新
            this.userProfile = { ...this.userProfile, ...updatedData };
            
            hideLoading();
            showNotification('プロフィールを更新しました', 'success');
            return { success: true };
            
        } catch (error) {
            hideLoading();
            console.error('Profile update error:', error);
            showNotification('プロフィール更新に失敗しました', 'error');
            return { success: false, error: error.message };
        }
    }
    
    // パスワードリセット
    async resetPassword(email) {
        try {
            showLoading('パスワードリセットメールを送信中...');
            
            await sendPasswordResetEmail(auth, email);
            
            hideLoading();
            showNotification('パスワードリセットメールを送信しました', 'success');
            return { success: true };
            
        } catch (error) {
            hideLoading();
            console.error('Password reset error:', error);
            
            let errorMessage = 'パスワードリセットに失敗しました';
            if (error.code === 'auth/user-not-found') {
                errorMessage = 'このメールアドレスのアカウントが見つかりません';
            }
            
            showNotification(errorMessage, 'error');
            return { success: false, error: errorMessage };
        }
    }
    
    // UI更新
    updateUI(isAuthenticated) {
        const authButtons = document.querySelectorAll('.auth-required');
        const guestButtons = document.querySelectorAll('.guest-only');
        const userInfo = document.querySelectorAll('.user-info');
        
        if (isAuthenticated) {
            authButtons.forEach(btn => btn.style.display = 'block');
            guestButtons.forEach(btn => btn.style.display = 'none');
            
            // ユーザー情報表示
            userInfo.forEach(info => {
                if (this.userProfile) {
                    info.textContent = this.userProfile.displayName || 'ユーザー';
                }
            });
            
            // サブスクリプション状態表示
            this.updateSubscriptionUI();
            
        } else {
            authButtons.forEach(btn => btn.style.display = 'none');
            guestButtons.forEach(btn => btn.style.display = 'block');
            userInfo.forEach(info => info.textContent = '');
        }
    }
    
    // サブスクリプション状態UI更新
    updateSubscriptionUI() {
        const statusElements = document.querySelectorAll('.subscription-status');
        
        statusElements.forEach(element => {
            if (this.subscriptionStatus) {
                const status = this.subscriptionStatus.status;
                let statusText = '';
                let statusClass = '';
                
                switch (status) {
                    case 'trialing':
                        statusText = '無料体験中';
                        statusClass = 'bg-blue-100 text-blue-800';
                        break;
                    case 'active':
                        statusText = '有効';
                        statusClass = 'bg-green-100 text-green-800';
                        break;
                    case 'past_due':
                        statusText = '支払い延滞';
                        statusClass = 'bg-yellow-100 text-yellow-800';
                        break;
                    case 'canceled':
                        statusText = '解約済み';
                        statusClass = 'bg-red-100 text-red-800';
                        break;
                }
                
                element.textContent = statusText;
                element.className = `px-3 py-1 rounded-full text-sm font-semibold ${statusClass}`;
            }
        });
    }
    
    // 認証が必要な機能の保護
    requireAuth() {
        if (!this.currentUser) {
            showNotification('この機能を使用するにはログインが必要です', 'error');
            this.showAuthModal();
            return false;
        }
        
        if (this.subscriptionStatus?.status !== 'active' && this.subscriptionStatus?.status !== 'trialing') {
            showNotification('この機能を使用するには有効なサブスクリプションが必要です', 'error');
            return false;
        }
        
        return true;
    }
    
    // 認証モーダル表示
    showAuthModal() {
        const authModal = document.getElementById('auth-modal');
        if (authModal) {
            authModal.classList.remove('hidden');
        } else {
            // 認証モーダルが存在しない場合は作成
            this.createAuthModal();
        }
    }
    
    // 認証モーダル作成
    createAuthModal() {
        const modalHTML = `
            <div id="auth-modal" class="fixed inset-0 bg-black bg-opacity-50 z-50">
                <div class="flex items-center justify-center min-h-screen px-4">
                    <div class="bg-white rounded-2xl max-w-md w-full p-8">
                        <div class="text-center mb-6">
                            <h3 class="text-2xl font-bold text-gray-800 mb-2">ログイン / 新規登録</h3>
                            <p class="text-gray-600">LoveCareをご利用いただくにはアカウントが必要です</p>
                        </div>
                        
                        <div class="space-y-4">
                            <button onclick="authService.showSignupForm()" 
                                    class="w-full bg-pink-500 text-white py-3 rounded-lg font-semibold hover:bg-pink-600 transition duration-300">
                                新規登録（無料体験）
                            </button>
                            <button onclick="authService.showLoginForm()" 
                                    class="w-full bg-white border-2 border-pink-500 text-pink-500 py-3 rounded-lg font-semibold hover:bg-pink-50 transition duration-300">
                                ログイン
                            </button>
                        </div>
                        
                        <button onclick="authService.closeAuthModal()" 
                                class="absolute top-4 right-4 text-gray-500 hover:text-gray-700">
                            <i class="fas fa-times text-xl"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }
    
    closeAuthModal() {
        const authModal = document.getElementById('auth-modal');
        if (authModal) {
            authModal.remove();
        }
    }
    
    showSignupForm() {
        this.closeAuthModal();
        openSignupModal(); // 既存の登録モーダルを使用
    }
    
    showLoginForm() {
        this.closeAuthModal();
        // ログインモーダルを作成（後で実装）
        console.log('Login form - to be implemented');
    }
}

// グローバルインスタンス作成
const authService = new AuthService();
window.authService = authService;

// ヘルパー関数
function showLoading(message) {
    const existing = document.getElementById('loading-overlay');
    if (existing) existing.remove();
    
    const loadingHTML = `
        <div id="loading-overlay" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
            <div class="bg-white p-6 rounded-lg shadow-lg text-center">
                <div class="loading-spinner mx-auto mb-4"></div>
                <p class="text-gray-700">${message}</p>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', loadingHTML);
}

function hideLoading() {
    const loading = document.getElementById('loading-overlay');
    if (loading) loading.remove();
}

export default authService;