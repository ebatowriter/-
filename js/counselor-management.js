// Counselor Management System
class CounselorManagement {
    constructor() {
        this.counselors = [];
        this.sessions = [];
        this.currentView = 'overview';
        this.selectedCounselor = null;
        
        this.init();
    }
    
    async init() {
        await this.loadData();
        this.setupEventListeners();
        this.renderDashboard();
    }
    
    async loadData() {
        try {
            // カウンセラー一覧を取得
            const counselorResponse = await fetch('/api/counselors');
            this.counselors = await response.json();
            
            // セッション一覧を取得
            // 実際の実装では管理者権限でのみアクセス可能
            const sessionResponse = await fetch('/api/sessions/all');
            if (sessionResponse.ok) {
                this.sessions = await sessionResponse.json();
            }
            
        } catch (error) {
            console.error('Failed to load counselor data:', error);
            // モックデータを使用
            this.loadMockData();
        }
    }
    
    loadMockData() {
        this.counselors = [
            {
                id: 'counselor-1',
                name: '佐藤 花子',
                email: 'hanako@counselor.lovecare.jp',
                specialties: ['恋愛コミュニケーション', '関係性改善'],
                rating: 4.8,
                experience: '5年',
                status: 'active',
                totalSessions: 156,
                monthlyEarnings: 187200,
                joinDate: '2019-03-15',
                avatar: null,
                bio: '恋愛関係のコミュニケーション改善を専門としています。多くのカップルの関係修復をサポートしてきました。',
                qualifications: ['臨床心理士', '恋愛セラピスト認定', 'NLP認定プラクティショナー'],
                languages: ['日本語', '英語'],
                availability: {
                    monday: ['09:00-17:00'],
                    tuesday: ['09:00-17:00'], 
                    wednesday: ['09:00-17:00'],
                    thursday: ['09:00-17:00'],
                    friday: ['09:00-17:00']
                }
            },
            {
                id: 'counselor-2',
                name: '田中 太郎',
                email: 'taro@counselor.lovecare.jp',
                specialties: ['恋愛不安', '自己肯定感'],
                rating: 4.9,
                experience: '3年',
                status: 'active',
                totalSessions: 98,
                monthlyEarnings: 117600,
                joinDate: '2021-06-01',
                avatar: null,
                bio: '恋愛における不安感や自己肯定感の向上に特化したカウンセリングを行っています。',
                qualifications: ['心理カウンセラー', '認知行動療法認定'],
                languages: ['日本語'],
                availability: {
                    monday: ['10:00-16:00'],
                    tuesday: ['10:00-16:00'],
                    wednesday: ['13:00-19:00'],
                    thursday: ['10:00-16:00'],
                    friday: ['10:00-16:00']
                }
            }
        ];
        
        this.sessions = [
            {
                id: 'session-1',
                counselorId: 'counselor-1',
                userId: 'user-1',
                date: '2024-01-20',
                time: '14:00',
                status: 'scheduled',
                topic: '恋愛コミュニケーション'
            },
            {
                id: 'session-2', 
                counselorId: 'counselor-2',
                userId: 'user-2',
                date: '2024-01-21',
                time: '15:00',
                status: 'completed',
                topic: '恋愛不安'
            }
        ];
    }
    
    setupEventListeners() {
        document.addEventListener('click', (e) => {
            // ナビゲーション
            if (e.target.matches('.nav-tab')) {
                this.switchView(e.target.dataset.view);
            }
            
            // カウンセラー詳細
            if (e.target.matches('.counselor-detail-btn')) {
                this.showCounselorDetail(e.target.dataset.counselorId);
            }
            
            // カウンセラー編集
            if (e.target.matches('.counselor-edit-btn')) {
                this.editCounselor(e.target.dataset.counselorId);
            }
            
            // カウンセラー承認/却下
            if (e.target.matches('.approve-btn')) {
                this.approveCounselor(e.target.dataset.counselorId);
            }
            
            if (e.target.matches('.reject-btn')) {
                this.rejectCounselor(e.target.dataset.counselorId);
            }
            
            // 新規カウンセラー追加
            if (e.target.matches('#add-counselor-btn')) {
                this.showAddCounselorModal();
            }
            
            // レポート生成
            if (e.target.matches('#generate-report-btn')) {
                this.generateReport();
            }
            
            // 一括操作
            if (e.target.matches('#bulk-action-btn')) {
                this.performBulkAction();
            }
        });
        
        // 検索・フィルター
        document.addEventListener('input', (e) => {
            if (e.target.matches('#counselor-search')) {
                this.filterCounselors(e.target.value);
            }
        });
        
        document.addEventListener('change', (e) => {
            if (e.target.matches('#status-filter') || e.target.matches('#specialty-filter')) {
                this.applyFilters();
            }
        });
    }
    
    renderDashboard() {
        const container = document.getElementById('counselor-list');
        if (!container) return;
        
        container.innerHTML = `
            <div class="counselor-management-dashboard">
                <!-- ナビゲーションタブ -->
                <div class="border-b border-gray-200 mb-6">
                    <nav class="flex space-x-8">
                        <button class="nav-tab py-2 px-1 border-b-2 font-medium text-sm ${this.currentView === 'overview' ? 'border-pink-500 text-pink-600' : 'border-transparent text-gray-500 hover:text-gray-700'}" 
                                data-view="overview">
                            概要
                        </button>
                        <button class="nav-tab py-2 px-1 border-b-2 font-medium text-sm ${this.currentView === 'counselors' ? 'border-pink-500 text-pink-600' : 'border-transparent text-gray-500 hover:text-gray-700'}" 
                                data-view="counselors">
                            カウンセラー管理
                        </button>
                        <button class="nav-tab py-2 px-1 border-b-2 font-medium text-sm ${this.currentView === 'sessions' ? 'border-pink-500 text-pink-600' : 'border-transparent text-gray-500 hover:text-gray-700'}" 
                                data-view="sessions">
                            セッション管理
                        </button>
                        <button class="nav-tab py-2 px-1 border-b-2 font-medium text-sm ${this.currentView === 'analytics' ? 'border-pink-500 text-pink-600' : 'border-transparent text-gray-500 hover:text-gray-700'}" 
                                data-view="analytics">
                            分析・レポート
                        </button>
                    </nav>
                </div>
                
                <!-- ビューコンテンツ -->
                <div id="view-content">
                    ${this.renderCurrentView()}
                </div>
            </div>
        `;
    }
    
    renderCurrentView() {
        switch (this.currentView) {
            case 'overview':
                return this.renderOverview();
            case 'counselors':
                return this.renderCounselorManagement();
            case 'sessions':
                return this.renderSessionManagement();
            case 'analytics':
                return this.renderAnalytics();
            default:
                return this.renderOverview();
        }
    }
    
    renderOverview() {
        const totalEarnings = this.counselors.reduce((sum, c) => sum + (c.monthlyEarnings || 0), 0);
        const totalSessions = this.counselors.reduce((sum, c) => sum + (c.totalSessions || 0), 0);
        const avgRating = this.counselors.reduce((sum, c) => sum + (c.rating || 0), 0) / this.counselors.length;
        
        return `
            <div class="space-y-6">
                <!-- サマリーカード -->
                <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div class="bg-white p-6 rounded-xl shadow">
                        <div class="flex items-center">
                            <div class="flex-1">
                                <p class="text-sm font-medium text-gray-500">総カウンセラー数</p>
                                <p class="text-2xl font-bold text-pink-600">${this.counselors.length}</p>
                            </div>
                            <i class="fas fa-users text-pink-500 text-2xl"></i>
                        </div>
                    </div>
                    
                    <div class="bg-white p-6 rounded-xl shadow">
                        <div class="flex items-center">
                            <div class="flex-1">
                                <p class="text-sm font-medium text-gray-500">今月のセッション数</p>
                                <p class="text-2xl font-bold text-pink-600">${totalSessions}</p>
                            </div>
                            <i class="fas fa-calendar-check text-pink-500 text-2xl"></i>
                        </div>
                    </div>
                    
                    <div class="bg-white p-6 rounded-xl shadow">
                        <div class="flex items-center">
                            <div class="flex-1">
                                <p class="text-sm font-medium text-gray-500">平均評価</p>
                                <p class="text-2xl font-bold text-pink-600">${avgRating.toFixed(1)}</p>
                            </div>
                            <i class="fas fa-star text-pink-500 text-2xl"></i>
                        </div>
                    </div>
                    
                    <div class="bg-white p-6 rounded-xl shadow">
                        <div class="flex items-center">
                            <div class="flex-1">
                                <p class="text-sm font-medium text-gray-500">今月の報酬総額</p>
                                <p class="text-2xl font-bold text-pink-600">¥${totalEarnings.toLocaleString()}</p>
                            </div>
                            <i class="fas fa-yen-sign text-pink-500 text-2xl"></i>
                        </div>
                    </div>
                </div>
                
                <!-- 最近のアクティビティ -->
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div class="bg-white rounded-xl shadow p-6">
                        <h3 class="text-lg font-semibold text-gray-800 mb-4">最近の活動</h3>
                        <div class="space-y-3">
                            ${this.renderRecentActivities()}
                        </div>
                    </div>
                    
                    <div class="bg-white rounded-xl shadow p-6">
                        <h3 class="text-lg font-semibold text-gray-800 mb-4">パフォーマンス上位カウンセラー</h3>
                        <div class="space-y-3">
                            ${this.renderTopPerformers()}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    renderCounselorManagement() {
        return `
            <div class="space-y-6">
                <!-- 操作バー -->
                <div class="flex items-center justify-between">
                    <div class="flex items-center space-x-4">
                        <input type="text" 
                               id="counselor-search"
                               placeholder="カウンセラー名で検索..." 
                               class="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-pink-500">
                        
                        <select id="status-filter" class="px-4 py-2 border border-gray-300 rounded-lg">
                            <option value="">すべてのステータス</option>
                            <option value="active">アクティブ</option>
                            <option value="inactive">非アクティブ</option>
                            <option value="pending">審査中</option>
                        </select>
                        
                        <select id="specialty-filter" class="px-4 py-2 border border-gray-300 rounded-lg">
                            <option value="">すべての専門分野</option>
                            <option value="communication">コミュニケーション</option>
                            <option value="anxiety">恋愛不安</option>
                            <option value="relationship">関係性改善</option>
                            <option value="self-love">自己肯定感</option>
                        </select>
                    </div>
                    
                    <div class="flex items-center space-x-3">
                        <button id="bulk-action-btn" class="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600">
                            一括操作
                        </button>
                        <button id="add-counselor-btn" class="px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600">
                            <i class="fas fa-plus mr-2"></i>新規追加
                        </button>
                    </div>
                </div>
                
                <!-- カウンセラーテーブル -->
                <div class="bg-white rounded-xl shadow overflow-hidden">
                    <table class="min-w-full divide-y divide-gray-200">
                        <thead class="bg-gray-50">
                            <tr>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    <input type="checkbox" class="rounded">
                                </th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    カウンセラー
                                </th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    専門分野
                                </th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    評価
                                </th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    セッション数
                                </th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    ステータス
                                </th>
                                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    操作
                                </th>
                            </tr>
                        </thead>
                        <tbody class="bg-white divide-y divide-gray-200">
                            ${this.counselors.map(counselor => this.renderCounselorRow(counselor)).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }
    
    renderCounselorRow(counselor) {
        const statusColors = {
            active: 'bg-green-100 text-green-800',
            inactive: 'bg-gray-100 text-gray-800', 
            pending: 'bg-yellow-100 text-yellow-800'
        };
        
        return `
            <tr class="hover:bg-gray-50">
                <td class="px-6 py-4 whitespace-nowrap">
                    <input type="checkbox" class="rounded" value="${counselor.id}">
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <div class="w-10 h-10 bg-pink-100 rounded-full flex items-center justify-center mr-3">
                            <i class="fas fa-user-md text-pink-500"></i>
                        </div>
                        <div>
                            <div class="text-sm font-medium text-gray-900">${counselor.name}</div>
                            <div class="text-sm text-gray-500">${counselor.email}</div>
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex flex-wrap gap-1">
                        ${counselor.specialties.slice(0, 2).map(specialty => 
                            `<span class="px-2 py-1 text-xs font-medium bg-pink-100 text-pink-700 rounded-full">${specialty}</span>`
                        ).join('')}
                        ${counselor.specialties.length > 2 ? `<span class="text-xs text-gray-500">+${counselor.specialties.length - 2}</span>` : ''}
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center">
                        <span class="text-sm font-medium text-gray-900">${counselor.rating}</span>
                        <i class="fas fa-star text-yellow-400 ml-1"></i>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${counselor.totalSessions || 0}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${statusColors[counselor.status]}">
                        ${counselor.status}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button class="counselor-detail-btn text-pink-600 hover:text-pink-900" data-counselor-id="${counselor.id}">
                        詳細
                    </button>
                    <button class="counselor-edit-btn text-blue-600 hover:text-blue-900" data-counselor-id="${counselor.id}">
                        編集
                    </button>
                    ${counselor.status === 'pending' ? `
                        <button class="approve-btn text-green-600 hover:text-green-900" data-counselor-id="${counselor.id}">
                            承認
                        </button>
                        <button class="reject-btn text-red-600 hover:text-red-900" data-counselor-id="${counselor.id}">
                            却下
                        </button>
                    ` : ''}
                </td>
            </tr>
        `;
    }
    
    renderRecentActivities() {
        const activities = [
            { type: 'session_completed', counselor: '佐藤 花子', time: '5分前' },
            { type: 'new_registration', counselor: '山田 美咲', time: '1時間前' },
            { type: 'schedule_updated', counselor: '田中 太郎', time: '3時間前' }
        ];
        
        return activities.map(activity => `
            <div class="flex items-center space-x-3">
                <div class="w-2 h-2 bg-pink-500 rounded-full"></div>
                <div class="flex-1">
                    <p class="text-sm text-gray-800">${this.getActivityText(activity)}</p>
                    <p class="text-xs text-gray-500">${activity.time}</p>
                </div>
            </div>
        `).join('');
    }
    
    renderTopPerformers() {
        const sortedCounselors = [...this.counselors]
            .sort((a, b) => (b.rating || 0) - (a.rating || 0))
            .slice(0, 3);
            
        return sortedCounselors.map((counselor, index) => `
            <div class="flex items-center justify-between">
                <div class="flex items-center space-x-3">
                    <div class="w-8 h-8 bg-pink-100 rounded-full flex items-center justify-center">
                        <span class="text-sm font-bold text-pink-600">${index + 1}</span>
                    </div>
                    <div>
                        <p class="text-sm font-medium text-gray-900">${counselor.name}</p>
                        <div class="flex items-center">
                            <span class="text-xs text-gray-500">${counselor.rating}</span>
                            <i class="fas fa-star text-yellow-400 ml-1 text-xs"></i>
                        </div>
                    </div>
                </div>
                <span class="text-sm text-gray-600">${counselor.totalSessions || 0}セッション</span>
            </div>
        `).join('');
    }
    
    getActivityText(activity) {
        switch (activity.type) {
            case 'session_completed':
                return `${activity.counselor}がセッションを完了`;
            case 'new_registration':
                return `${activity.counselor}が新規登録申請`;
            case 'schedule_updated':
                return `${activity.counselor}がスケジュール更新`;
            default:
                return '活動がありました';
        }
    }
    
    switchView(view) {
        this.currentView = view;
        document.getElementById('view-content').innerHTML = this.renderCurrentView();
    }
    
    async approveCounselor(counselorId) {
        try {
            const response = await fetch(`/api/counselors/${counselorId}/approve`, {
                method: 'POST'
            });
            
            if (response.ok) {
                const counselor = this.counselors.find(c => c.id === counselorId);
                if (counselor) {
                    counselor.status = 'active';
                }
                this.renderDashboard();
                showNotification('カウンセラーを承認しました', 'success');
            }
        } catch (error) {
            console.error('Approval failed:', error);
            showNotification('承認に失敗しました', 'error');
        }
    }
    
    async rejectCounselor(counselorId) {
        try {
            const response = await fetch(`/api/counselors/${counselorId}/reject`, {
                method: 'POST'
            });
            
            if (response.ok) {
                this.counselors = this.counselors.filter(c => c.id !== counselorId);
                this.renderDashboard();
                showNotification('カウンセラー申請を却下しました', 'success');
            }
        } catch (error) {
            console.error('Rejection failed:', error);
            showNotification('却下処理に失敗しました', 'error');
        }
    }
    
    showCounselorDetail(counselorId) {
        const counselor = this.counselors.find(c => c.id === counselorId);
        if (!counselor) return;
        
        // 詳細モーダルの実装
        showNotification(`${counselor.name}の詳細を表示中...`, 'info');
    }
    
    editCounselor(counselorId) {
        // 編集モーダルの実装
        showNotification('編集機能は開発中です', 'info');
    }
    
    filterCounselors(searchTerm) {
        // 検索フィルター実装
        console.log('Filtering counselors:', searchTerm);
    }
    
    applyFilters() {
        // フィルター適用実装
        console.log('Applying filters');
    }
    
    generateReport() {
        showNotification('レポートを生成中...', 'info');
        // レポート生成の実装
    }
}

// counselor-admin.htmlでのみ初期化
if (window.location.pathname.includes('counselor-admin')) {
    window.counselorManagement = new CounselorManagement();
}