/**
 * SEO Title Optimizer — GSC CSV Analysis Engine
 * SEOプロとしてGSCデータからWordPressタイトルを最適化する
 */

// ─── State ───────────────────────────────────────────────────────────────────
let gscData       = [];   // Raw parsed rows
let pageMap       = {};   // URL → aggregated data
let analysisResults = []; // Sorted result objects
let currentFilter = 'all';
let currentPage   = 1;
const PAGE_SIZE   = 10;

// ─── CSV Upload & Drag-Drop ───────────────────────────────────────────────────
const uploadArea   = document.getElementById('uploadArea');
const csvFileInput = document.getElementById('csvFileInput');

uploadArea.addEventListener('dragover', e => {
  e.preventDefault();
  uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));

uploadArea.addEventListener('drop', e => {
  e.preventDefault();
  uploadArea.classList.remove('dragover');
  const file = e.dataTransfer.files[0];
  if (file) handleFile(file);
});

csvFileInput.addEventListener('change', e => {
  if (e.target.files[0]) handleFile(e.target.files[0]);
});

function handleFile(file) {
  if (!file.name.endsWith('.csv')) {
    alert('CSVファイルのみ対応しています。');
    return;
  }
  const reader = new FileReader();
  reader.onload = e => {
    const text = e.target.result;
    const parsed = parseCSV(text);
    if (parsed.length === 0) {
      alert('CSVデータが読み込めませんでした。フォーマットを確認してください。');
      return;
    }
    gscData = parsed;
    document.getElementById('uploadedFileName').textContent =
      `✅ ${file.name}  （${parsed.length.toLocaleString()} 行読み込み済み）`;
    document.getElementById('analyzeBtn').disabled = false;
  };
  reader.readAsText(file, 'UTF-8');
}

// ─── CSV Parser ───────────────────────────────────────────────────────────────
function parseCSV(text) {
  // Normalize line endings
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  if (lines.length < 2) return [];

  // Detect header row (skip BOM)
  const rawHeader = lines[0].replace(/^\uFEFF/, '');
  const headers   = splitCSVLine(rawHeader).map(h => h.trim().toLowerCase());

  // Column mapping — supports both Japanese and English GSC exports
  const colMap = {
    query:       findCol(headers, ['クエリ', 'query', 'search query', 'top queries']),
    page:        findCol(headers, ['ページ', 'page', 'url', 'landing page']),
    clicks:      findCol(headers, ['クリック数', 'clicks', 'click']),
    impressions: findCol(headers, ['表示回数', 'impressions', 'impression']),
    ctr:         findCol(headers, ['ctr', 'click through rate']),
    position:    findCol(headers, ['掲載順位', 'position', 'avg. position', 'average position']),
  };

  if (colMap.query === -1 || colMap.page === -1) {
    // Try to auto-detect by position
    if (headers.length >= 4) {
      colMap.query       = colMap.query       === -1 ? 0 : colMap.query;
      colMap.page        = colMap.page        === -1 ? 1 : colMap.page;
      colMap.clicks      = colMap.clicks      === -1 ? 2 : colMap.clicks;
      colMap.impressions = colMap.impressions === -1 ? 3 : colMap.impressions;
      colMap.ctr         = colMap.ctr         === -1 ? 4 : colMap.ctr;
      colMap.position    = colMap.position    === -1 ? 5 : colMap.position;
    } else {
      return [];
    }
  }

  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const cols = splitCSVLine(line);

    const ctrRaw = colMap.ctr !== -1 ? cols[colMap.ctr] || '0' : '0';
    const ctrVal = parseCTR(ctrRaw);

    rows.push({
      query:       (cols[colMap.query]       || '').trim().toLowerCase(),
      page:        (cols[colMap.page]        || '').trim(),
      clicks:      parseNum(cols[colMap.clicks]      || '0'),
      impressions: parseNum(cols[colMap.impressions] || '0'),
      ctr:         ctrVal,
      position:    parseFloat((cols[colMap.position] || '0').replace(',', '.')),
    });
  }
  return rows.filter(r => r.query && r.page);
}

function findCol(headers, candidates) {
  for (const c of candidates) {
    const idx = headers.findIndex(h => h.includes(c.toLowerCase()));
    if (idx !== -1) return idx;
  }
  return -1;
}

function splitCSVLine(line) {
  const result = [];
  let current  = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseNum(v) {
  return parseInt(String(v).replace(/[^0-9]/g, ''), 10) || 0;
}

function parseCTR(v) {
  const s = String(v).replace(/[^0-9.,]/g, '').replace(',', '.');
  const n = parseFloat(s) || 0;
  // If the value looks like a percentage over 1, normalize
  return n > 1 ? n / 100 : n;
}

// ─── Analysis Engine ──────────────────────────────────────────────────────────
function runAnalysis() {
  if (!gscData.length) return;

  const minImp      = parseInt(document.getElementById('minImpressions').value) || 100;
  const minClk      = parseInt(document.getElementById('minClicks').value)      || 0;
  const maxPos      = parseInt(document.getElementById('maxPosition').value)    || 30;
  const priorityMode = document.getElementById('priorityMode').value;

  showProgress(true);
  setProgress(10, 'URLごとにデータを集計中...');

  setTimeout(() => {
    // Aggregate by page
    pageMap = {};
    for (const row of gscData) {
      if (!pageMap[row.page]) {
        pageMap[row.page] = {
          url:         row.page,
          queries:     [],
          totalImpressions: 0,
          totalClicks:      0,
          ctrSum:           0,
          posSum:           0,
          count:            0,
        };
      }
      const p = pageMap[row.page];
      p.queries.push(row);
      p.totalImpressions += row.impressions;
      p.totalClicks      += row.clicks;
      p.ctrSum           += row.ctr;
      p.posSum           += row.position;
      p.count++;
    }

    setProgress(35, '検索クエリを分析中...');

    setTimeout(() => {
      // Filter and score
      const pages = Object.values(pageMap).filter(p =>
        p.totalImpressions >= minImp &&
        p.totalClicks >= minClk
      );

      setProgress(60, 'SEOタイトルを生成中...');

      setTimeout(() => {
        analysisResults = pages.map(p => buildResult(p, maxPos)).filter(Boolean);

        // Sort by priority mode
        sortResults(analysisResults, priorityMode);

        setProgress(85, 'レポートを作成中...');

        setTimeout(() => {
          renderStats(analysisResults);
          currentFilter = 'all';
          currentPage   = 1;
          renderResults();
          setProgress(100, '完了！');
          setTimeout(() => {
            showProgress(false);
            document.getElementById('statsGrid').classList.remove('hidden');
            document.getElementById('resultsSection').classList.remove('hidden');
          }, 400);
        }, 200);
      }, 300);
    }, 300);
  }, 100);
}

// ─── Build a single result object ────────────────────────────────────────────
function buildResult(p, maxPos) {
  const avgCtr = p.ctrSum / p.count;
  const avgPos = p.posSum / p.count;

  // Filter queries by position
  const relevantQueries = p.queries.filter(q => q.position <= maxPos && q.query.length > 1);

  if (!relevantQueries.length) return null;

  // Sort queries by impressions desc
  relevantQueries.sort((a, b) => b.impressions - a.impressions);

  // Top keywords (by impressions)
  const topByImp = [...relevantQueries].sort((a, b) => b.impressions - a.impressions).slice(0, 8);

  // Near-miss keywords (position 2–10, high impressions) — golden opportunities
  const nearMiss = relevantQueries.filter(q => q.position >= 2 && q.position <= 10)
    .sort((a, b) => b.impressions - a.impressions).slice(0, 5);

  // Low CTR but high impressions → title mismatch
  const lowCtr = relevantQueries.filter(q => q.ctr < 0.02 && q.impressions > 100)
    .sort((a, b) => b.impressions - a.impressions).slice(0, 5);

  // Determine priority
  let priority = 'low';
  const reasons = [];

  if (avgCtr < 0.02 && p.totalImpressions > 500) {
    priority = 'high';
    reasons.push('CTRが低い（クリックされていない）');
  } else if (avgCtr < 0.04 && p.totalImpressions > 200) {
    priority = 'medium';
    reasons.push('CTRが平均以下');
  }

  if (nearMiss.length > 0) {
    priority = priority === 'low' ? 'medium' : 'high';
    reasons.push('2〜10位のキーワードあり（上位狙い可）');
  }

  if (lowCtr.length > 2) {
    priority = 'high';
    reasons.push('複数の高インプレ・低CTRクエリ');
  }

  if (p.totalImpressions > 1000) {
    priority = priority === 'low' ? 'medium' : priority;
    reasons.push('高インプレッション（影響大）');
  }

  if (!reasons.length) reasons.push('既存タイトルの最適化余地あり');

  // Generate optimized title
  const siteName      = document.getElementById('siteName').value.trim();
  const maxLen        = parseInt(document.getElementById('maxTitleLen').value) || 32;
  const currentTitle  = extractCurrentTitle(p.url);
  const optimized     = generateTitle(p.url, topByImp, nearMiss, siteName, maxLen);

  return {
    url:          p.url,
    currentTitle,
    optimizedTitle: optimized,
    priority,
    reasons,
    topKeywords:  topByImp,
    nearMissKws:  nearMiss,
    lowCtrKws:    lowCtr,
    totalImpressions: p.totalImpressions,
    totalClicks:  p.totalClicks,
    avgCtr,
    avgPosition:  avgPos,
    queryCount:   relevantQueries.length,
  };
}

// ─── Title generation logic ───────────────────────────────────────────────────
function generateTitle(url, topKws, nearMissKws, siteName, maxLen) {
  // Priority: near-miss (rank 2-10) → top by impressions
  const primaryKws = nearMissKws.length > 0 ? nearMissKws : topKws;

  if (!primaryKws.length) return extractCurrentTitle(url);

  // Select primary keyword (best near-miss or highest impression)
  const primary = primaryKws[0].query;

  // Get secondary keyword if it adds value
  let secondary = '';
  for (let i = 1; i < Math.min(primaryKws.length, 4); i++) {
    const kw = primaryKws[i].query;
    if (!primary.includes(kw) && !kw.includes(primary) && kw.length > 2) {
      secondary = kw;
      break;
    }
  }

  // Build title components
  const titleParts = [];
  titleParts.push(capitalizeFirst(primary));
  if (secondary && primary.length + secondary.length + 3 < maxLen - (siteName ? siteName.length + 3 : 0)) {
    titleParts.push(secondary);
  }

  let title = titleParts.join(' | ');

  // Append site name if fits
  if (siteName) {
    const withSite = `${title} | ${siteName}`;
    if (withSite.length <= maxLen + 5) title = withSite;
  }

  // Truncate gracefully if over limit
  if (title.length > maxLen + 5) {
    title = title.substring(0, maxLen + 2) + '…';
  }

  return title;
}

function extractCurrentTitle(url) {
  try {
    const u    = new URL(url);
    const segs = u.pathname.split('/').filter(Boolean);
    if (!segs.length) return u.hostname;
    const slug = segs[segs.length - 1];
    return slug.replace(/[-_]/g, ' ').replace(/\.\w+$/, '').trim() || u.hostname;
  } catch {
    return url.split('/').filter(Boolean).pop() || url;
  }
}

function capitalizeFirst(str) {
  if (!str) return str;
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function sortResults(results, mode) {
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  results.sort((a, b) => {
    const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
    if (pDiff !== 0) return pDiff;
    switch (mode) {
      case 'impressions': return b.totalImpressions - a.totalImpressions;
      case 'ctr_low':     return a.avgCtr - b.avgCtr;
      case 'position':    return a.avgPosition - b.avgPosition;
      case 'clicks':      return b.totalClicks - a.totalClicks;
      default:            return b.totalImpressions - a.totalImpressions;
    }
  });
}

// ─── Render Stats ─────────────────────────────────────────────────────────────
function renderStats(results) {
  const highCount   = results.filter(r => r.priority === 'high').length;
  const totalImp    = results.reduce((s, r) => s + r.totalImpressions, 0);
  const avgCtr      = results.length
    ? results.reduce((s, r) => s + r.avgCtr, 0) / results.length
    : 0;
  const lowCtrCount = results.filter(r => r.avgCtr < 0.02).length;

  document.getElementById('statUrls').textContent       = results.length.toLocaleString();
  document.getElementById('statHighPri').textContent    = highCount.toLocaleString();
  document.getElementById('statQueries').textContent    = gscData.length.toLocaleString();
  document.getElementById('statAvgCtr').textContent     = (avgCtr * 100).toFixed(1) + '%';
  document.getElementById('statImpressions').textContent = formatNum(totalImp);
  document.getElementById('statLowCtr').textContent     = lowCtrCount.toLocaleString();
}

// ─── Render Results ───────────────────────────────────────────────────────────
function renderResults() {
  const searchTerm = (document.getElementById('searchInput').value || '').toLowerCase();

  let filtered = analysisResults.filter(r => {
    if (currentFilter !== 'all' && r.priority !== currentFilter) return false;
    if (searchTerm && !r.url.toLowerCase().includes(searchTerm)) return false;
    return true;
  });

  const total = filtered.length;
  const start = (currentPage - 1) * PAGE_SIZE;
  const paged = filtered.slice(start, start + PAGE_SIZE);

  const list = document.getElementById('resultList');

  if (!paged.length) {
    list.innerHTML = `
      <div class="no-results">
        <div class="emoji">🔍</div>
        <p>該当するURLが見つかりませんでした</p>
      </div>`;
    document.getElementById('pagination').innerHTML = '';
    return;
  }

  list.innerHTML = paged.map((r, i) => renderItem(r, start + i)).join('');
  renderPagination(total);
}

function renderItem(r, idx) {
  const priorityLabel = { high: '🔴 高優先', medium: '🟡 中優先', low: '🟢 低優先' }[r.priority];
  const priorityClass = { high: 'priority-high', medium: 'priority-medium', low: 'priority-low' }[r.priority];

  const currentLen   = r.currentTitle.length;
  const optimizedLen = r.optimizedTitle.length;
  const maxLen       = parseInt(document.getElementById('maxTitleLen').value) || 32;

  const curLenClass  = currentLen  > maxLen ? 'warn' : 'ok';
  const optLenClass  = optimizedLen > maxLen ? 'warn' : 'ok';

  const topKwHtml = r.topKeywords.slice(0, 6).map(k =>
    `<span class="kw-chip top-kw" title="表示:${k.impressions.toLocaleString()} | 順位:${k.position.toFixed(1)} | CTR:${(k.ctr*100).toFixed(1)}%">
      ${escHtml(k.query)}
      <span class="kw-imp">${formatNum(k.impressions)}</span>
      <span class="kw-pos">📍${k.position.toFixed(1)}</span>
      <span class="kw-ctr">${(k.ctr*100).toFixed(1)}%</span>
    </span>`
  ).join('');

  const nearMissHtml = r.nearMissKws.slice(0, 4).map(k =>
    `<span class="kw-chip" title="2〜10位のキーワード">
      ⬆ ${escHtml(k.query)}
      <span class="kw-pos">📍${k.position.toFixed(1)}</span>
    </span>`
  ).join('');

  const reasonsHtml = r.reasons.map(rs =>
    `<span class="reason-tag">⚡ ${escHtml(rs)}</span>`
  ).join('');

  const safeId = 'r' + idx;

  return `
  <div class="result-item">
    <div class="result-item-header">
      <div class="url-info">
        <div class="url-path">${escHtml(r.url)}</div>
        <div class="url-metrics">
          <span class="metric">👁 <strong>${formatNum(r.totalImpressions)}</strong> 表示</span>
          <span class="metric">🖱 <strong>${formatNum(r.totalClicks)}</strong> クリック</span>
          <span class="metric">📊 <strong>${(r.avgCtr*100).toFixed(2)}%</strong> CTR</span>
          <span class="metric">📍 <strong>${r.avgPosition.toFixed(1)}</strong> 平均順位</span>
          <span class="metric">🔑 <strong>${r.queryCount}</strong> クエリ</span>
        </div>
      </div>
      <span class="priority-badge ${priorityClass}">${priorityLabel}</span>
    </div>

    <div class="reasons-row">${reasonsHtml}</div>

    <div class="title-comparison">
      <div class="title-box current">
        <div class="title-box-label">❌ 現在のタイトル（推定）</div>
        <div class="title-text">${escHtml(r.currentTitle)}</div>
        <div class="title-len ${curLenClass}">${currentLen}文字 ${currentLen > maxLen ? '⚠ 長すぎます' : '✓ 適切'}</div>
      </div>
      <div class="title-box optimized">
        <div class="title-box-label">✅ 最適化タイトル案</div>
        <div class="title-text">${escHtml(r.optimizedTitle)}</div>
        <div class="title-len ${optLenClass}">${optimizedLen}文字 ${optimizedLen > maxLen ? '⚠ 長すぎます' : '✓ 適切'}</div>
      </div>
    </div>

    <div class="kw-section">
      <div class="kw-label">🏆 上位キーワード（表示回数順）</div>
      <div class="kw-list">${topKwHtml}</div>
    </div>

    ${nearMissHtml ? `
    <div class="kw-section">
      <div class="kw-label">🎯 ニアミスキーワード（2〜10位）— タイトルに組み込むと効果大</div>
      <div class="kw-list">${nearMissHtml}</div>
    </div>` : ''}

    <div class="edit-area">
      <div class="edit-label">✏ タイトルを編集・コピー</div>
      <div class="edit-input-row">
        <input type="text" class="edit-title-input" id="edit_${safeId}"
          value="${escHtmlAttr(r.optimizedTitle)}"
          oninput="updateCharCount(this, 'count_${safeId}')">
        <button class="btn-copy" onclick="copyTitle('edit_${safeId}')">📋</button>
      </div>
      <div class="char-counter" id="count_${safeId}"></div>
    </div>
  </div>`;
}

function updateCharCount(input, countId) {
  const maxLen = parseInt(document.getElementById('maxTitleLen').value) || 32;
  const len    = input.value.length;
  const el     = document.getElementById(countId);
  if (!el) return;
  el.textContent = `${len}文字`;
  el.className   = 'char-counter ' + (len > maxLen ? 'warn' : len > maxLen - 5 ? 'mid' : 'ok');
}

// Initialize char counters after render
function initCharCounters() {
  const maxLen = parseInt(document.getElementById('maxTitleLen').value) || 32;
  document.querySelectorAll('.edit-title-input').forEach(input => {
    const id = input.id.replace('edit_', 'count_');
    const el = document.getElementById(id);
    if (!el) return;
    const len = input.value.length;
    el.textContent = `${len}文字`;
    el.className   = 'char-counter ' + (len > maxLen ? 'warn' : len > maxLen - 5 ? 'mid' : 'ok');
  });
}

// Hook into render
const _origRender = renderResults;

// ─── Pagination ───────────────────────────────────────────────────────────────
function renderPagination(total) {
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) {
    document.getElementById('pagination').innerHTML = '';
    return;
  }

  let html = `<span class="page-info">全 ${total} 件</span>`;
  html += `<button class="page-btn" onclick="goPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}>‹</button>`;

  const start = Math.max(1, currentPage - 2);
  const end   = Math.min(pages, currentPage + 2);

  if (start > 1) html += `<button class="page-btn" onclick="goPage(1)">1</button>`;
  if (start > 2) html += `<span class="page-info">…</span>`;

  for (let p = start; p <= end; p++) {
    html += `<button class="page-btn ${p === currentPage ? 'active' : ''}" onclick="goPage(${p})">${p}</button>`;
  }

  if (end < pages - 1) html += `<span class="page-info">…</span>`;
  if (end < pages)     html += `<button class="page-btn" onclick="goPage(${pages})">${pages}</button>`;

  html += `<button class="page-btn" onclick="goPage(${currentPage + 1})" ${currentPage === pages ? 'disabled' : ''}>›</button>`;

  document.getElementById('pagination').innerHTML = html;
  setTimeout(initCharCounters, 50);
}

function goPage(p) {
  currentPage = p;
  renderResults();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Filters ──────────────────────────────────────────────────────────────────
function setFilter(filter, btn) {
  currentFilter = filter;
  currentPage   = 1;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderResults();
}

function filterResults() {
  currentPage = 1;
  renderResults();
}

// ─── Copy ─────────────────────────────────────────────────────────────────────
function copyTitle(inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  navigator.clipboard.writeText(input.value).then(() => {
    const toast = document.getElementById('copySuccess');
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
  }).catch(() => {
    input.select();
    document.execCommand('copy');
  });
}

// ─── Export CSV ───────────────────────────────────────────────────────────────
function exportCSV() {
  if (!analysisResults.length) return;

  const BOM  = '\uFEFF';
  const rows = [
    ['URL', '現在のタイトル', '最適化タイトル案', '優先度', '平均順位', 'CTR(%)', '表示回数', 'クリック数', 'クエリ数', '理由'].join(','),
    ...analysisResults.map(r => [
      csvEsc(r.url),
      csvEsc(r.currentTitle),
      csvEsc(r.optimizedTitle),
      csvEsc({ high: '高', medium: '中', low: '低' }[r.priority]),
      r.avgPosition.toFixed(1),
      (r.avgCtr * 100).toFixed(2),
      r.totalImpressions,
      r.totalClicks,
      r.queryCount,
      csvEsc(r.reasons.join(' / ')),
    ].join(','))
  ];

  const blob = new Blob([BOM + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `seo_title_optimization_${today()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Progress helpers ─────────────────────────────────────────────────────────
function showProgress(visible) {
  document.getElementById('progressContainer').classList.toggle('visible', visible);
}

function setProgress(pct, text) {
  document.getElementById('progressFill').style.width = pct + '%';
  document.getElementById('progressText').textContent = text;
}

// ─── Utilities ────────────────────────────────────────────────────────────────
function escHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escHtmlAttr(s) {
  return String(s).replace(/"/g, '&quot;');
}

function csvEsc(s) {
  const str = String(s);
  return str.includes(',') || str.includes('"') || str.includes('\n')
    ? `"${str.replace(/"/g, '""')}"`
    : str;
}

function formatNum(n) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000)    return (n / 1000).toFixed(1) + 'K';
  return n.toLocaleString();
}

function today() {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '');
}
