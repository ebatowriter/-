// ドロップダウンメニューの制御スクリプト
function initializeDropdowns() {
    console.log('Initializing dropdowns...');
    
    // 各ドロップダウンの設定（ページ共通）
    const dropdownConfigs = [
        { btn: 'services-dropdown-btn', menu: 'services-dropdown' },
        { btn: 'company-dropdown-btn', menu: 'company-dropdown' },
        { btn: 'support-dropdown-btn', menu: 'support-dropdown' },
        // ダッシュボード用
        { btn: 'services-dropdown-btn-dashboard', menu: 'services-dropdown-dashboard' },
        { btn: 'company-dropdown-btn-dashboard', menu: 'company-dropdown-dashboard' },
        { btn: 'support-dropdown-btn-dashboard', menu: 'support-dropdown-dashboard' }
    ];

    // 存在するドロップダウンのみを取得
    const activeDropdowns = dropdownConfigs.filter(config => {
        const btn = document.getElementById(config.btn);
        const menu = document.getElementById(config.menu);
        const exists = btn && menu;
        if (exists) {
            console.log('Found dropdown:', config.btn);
        }
        return exists;
    });

    console.log('Active dropdowns found:', activeDropdowns.length);

    // 各ドロップダウンにイベントリスナーを設定
    activeDropdowns.forEach(dropdown => {
        const btn = document.getElementById(dropdown.btn);
        const menu = document.getElementById(dropdown.menu);
        
        // ボタンクリックでトグル
        btn.addEventListener('click', (e) => {
            console.log('Dropdown clicked:', dropdown.btn);
            e.preventDefault();
            e.stopPropagation();
            
            // 他のドロップダウンを閉じる
            activeDropdowns.forEach(other => {
                if (other.menu !== dropdown.menu) {
                    const otherMenu = document.getElementById(other.menu);
                    if (otherMenu) {
                        otherMenu.classList.add('opacity-0', 'invisible');
                    }
                }
            });
            
            // 現在のドロップダウンをトグル
            const isHidden = menu.classList.contains('opacity-0');
            if (isHidden) {
                menu.classList.remove('opacity-0', 'invisible');
                console.log('Opening dropdown:', dropdown.menu);
            } else {
                menu.classList.add('opacity-0', 'invisible');
                console.log('Closing dropdown:', dropdown.menu);
            }
        });

        // メニューエリア内のリンククリックは正常動作させる
        const menuLinks = menu.querySelectorAll('a');
        menuLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                console.log('Menu link clicked:', link.href);
                // リンクのクリックは通常通り動作させる（stopPropagationしない）
            });
        });

        // メニューエリア内の他のクリックは伝播を停止
        menu.addEventListener('click', (e) => {
            if (e.target.tagName !== 'A') {
                e.stopPropagation();
            }
        });
    });

    // 外部クリックでドロップダウンを閉じる
    document.addEventListener('click', (e) => {
        // ドロップダウンボタンやメニューでない場合のみ閉じる
        const isDropdownClick = activeDropdowns.some(dropdown => {
            const btn = document.getElementById(dropdown.btn);
            const menu = document.getElementById(dropdown.menu);
            return btn && (btn.contains(e.target) || menu && menu.contains(e.target));
        });

        if (!isDropdownClick) {
            activeDropdowns.forEach(dropdown => {
                const menu = document.getElementById(dropdown.menu);
                if (menu) {
                    menu.classList.add('opacity-0', 'invisible');
                }
            });
        }
    });

    // ESCキーでドロップダウンを閉じる
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            activeDropdowns.forEach(dropdown => {
                const menu = document.getElementById(dropdown.menu);
                if (menu) {
                    menu.classList.add('opacity-0', 'invisible');
                }
            });
        }
    });
}

// DOM読み込み完了後に初期化
document.addEventListener('DOMContentLoaded', initializeDropdowns);