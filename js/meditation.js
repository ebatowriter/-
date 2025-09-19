// Meditation Content System
class MeditationSystem {
    constructor() {
        this.content = [];
        this.currentPlayer = null;
        this.isPlaying = false;
        this.currentTime = 0;
        this.duration = 0;
        this.timer = null;
        this.userProgress = {};
        
        this.init();
    }
    
    async init() {
        await this.loadContent();
        this.setupEventListeners();
        this.loadUserProgress();
    }
    
    async loadContent() {
        try {
            const response = await fetch('/api/meditation/content');
            this.content = await response.json();
        } catch (error) {
            console.error('Failed to load meditation content:', error);
            this.loadMockContent();
        }
    }
    
    loadMockContent() {
        this.content = [
            {
                id: 'anxiety-relief',
                title: '恋愛不安の緩和',
                description: '恋愛における不安感を軽減し、心を落ち着かせる瞑想',
                duration: 15,
                level: 'beginner',
                category: 'anxiety',
                audioUrl: null, // 実際の音声ファイルは未実装
                transcript: '深く息を吸って... ゆっくりと吐き出してください...',
                tags: ['不安軽減', 'リラックス', '初級'],
                image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=200&fit=crop'
            },
            {
                id: 'self-love',
                title: '自己肯定感向上',
                description: '自分を受け入れ、愛することを学ぶ瞑想プログラム',
                duration: 20,
                level: 'intermediate',
                category: 'self-esteem',
                audioUrl: null,
                transcript: 'あなたはありのままで価値ある存在です...',
                tags: ['自己受容', '自信向上', '中級'],
                image: 'https://images.unsplash.com/photo-1499209974431-9dddcece7f88?w=300&h=200&fit=crop'
            },
            {
                id: 'communication',
                title: '関係性改善',
                description: 'パートナーとのコミュニケーション向上を促す瞑想',
                duration: 12,
                level: 'beginner',
                category: 'relationship',
                audioUrl: null,
                transcript: '相手の立場に立って考えてみましょう...',
                tags: ['コミュニケーション', '共感', '初級'],
                image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=300&h=200&fit=crop'
            },
            {
                id: 'stress-relief',
                title: 'ストレス解放',
                description: '恋愛関係のストレスを解放し、心身をリラックスさせる',
                duration: 18,
                level: 'intermediate',
                category: 'stress',
                audioUrl: null,
                transcript: '緊張を手放し、心地よいリラックス状態に...',
                tags: ['ストレス軽減', '心身回復', '中級'],
                image: 'https://images.unsplash.com/photo-1447452001602-7090c7ab2db3?w=300&h=200&fit=crop'
            },
            {
                id: 'confidence-building',
                title: '恋愛自信構築',
                description: '恋愛における自信を育み、積極性を高める瞑想',
                duration: 16,
                level: 'advanced',
                category: 'confidence',
                audioUrl: null,
                transcript: 'あなたには素晴らしい魅力があります...',
                tags: ['自信強化', '積極性', '上級'],
                image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=300&h=200&fit=crop'
            }
        ];
    }
    
    setupEventListeners() {
        document.addEventListener('click', (e) => {
            if (e.target.matches('.meditation-play-btn')) {
                this.playMeditation(e.target.dataset.contentId);
            }
            
            if (e.target.matches('#meditation-player-close')) {
                this.closeMeditationPlayer();
            }
            
            if (e.target.matches('#meditation-play-pause')) {
                this.togglePlayPause();
            }
            
            if (e.target.matches('.meditation-filter-btn')) {
                this.filterContent(e.target.dataset.filter);
            }
            
            if (e.target.matches('#meditation-library-btn')) {
                this.openMeditationLibrary();
            }
            
            if (e.target.matches('.meditation-favorite-btn')) {
                this.toggleFavorite(e.target.dataset.contentId);
            }
        });
        
        // プログレスバーのクリック
        document.addEventListener('click', (e) => {
            if (e.target.matches('#meditation-progress-bar')) {
                this.seekTo(e);
            }
        });
    }
    
    loadUserProgress() {
        // ローカルストレージから進捗情報を読み込み
        const stored = localStorage.getItem('meditation_progress');
        if (stored) {
            this.userProgress = JSON.parse(stored);
        }
    }
    
    saveUserProgress() {
        localStorage.setItem('meditation_progress', JSON.stringify(this.userProgress));
    }
    
    playMeditation(contentId) {
        const content = this.content.find(c => c.id === contentId);
        if (!content) return;
        
        this.currentPlayer = content;
        this.showMeditationPlayer(content);
        this.startMeditationSession();
    }
    
    showMeditationPlayer(content) {
        // 既存のプレイヤーを閉じる
        this.closeMeditationPlayer();
        
        const playerHTML = `
            <div id="meditation-player" class="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4">
                <div class="bg-white rounded-2xl max-w-lg w-full p-8">
                    <!-- ヘッダー -->
                    <div class="flex items-center justify-between mb-6">
                        <h2 class="text-xl font-bold text-gray-800">${content.title}</h2>
                        <button id="meditation-player-close" class="text-gray-400 hover:text-gray-600">
                            <i class="fas fa-times text-xl"></i>
                        </button>
                    </div>
                    
                    <!-- イメージ -->
                    <div class="relative mb-6">
                        <img src="${content.image}" alt="${content.title}" 
                             class="w-full h-48 object-cover rounded-lg">
                        <div class="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent rounded-lg"></div>
                        <div class="absolute bottom-4 left-4 text-white">
                            <div class="text-sm opacity-90">${content.duration}分 • ${content.level}</div>
                        </div>
                    </div>
                    
                    <!-- 説明 -->
                    <p class="text-gray-600 text-sm mb-6">${content.description}</p>
                    
                    <!-- プレイヤーコントロール -->
                    <div class="space-y-4">
                        <!-- プログレスバー -->
                        <div class="relative">
                            <div class="w-full h-2 bg-gray-200 rounded-full cursor-pointer" id="meditation-progress-bar">
                                <div class="h-2 bg-pink-500 rounded-full transition-all duration-300" 
                                     id="meditation-progress" style="width: 0%"></div>
                            </div>
                            <div class="flex justify-between text-xs text-gray-500 mt-1">
                                <span id="meditation-current-time">0:00</span>
                                <span id="meditation-total-time">${content.duration}:00</span>
                            </div>
                        </div>
                        
                        <!-- 再生ボタン -->
                        <div class="flex items-center justify-center space-x-4">
                            <button id="meditation-rewind" class="text-gray-600 hover:text-pink-500">
                                <i class="fas fa-backward text-lg"></i>
                            </button>
                            
                            <button id="meditation-play-pause" 
                                    class="w-16 h-16 bg-pink-500 text-white rounded-full flex items-center justify-center hover:bg-pink-600 transition duration-200">
                                <i class="fas fa-play text-xl"></i>
                            </button>
                            
                            <button id="meditation-forward" class="text-gray-600 hover:text-pink-500">
                                <i class="fas fa-forward text-lg"></i>
                            </button>
                        </div>
                        
                        <!-- タグ -->
                        <div class="flex flex-wrap gap-2 justify-center">
                            ${content.tags.map(tag => 
                                `<span class="px-2 py-1 bg-pink-100 text-pink-700 text-xs rounded-full">${tag}</span>`
                            ).join('')}
                        </div>
                        
                        <!-- スクリプト表示切り替え -->
                        <div class="text-center">
                            <button id="toggle-transcript" class="text-pink-500 text-sm hover:text-pink-600">
                                <i class="fas fa-file-text mr-1"></i>スクリプトを表示
                            </button>
                        </div>
                        
                        <!-- スクリプト -->
                        <div id="meditation-transcript" class="hidden bg-gray-50 p-4 rounded-lg text-sm text-gray-700">
                            ${content.transcript}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', playerHTML);
        
        // スクリプト表示切り替え
        document.getElementById('toggle-transcript').addEventListener('click', () => {
            const transcript = document.getElementById('meditation-transcript');
            const button = document.getElementById('toggle-transcript');
            
            if (transcript.classList.contains('hidden')) {
                transcript.classList.remove('hidden');
                button.innerHTML = '<i class="fas fa-file-text mr-1"></i>スクリプトを非表示';
            } else {
                transcript.classList.add('hidden');
                button.innerHTML = '<i class="fas fa-file-text mr-1"></i>スクリプトを表示';
            }
        });
        
        // 巻き戻し・早送り
        document.getElementById('meditation-rewind').addEventListener('click', () => {
            this.seek(-30); // 30秒巻き戻し
        });
        
        document.getElementById('meditation-forward').addEventListener('click', () => {
            this.seek(30); // 30秒早送り
        });
    }
    
    startMeditationSession() {
        this.currentTime = 0;
        this.duration = this.currentPlayer.duration * 60; // 分を秒に変換
        this.isPlaying = false;
        
        // プログレス記録の初期化
        if (!this.userProgress[this.currentPlayer.id]) {
            this.userProgress[this.currentPlayer.id] = {
                totalTime: 0,
                sessions: 0,
                lastPlayed: null,
                completed: false
            };
        }
    }
    
    togglePlayPause() {
        const button = document.getElementById('meditation-play-pause');
        const icon = button.querySelector('i');
        
        if (this.isPlaying) {
            this.pauseMeditation();
            icon.classList.remove('fa-pause');
            icon.classList.add('fa-play');
        } else {
            this.resumeMeditation();
            icon.classList.remove('fa-play');
            icon.classList.add('fa-pause');
        }
    }
    
    resumeMeditation() {
        this.isPlaying = true;
        
        this.timer = setInterval(() => {
            this.currentTime++;
            this.updateProgress();
            
            if (this.currentTime >= this.duration) {
                this.completeMeditation();
            }
        }, 1000);
        
        // プログレス記録
        const progress = this.userProgress[this.currentPlayer.id];
        progress.sessions++;
        progress.lastPlayed = new Date().toISOString();
        this.saveUserProgress();
        
        showNotification('瞑想を開始しました', 'success');
    }
    
    pauseMeditation() {
        this.isPlaying = false;
        
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        
        // プログレス記録
        const progress = this.userProgress[this.currentPlayer.id];
        progress.totalTime += this.currentTime;
        this.saveUserProgress();
    }
    
    completeMeditation() {
        this.isPlaying = false;
        
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
        
        // 完了記録
        const progress = this.userProgress[this.currentPlayer.id];
        progress.totalTime += this.duration;
        progress.completed = true;
        this.saveUserProgress();
        
        // 完了通知
        showNotification('瞑想セッションが完了しました！', 'success');
        
        // APIに記録送信
        this.recordMeditationSession(this.currentPlayer.id, this.duration, true);
        
        // プレイヤーUI更新
        const button = document.getElementById('meditation-play-pause');
        const icon = button.querySelector('i');
        button.classList.remove('bg-pink-500', 'hover:bg-pink-600');
        button.classList.add('bg-green-500', 'hover:bg-green-600');
        icon.classList.remove('fa-pause');
        icon.classList.add('fa-check');
    }
    
    updateProgress() {
        const progressBar = document.getElementById('meditation-progress');
        const currentTimeEl = document.getElementById('meditation-current-time');
        
        if (progressBar) {
            const percentage = (this.currentTime / this.duration) * 100;
            progressBar.style.width = `${percentage}%`;
        }
        
        if (currentTimeEl) {
            currentTimeEl.textContent = this.formatTime(this.currentTime);
        }
    }
    
    seek(seconds) {
        this.currentTime = Math.max(0, Math.min(this.duration, this.currentTime + seconds));
        this.updateProgress();
    }
    
    seekTo(event) {
        const progressBar = event.target;
        const rect = progressBar.getBoundingClientRect();
        const clickPosition = event.clientX - rect.left;
        const percentage = clickPosition / rect.width;
        
        this.currentTime = Math.floor(this.duration * percentage);
        this.updateProgress();
    }
    
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }
    
    closeMeditationPlayer() {
        if (this.isPlaying) {
            this.pauseMeditation();
        }
        
        const player = document.getElementById('meditation-player');
        if (player) {
            player.remove();
        }
        
        this.currentPlayer = null;
        this.currentTime = 0;
        this.duration = 0;
    }
    
    async recordMeditationSession(contentId, duration, completed) {
        try {
            if (window.authService?.currentUser) {
                await fetch('/api/meditation/record', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        userId: window.authService.currentUser.uid,
                        contentId,
                        duration,
                        completed
                    })
                });
            }
        } catch (error) {
            console.error('Failed to record meditation session:', error);
        }
    }
    
    openMeditationLibrary() {
        if (!window.authService?.requireAuth()) return;
        
        const libraryHTML = `
            <div id="meditation-library" class="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                <div class="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                    <div class="p-6 border-b border-gray-200">
                        <div class="flex items-center justify-between">
                            <h2 class="text-2xl font-bold text-gray-800">
                                <i class="fas fa-om text-pink-500 mr-2"></i>
                                瞑想ライブラリ
                            </h2>
                            <button id="meditation-library-close" class="text-gray-400 hover:text-gray-600">
                                <i class="fas fa-times text-xl"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="p-6">
                        <!-- フィルター -->
                        <div class="flex flex-wrap gap-2 mb-6">
                            <button class="meditation-filter-btn px-4 py-2 bg-pink-500 text-white rounded-lg text-sm" data-filter="all">
                                すべて
                            </button>
                            <button class="meditation-filter-btn px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm hover:bg-gray-300" data-filter="anxiety">
                                不安軽減
                            </button>
                            <button class="meditation-filter-btn px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm hover:bg-gray-300" data-filter="self-esteem">
                                自己肯定感
                            </button>
                            <button class="meditation-filter-btn px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm hover:bg-gray-300" data-filter="relationship">
                                関係性改善
                            </button>
                            <button class="meditation-filter-btn px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm hover:bg-gray-300" data-filter="stress">
                                ストレス解消
                            </button>
                        </div>
                        
                        <!-- コンテンツグリッド -->
                        <div id="meditation-grid" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            ${this.renderMeditationGrid()}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', libraryHTML);
        
        // 閉じるボタン
        document.getElementById('meditation-library-close').addEventListener('click', () => {
            document.getElementById('meditation-library').remove();
        });
    }
    
    renderMeditationGrid() {
        return this.content.map(item => {
            const progress = this.userProgress[item.id];
            const isCompleted = progress?.completed || false;
            const totalTime = progress?.totalTime || 0;
            
            return `
                <div class="bg-white rounded-xl shadow hover:shadow-lg transition duration-200">
                    <div class="relative">
                        <img src="${item.image}" alt="${item.title}" 
                             class="w-full h-40 object-cover rounded-t-xl">
                        ${isCompleted ? `
                            <div class="absolute top-2 right-2 w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center">
                                <i class="fas fa-check text-sm"></i>
                            </div>
                        ` : ''}
                        <div class="absolute bottom-2 left-2 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-xs">
                            ${item.duration}分
                        </div>
                        <div class="absolute bottom-2 right-2 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-xs">
                            ${item.level}
                        </div>
                    </div>
                    
                    <div class="p-4">
                        <h3 class="font-semibold text-gray-800 mb-2">${item.title}</h3>
                        <p class="text-sm text-gray-600 mb-3 line-clamp-2">${item.description}</p>
                        
                        <div class="flex flex-wrap gap-1 mb-3">
                            ${item.tags.slice(0, 2).map(tag => 
                                `<span class="px-2 py-1 bg-pink-100 text-pink-700 text-xs rounded-full">${tag}</span>`
                            ).join('')}
                        </div>
                        
                        ${progress ? `
                            <div class="mb-3">
                                <div class="flex justify-between text-xs text-gray-500 mb-1">
                                    <span>進捗</span>
                                    <span>${Math.floor(totalTime / 60)}分視聴</span>
                                </div>
                                <div class="w-full h-1 bg-gray-200 rounded-full">
                                    <div class="h-1 bg-pink-500 rounded-full" 
                                         style="width: ${Math.min(100, (totalTime / (item.duration * 60)) * 100)}%"></div>
                                </div>
                            </div>
                        ` : ''}
                        
                        <div class="flex items-center justify-between">
                            <button class="meditation-play-btn flex-1 bg-pink-500 text-white py-2 px-4 rounded-lg hover:bg-pink-600 transition duration-200 mr-2" 
                                    data-content-id="${item.id}">
                                <i class="fas fa-play mr-2"></i>再生
                            </button>
                            <button class="meditation-favorite-btn w-10 h-10 border border-gray-300 rounded-lg flex items-center justify-center hover:bg-gray-50" 
                                    data-content-id="${item.id}">
                                <i class="fas fa-heart text-gray-400"></i>
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    filterContent(filter) {
        // フィルターボタンのスタイル更新
        document.querySelectorAll('.meditation-filter-btn').forEach(btn => {
            if (btn.dataset.filter === filter) {
                btn.classList.remove('bg-gray-200', 'text-gray-700');
                btn.classList.add('bg-pink-500', 'text-white');
            } else {
                btn.classList.remove('bg-pink-500', 'text-white');
                btn.classList.add('bg-gray-200', 'text-gray-700');
            }
        });
        
        // コンテンツフィルター（簡易実装）
        const grid = document.getElementById('meditation-grid');
        if (grid) {
            let filteredContent = this.content;
            if (filter !== 'all') {
                filteredContent = this.content.filter(item => item.category === filter);
            }
            
            grid.innerHTML = filteredContent.map(item => {
                // renderMeditationGrid の個別アイテム表示ロジックを再利用
                return this.renderMeditationGrid().split('</div>\n                </div>')[filteredContent.indexOf(item)] + '</div>\n                </div>';
            }).join('');
        }
    }
    
    toggleFavorite(contentId) {
        // お気に入り機能（ローカルストレージに保存）
        let favorites = JSON.parse(localStorage.getItem('meditation_favorites') || '[]');
        
        if (favorites.includes(contentId)) {
            favorites = favorites.filter(id => id !== contentId);
            showNotification('お気に入りから削除しました', 'success');
        } else {
            favorites.push(contentId);
            showNotification('お気に入りに追加しました', 'success');
        }
        
        localStorage.setItem('meditation_favorites', JSON.stringify(favorites));
    }
}

// グローバルインスタンス
window.meditationSystem = new MeditationSystem();

// 既存の関数を上書き
function startMeditation() {
    if (window.meditationSystem) {
        window.meditationSystem.openMeditationLibrary();
    }
}

function playMeditation(contentId) {
    if (window.meditationSystem) {
        window.meditationSystem.playMeditation(contentId);
    }
}

// グローバル関数として公開
window.startMeditation = startMeditation;
window.playMeditation = playMeditation;