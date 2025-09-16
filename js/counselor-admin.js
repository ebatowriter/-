// Counselor Administration System

// 模擬カウンセラーデータ
const counselorsData = [
    {
        id: 'counselor001',
        name: '佐藤 花子',
        email: 'hanako.sato@lovecare.jp',
        phone: '090-1234-5678',
        title: '恋愛心理カウンセラー',
        specialties: ['communication', 'anxiety', 'relationship'],
        qualifications: ['臨床心理士', '恋愛心理学修士', 'NLP認定プラクティショナー'],
        experience: '恋愛カウンセリング歴8年',
        bio: '恋愛関係の悩みを専門とし、特にコミュニケーション改善に強みを持つ。累計1000名以上のカウンセリング実績。',
        rating: 4.9,
        reviewCount: 156,
        status: 'active',
        joinDate: '2023-01-15',
        lastActiveDate: '2024-01-20',
        sessionsThisMonth: 24,
        totalSessions: 342,
        monthlyEarnings: 115200, // 24 sessions × 4800 × 50%
        availability: {
            monday: [{ start: '09:00', end: '12:00' }, { start: '14:00', end: '18:00' }],
            tuesday: [{ start: '09:00', end: '17:00' }],
            wednesday: [{ start: '10:00', end: '16:00' }],
            thursday: [{ start: '09:00', end: '17:00' }],
            friday: [{ start: '09:00', end: '15:00' }],
            saturday: [{ start: '10:00', end: '14:00' }],
            sunday: []
        }
    },
    {
        id: 'counselor002',
        name: '田中 太郎',
        email: 'taro.tanaka@lovecare.jp',
        phone: '090-2345-6789',
        title: '自己肯定感向上専門カウンセラー',
        specialties: ['self-love', 'confidence', 'anxiety'],
        qualifications: ['公認心理師', '認知行動療法士', 'コーチング資格'],
        experience: '心理カウンセリング歴12年、恋愛分野5年',
        bio: '自己肯定感の向上と恋愛不安の解消を得意とする。穏やかで共感的なカウンセリングスタイル。',
        rating: 4.7,
        reviewCount: 89,
        status: 'active',
        joinDate: '2023-03-20',
        lastActiveDate: '2024-01-19',
        sessionsThisMonth: 18,
        totalSessions: 203,
        monthlyEarnings: 86400, // 18 sessions × 4800 × 50%
        availability: {
            monday: [{ start: '10:00', end: '18:00' }],
            tuesday: [{ start: '09:00', end: '17:00' }],
            wednesday: [{ start: '09:00', end: '17:00' }],
            thursday: [{ start: '10:00', end: '18:00' }],
            friday: [{ start: '09:00', end: '16:00' }],
            saturday: [],
            sunday: [{ start: '10:00', end: '15:00' }]
        }
    },
    {
        id: 'counselor003',
        name: '山田 美咲',
        email: 'misaki.yamada@lovecare.jp',
        phone: '090-3456-7890',
        title: '関係性改善スペシャリスト',
        specialties: ['relationship', 'communication', 'couples'],
        qualifications: ['恋愛心理学修士', '家族療法士', 'EFT認定セラピスト'],
        experience: '関係性改善カウンセリング歴6年',
        bio: '新規申請中のカウンセラー。カップル間の問題解決に特化した豊富な経験を持つ。',
        rating: null,
        reviewCount: 0,
        status: 'pending',
        joinDate: '2024-01-18',
        lastActiveDate: null,
        sessionsThisMonth: 0,
        totalSessions: 0,
        monthlyEarnings: 0,
        availability: {
            monday: [{ start: '09:00', end: '17:00' }],
            tuesday: [{ start: '09:00', end: '17:00' }],
            wednesday: [{ start: '09:00', end: '17:00' }],
            thursday: [{ start: '09:00', end: '17:00' }],
            friday: [{ start: '09:00', end: '17:00' }],
            saturday: [{ start: '10:00', end: '16:00' }],
            sunday: []
        }
    }
];

// ページ読み込み時の初期化
document.addEventListener('DOMContentLoaded', function() {
    initializeCounselorAdmin();
});

function initializeCounselorAdmin() {
    loadCounselorList();
    updateDashboardStats();
    console.log('Counselor admin system initialized');
}

// カウンセラーリスト表示
function loadCounselorList() {
    const container = document.getElementById('counselor-list');
    container.innerHTML = '';
    
    counselorsData.forEach(counselor => {
        const counselorCard = createCounselorCard(counselor);
        container.appendChild(counselorCard);
    });
}

// カウンセラーカード作成
function createCounselorCard(counselor) {
    const card = document.createElement('div');
    card.className = 'border border-gray-200 rounded-lg p-6 hover:shadow-md transition duration-300';
    card.setAttribute('data-counselor-id', counselor.id);
    
    const statusColor = getStatusColor(counselor.status);
    const statusText = getStatusText(counselor.status);
    
    card.innerHTML = `
        <div class="flex items-center justify-between mb-4">
            <div class="flex items-center space-x-4">
                <div class="w-12 h-12 bg-gradient-to-r from-pink-400 to-purple-500 rounded-full flex items-center justify-center text-white font-semibold text-lg">
                    ${counselor.name.charAt(0)}
                </div>
                <div>
                    <h3 class="text-lg font-semibold text-gray-800">${counselor.name}</h3>
                    <p class="text-gray-600 text-sm">${counselor.title}</p>
                    <div class="flex items-center mt-1">
                        ${counselor.rating ? `
                            <div class="flex text-yellow-400 mr-2">
                                ${Array(5).fill(0).map((_, i) => 
                                    `<i class="fas fa-star${i < Math.floor(counselor.rating) ? '' : ' text-gray-300'}"></i>`
                                ).join('')}
                            </div>
                            <span class="text-sm text-gray-600">${counselor.rating} (${counselor.reviewCount}件)</span>
                        ` : '<span class="text-sm text-gray-500">評価なし</span>'}
                    </div>
                </div>
            </div>
            <div class="text-right">
                <span class="px-3 py-1 rounded-full text-xs font-semibold ${statusColor}">
                    ${statusText}
                </span>
                <div class="mt-2">
                    <button onclick="viewCounselorDetails('${counselor.id}')" 
                            class="text-blue-500 hover:text-blue-700 text-sm mr-2">
                        詳細
                    </button>
                    <button onclick="editCounselor('${counselor.id}')" 
                            class="text-green-500 hover:text-green-700 text-sm mr-2">
                        編集
                    </button>
                    ${counselor.status === 'pending' ? `
                        <button onclick="approveCounselor('${counselor.id}')" 
                                class="text-green-600 hover:text-green-800 text-sm mr-1">
                            承認
                        </button>
                        <button onclick="rejectCounselor('${counselor.id}')" 
                                class="text-red-600 hover:text-red-800 text-sm">
                            却下
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
                <h4 class="font-semibold text-gray-700 mb-2">専門分野</h4>
                <div class="flex flex-wrap gap-1">
                    ${counselor.specialties.map(specialty => 
                        `<span class="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                            ${getSpecialtyName(specialty)}
                        </span>`
                    ).join('')}
                </div>
            </div>
            
            <div>
                <h4 class="font-semibold text-gray-700 mb-2">今月の実績</h4>
                <p class="text-gray-600">セッション: <span class="font-semibold">${counselor.sessionsThisMonth}回</span></p>
                <p class="text-gray-600">報酬: <span class="font-semibold">¥${counselor.monthlyEarnings.toLocaleString()}</span></p>
            </div>
            
            <div>
                <h4 class="font-semibold text-gray-700 mb-2">アクティビティ</h4>
                <p class="text-gray-600">総セッション: <span class="font-semibold">${counselor.totalSessions}回</span></p>
                <p class="text-gray-600">参加日: <span class="font-semibold">${new Date(counselor.joinDate).toLocaleDateString('ja-JP')}</span></p>
            </div>
        </div>
        
        <div class="mt-4 pt-4 border-t border-gray-200">
            <div class="flex items-center justify-between">
                <div class="text-sm text-gray-600">
                    <i class="fas fa-envelope mr-1"></i>
                    ${counselor.email}
                </div>
                <div class="flex items-center space-x-4">
                    <button onclick="sendMessage('${counselor.id}')" 
                            class="bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600">
                        <i class="fas fa-message mr-1"></i>メッセージ
                    </button>
                    <button onclick="viewSchedule('${counselor.id}')" 
                            class="bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600">
                        <i class="fas fa-calendar mr-1"></i>スケジュール
                    </button>
                    <button onclick="viewPerformance('${counselor.id}')" 
                            class="bg-purple-500 text-white px-3 py-1 rounded text-sm hover:bg-purple-600">
                        <i class="fas fa-chart-line mr-1"></i>実績
                    </button>
                </div>
            </div>
        </div>
    `;
    
    return card;
}

// ステータス色取得
function getStatusColor(status) {
    switch(status) {
        case 'active': return 'bg-green-100 text-green-800';
        case 'inactive': return 'bg-gray-100 text-gray-800';
        case 'pending': return 'bg-yellow-100 text-yellow-800';
        case 'suspended': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
}

// ステータステキスト取得
function getStatusText(status) {
    switch(status) {
        case 'active': return 'アクティブ';
        case 'inactive': return '非アクティブ';
        case 'pending': return '審査中';
        case 'suspended': return '停止中';
        default: return '不明';
    }
}

// 専門分野名取得
function getSpecialtyName(specialty) {
    const specialties = {
        'communication': 'コミュニケーション',
        'anxiety': '恋愛不安',
        'relationship': '関係性改善',
        'self-love': '自己肯定感',
        'confidence': '自信向上',
        'couples': 'カップル療法'
    };
    return specialties[specialty] || specialty;
}

// ダッシュボード統計更新
function updateDashboardStats() {
    const totalCounselors = counselorsData.length;
    const monthlySessions = counselorsData.reduce((sum, c) => sum + c.sessionsThisMonth, 0);
    const averageRating = counselorsData
        .filter(c => c.rating)
        .reduce((sum, c, _, arr) => sum + c.rating / arr.length, 0);
    const totalPayouts = counselorsData.reduce((sum, c) => sum + c.monthlyEarnings, 0);
    
    document.getElementById('total-counselors').textContent = totalCounselors;
    document.getElementById('monthly-sessions').textContent = monthlySessions;
    document.getElementById('average-rating').textContent = averageRating.toFixed(1);
    document.getElementById('total-payouts').textContent = '¥' + totalPayouts.toLocaleString();
}

// フィルター機能
function filterCounselors() {
    const searchTerm = document.getElementById('counselor-search').value.toLowerCase();
    const statusFilter = document.getElementById('status-filter').value;
    const specialtyFilter = document.getElementById('specialty-filter').value;
    
    const filteredCounselors = counselorsData.filter(counselor => {
        const matchesSearch = counselor.name.toLowerCase().includes(searchTerm) ||
                            counselor.email.toLowerCase().includes(searchTerm);
        const matchesStatus = !statusFilter || counselor.status === statusFilter;
        const matchesSpecialty = !specialtyFilter || counselor.specialties.includes(specialtyFilter);
        
        return matchesSearch && matchesStatus && matchesSpecialty;
    });
    
    const container = document.getElementById('counselor-list');
    container.innerHTML = '';
    
    filteredCounselors.forEach(counselor => {
        const counselorCard = createCounselorCard(counselor);
        container.appendChild(counselorCard);
    });
}

// カウンセラー詳細表示
function viewCounselorDetails(counselorId) {
    const counselor = counselorsData.find(c => c.id === counselorId);
    if (!counselor) return;
    
    const modalHTML = `
        <div id="counselor-detail-modal" class="fixed inset-0 bg-black bg-opacity-50 z-50">
            <div class="flex items-center justify-center min-h-screen px-4">
                <div class="bg-white rounded-2xl max-w-4xl w-full p-8 max-h-screen overflow-y-auto">
                    <div class="flex items-center justify-between mb-6">
                        <h3 class="text-2xl font-bold text-gray-800">${counselor.name} - 詳細情報</h3>
                        <button onclick="closeCounselorDetailModal()" 
                                class="text-gray-500 hover:text-gray-700">
                            <i class="fas fa-times text-xl"></i>
                        </button>
                    </div>
                    
                    <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <!-- 基本情報 -->
                        <div class="space-y-6">
                            <div class="bg-gray-50 p-6 rounded-lg">
                                <h4 class="text-lg font-semibold text-gray-800 mb-4">基本情報</h4>
                                <div class="space-y-3">
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">氏名:</span>
                                        <span class="font-semibold">${counselor.name}</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">肩書き:</span>
                                        <span>${counselor.title}</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">メール:</span>
                                        <span>${counselor.email}</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">電話:</span>
                                        <span>${counselor.phone}</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">参加日:</span>
                                        <span>${new Date(counselor.joinDate).toLocaleDateString('ja-JP')}</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">ステータス:</span>
                                        <span class="px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(counselor.status)}">
                                            ${getStatusText(counselor.status)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="bg-gray-50 p-6 rounded-lg">
                                <h4 class="text-lg font-semibold text-gray-800 mb-4">資格・経験</h4>
                                <div class="space-y-3">
                                    <div>
                                        <span class="text-gray-600 block mb-2">保有資格:</span>
                                        <div class="flex flex-wrap gap-2">
                                            ${counselor.qualifications.map(qual => 
                                                `<span class="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">${qual}</span>`
                                            ).join('')}
                                        </div>
                                    </div>
                                    <div>
                                        <span class="text-gray-600 block mb-2">経験:</span>
                                        <p class="text-sm">${counselor.experience}</p>
                                    </div>
                                    <div>
                                        <span class="text-gray-600 block mb-2">専門分野:</span>
                                        <div class="flex flex-wrap gap-2">
                                            ${counselor.specialties.map(specialty => 
                                                `<span class="bg-green-100 text-green-800 px-2 py-1 rounded text-sm">
                                                    ${getSpecialtyName(specialty)}
                                                </span>`
                                            ).join('')}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <!-- 実績・統計 -->
                        <div class="space-y-6">
                            <div class="bg-gray-50 p-6 rounded-lg">
                                <h4 class="text-lg font-semibold text-gray-800 mb-4">実績統計</h4>
                                <div class="grid grid-cols-2 gap-4">
                                    <div class="text-center p-4 bg-white rounded-lg">
                                        <div class="text-2xl font-bold text-blue-600">${counselor.totalSessions}</div>
                                        <div class="text-sm text-gray-600">総セッション数</div>
                                    </div>
                                    <div class="text-center p-4 bg-white rounded-lg">
                                        <div class="text-2xl font-bold text-green-600">${counselor.sessionsThisMonth}</div>
                                        <div class="text-sm text-gray-600">今月のセッション</div>
                                    </div>
                                    ${counselor.rating ? `
                                    <div class="text-center p-4 bg-white rounded-lg">
                                        <div class="text-2xl font-bold text-yellow-600">${counselor.rating}</div>
                                        <div class="text-sm text-gray-600">平均評価</div>
                                    </div>
                                    <div class="text-center p-4 bg-white rounded-lg">
                                        <div class="text-2xl font-bold text-purple-600">${counselor.reviewCount}</div>
                                        <div class="text-sm text-gray-600">レビュー数</div>
                                    </div>
                                    ` : `
                                    <div class="col-span-2 text-center p-4 bg-white rounded-lg">
                                        <div class="text-gray-500">評価データなし（審査中）</div>
                                    </div>
                                    `}
                                </div>
                            </div>
                            
                            <div class="bg-gray-50 p-6 rounded-lg">
                                <h4 class="text-lg font-semibold text-gray-800 mb-4">報酬情報</h4>
                                <div class="space-y-3">
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">今月の報酬:</span>
                                        <span class="font-bold text-purple-600">¥${counselor.monthlyEarnings.toLocaleString()}</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">セッション単価:</span>
                                        <span class="font-semibold">¥2,400</span>
                                    </div>
                                    <div class="flex justify-between">
                                        <span class="text-gray-600">手数料率:</span>
                                        <span class="font-semibold">50%</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="mt-8 pt-6 border-t border-gray-200">
                        <h4 class="text-lg font-semibold text-gray-800 mb-4">プロフィール</h4>
                        <p class="text-gray-700 leading-relaxed">${counselor.bio}</p>
                    </div>
                    
                    <div class="mt-8 flex justify-end space-x-4">
                        <button onclick="editCounselor('${counselor.id}')" 
                                class="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition duration-300">
                            編集
                        </button>
                        <button onclick="sendMessage('${counselor.id}')" 
                                class="bg-green-500 text-white px-6 py-2 rounded-lg hover:bg-green-600 transition duration-300">
                            メッセージ送信
                        </button>
                        ${counselor.status === 'pending' ? `
                            <button onclick="approveCounselor('${counselor.id}')" 
                                    class="bg-pink-500 text-white px-6 py-2 rounded-lg hover:bg-pink-600 transition duration-300">
                                承認
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.insertAdjacentHTML('beforeend', modalHTML);
}

function closeCounselorDetailModal() {
    const modal = document.getElementById('counselor-detail-modal');
    if (modal) modal.remove();
}

// カウンセラー承認
function approveCounselor(counselorId) {
    const confirmApprove = confirm('このカウンセラーを承認しますか？');
    
    if (confirmApprove) {
        // データ更新
        const counselor = counselorsData.find(c => c.id === counselorId);
        if (counselor) {
            counselor.status = 'active';
            counselor.lastActiveDate = new Date().toISOString();
        }
        
        // UI更新
        loadCounselorList();
        updateDashboardStats();
        
        showNotification('カウンセラーを承認しました', 'success');
        
        // 実際の実装では、Firestoreを更新し、カウンセラーに承認メールを送信
    }
}

// カウンセラー却下
function rejectCounselor(counselorId) {
    const reason = prompt('却下理由を入力してください:');
    
    if (reason) {
        // データから削除（実際は却下ステータスに変更）
        const index = counselorsData.findIndex(c => c.id === counselorId);
        if (index > -1) {
            counselorsData.splice(index, 1);
        }
        
        // UI更新
        loadCounselorList();
        updateDashboardStats();
        
        showNotification('カウンセラー申請を却下しました', 'success');
        
        // 実際の実装では、却下理由付きでメールを送信
    }
}

// 新規カウンセラー追加
function addNewCounselor() {
    showNotification('新規カウンセラー登録機能は開発中です', 'info');
    
    // 実装予定: 新規カウンセラー登録フォーム
}

// カウンセラー編集
function editCounselor(counselorId) {
    showNotification('カウンセラー編集機能は開発中です', 'info');
    
    // 実装予定: カウンセラー情報編集フォーム
}

// メッセージ送信
function sendMessage(counselorId) {
    const message = prompt('カウンセラーに送信するメッセージを入力してください:');
    
    if (message) {
        showNotification('メッセージを送信しました', 'success');
        
        // 実際の実装では、Firestoreのメッセージコレクションに追加
    }
}

// スケジュール表示
function viewSchedule(counselorId) {
    const counselor = counselorsData.find(c => c.id === counselorId);
    if (!counselor) return;
    
    showNotification(`${counselor.name}のスケジュール機能は開発中です`, 'info');
    
    // 実装予定: カウンセラーのスケジュール表示・編集機能
}

// パフォーマンス表示
function viewPerformance(counselorId) {
    const counselor = counselorsData.find(c => c.id === counselorId);
    if (!counselor) return;
    
    showNotification(`${counselor.name}のパフォーマンス分析機能は開発中です`, 'info');
    
    // 実装予定: 詳細なパフォーマンス分析画面
}

// CSV出力
function exportCounselors() {
    showNotification('カウンセラーデータをCSV出力しています...', 'info');
    
    // CSV形式でデータを作成
    const csvData = [
        ['ID', '氏名', 'メール', 'ステータス', '今月セッション', '総セッション', '評価', '今月報酬'],
        ...counselorsData.map(c => [
            c.id,
            c.name,
            c.email,
            getStatusText(c.status),
            c.sessionsThisMonth,
            c.totalSessions,
            c.rating || 'N/A',
            c.monthlyEarnings
        ])
    ];
    
    const csvString = csvData.map(row => row.join(',')).join('\n');
    
    // ダウンロード
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `counselors_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    
    showNotification('CSV出力が完了しました', 'success');
}

// 報酬計算
function generatePayouts() {
    showNotification('今月の報酬を計算しています...', 'info');
    
    setTimeout(() => {
        const totalPayouts = counselorsData.reduce((sum, c) => sum + c.monthlyEarnings, 0);
        const activeCounselors = counselorsData.filter(c => c.status === 'active').length;
        
        showNotification(
            `報酬計算完了: ${activeCounselors}名のカウンセラーに総額¥${totalPayouts.toLocaleString()}を支払い予定`,
            'success'
        );
    }, 2000);
}

// 一括通知送信
function sendNotifications() {
    const message = prompt('全カウンセラーに送信する通知メッセージを入力してください:');
    
    if (message) {
        showNotification('全カウンセラーに通知を送信しました', 'success');
        
        // 実際の実装では、Firebase Cloud Messaging等で一括通知
    }
}

// スケジュール競合確認
function viewScheduleConflicts() {
    showNotification('スケジュール競合確認機能は開発中です', 'info');
    
    // 実装予定: カウンセラー間のスケジュール競合検出・解決機能
}

// レポート生成
function generateReports() {
    showNotification('レポート生成機能は開発中です', 'info');
    
    // 実装予定: 詳細な分析レポート生成機能
}

// ログアウト
function logout() {
    if (confirm('ログアウトしますか？')) {
        showNotification('ログアウトしました', 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }
}

// 通知表示関数
function showNotification(message, type = 'info') {
    // 既存の通知を削除
    const existingNotifications = document.querySelectorAll('.admin-notification');
    existingNotifications.forEach(notification => notification.remove());
    
    const notificationClass = type === 'success' ? 'bg-green-500' : 
                             type === 'error' ? 'bg-red-500' : 
                             'bg-blue-500';
    
    const notification = document.createElement('div');
    notification.className = `admin-notification fixed top-4 right-4 ${notificationClass} text-white px-6 py-4 rounded-lg shadow-lg z-50 transform translate-x-full transition-transform duration-300`;
    notification.innerHTML = `
        <div class="flex items-center">
            <span class="mr-3">
                ${type === 'success' ? '<i class="fas fa-check"></i>' : 
                  type === 'error' ? '<i class="fas fa-times"></i>' : 
                  '<i class="fas fa-info"></i>'}
            </span>
            <span>${message}</span>
            <button onclick="this.parentElement.parentElement.remove()" class="ml-4 text-white hover:text-gray-200">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // スライドイン
    setTimeout(() => {
        notification.classList.remove('translate-x-full');
    }, 100);
    
    // 自動削除
    setTimeout(() => {
        if (notification.parentElement) {
            notification.classList.add('translate-x-full');
            setTimeout(() => {
                if (notification.parentElement) {
                    notification.remove();
                }
            }, 300);
        }
    }, 5000);
}

console.log('Counselor admin system loaded');