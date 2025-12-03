// --- 配置您的試算表資訊 ---
const SPREADSHEET_ID = '1753UK7LDkZQnhGp2Ph8b4RQi5p1QQVOH9gciz-lZDzo'; 
const API_KEY = 'AIzaSyAJy0XHM_SkQqrWVhvFUtWPZSxd3fkpMcM'; 
const SHEET_NAME = 'Sheet1'; // 請確認您的工作表名稱
// 我們需要讀取 J2 (標題) 和 B2 開始的資料
const RANGE_TITLE = `${SHEET_NAME}!J2`;
const RANGE_DATA = `${SHEET_NAME}!B2:G`; 
// ------------------------------

const itemsPerPage = 10;
let allDanceData = [];

// 使用 Google API 用戶端程式庫來抓取資料
function initClient() {
    gapi.client.init({
        apiKey: API_KEY,
        discoveryDocs: ["sheets.googleapis.com"],
    }).then(() => {
        console.log("Google API client initialized.");
        fetchGoogleSheetsData();
    }).catch(err => {
        console.error("Error initializing GAPI client:", err);
        document.getElementById('main-header').textContent = 'API 初始化失敗。';
    });
}

async function fetchGoogleSheetsData() {
    try {
        // 1. 抓取標題
        const titleResponse = await gapi.client.sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: RANGE_TITLE,
        });
        const title = titleResponse.result.values ? titleResponse.result.values[0][0] : "土風舞影片列表";
        document.getElementById('main-header').textContent = title;
        document.getElementById('page-title').textContent = title;

        // 2. 抓取主要資料
        const dataResponse = await gapi.client.sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: RANGE_DATA,
        });
        
        const values = dataResponse.result.values;

        if (!values || values.length === 0) {
            document.getElementById('content-container').textContent = '試算表中沒有資料。';
            return;
        }

        allDanceData = values.map(row => ({
            // 確保欄位對應正確: B(0), C(1), D(2), E(3), F(4), G(5)
            seq: row,       // B欄位 (舞碼序號)
            name: row,      // C欄位 (舞碼名稱)
            country: row,   // D欄位 (國家名稱)
            form: row,      // E欄位 (舞蹈形式)
            link1: row,     // F欄位 (影片連結1)
            link2: row || ''// G欄位 (影片連結2, 可能為空)
        }));

        generateContent();
        showPage(1); // 預設顯示第一頁

    } catch (error) {
        console.error("Fetch error:", error);
        document.getElementById('main-header').textContent = '載入資料失敗：請檢查 API 金鑰、試算表 ID 和共用設定。';
    }
}

// 根據您的需求，將資料分頁並渲染到 HTML 中
function generateContent() {
    const container = document.getElementById('content-container');
    container.innerHTML = '';
    const pageCount = Math.ceil(allDanceData.length / itemsPerPage);

    for (let i = 0; i < pageCount; i++) {
        const pageDiv = document.createElement('div');
        pageDiv.id = 'page' + (i + 1);
        pageDiv.classList.add('page-content');

        const startIdx = i * itemsPerPage;
        const endIdx = startIdx + itemsPerPage;
        const pageData = allDanceData.slice(startIdx, endIdx);

        pageData.forEach(item => {
            const itemDiv = document.createElement('div');
            itemDiv.classList.add('dance-item');
            itemDiv.innerHTML = `
              <h3>[${item.seq}] ${item.name}</h3>
              <p><strong>國家:</strong> ${item.country}</p>
              <p><strong>形式:</strong> ${item.form}</p>
              <div class="video-container">
                <iframe src="www.youtube.com{extractVideoId(item.link1)}" frameborder="0" allowfullscreen></iframe>
                ${item.link2 ? `<br><iframe src="www.youtube.com{extractVideoId(item.link2)}" frameborder="0" allowfullscreen></iframe>` : ''}
              </div>
            `;
            pageDiv.appendChild(itemDiv);
        });
        container.appendChild(pageDiv);
    }
    generatePagination(pageCount);
}

// 產生分頁按鈕
function generatePagination(pageCount) {
    const paginationDiv = document.getElementById('pagination');
    paginationDiv.innerHTML = '';
    for (let i = 1; i <= pageCount; i++) {
        const button = document.createElement('button');
        button.textContent = '頁面 ' + i;
        button.onclick = () => showPage(i);
        paginationDiv.appendChild(button);
    }
}

// 顯示特定頁面內容
function showPage(pageNumber) {
    const pages = document.querySelectorAll('.page-content');
    pages.forEach(page => {
        page.classList.remove('active');
    });
    const activePage = document.getElementById('page' + pageNumber);
    if (activePage) {
        activePage.classList.add('active');
    }
    // 更新按鈕的 active 狀態
    const buttons = document.querySelectorAll('.pagination button');
    buttons.forEach(button => {
        button.classList.remove('active');
        if (button.textContent === '頁面 ' + pageNumber) {
            button.classList.add('active');
        }
    });
}

// 從 YouTube URL 中提取影片 ID
function extractVideoId(url) {
    if (!url) return '';
    const videoIdMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?]+)/);
    // 允許在 iframe 中播放需要 embed 路徑
    return videoIdMatch && videoIdMatch[1] ? videoIdMatch[1] : '';
}

// 頁面載入時，先載入 Google API 腳本，然後初始化客戶端
window.onload = function() {
    gapi.load('client', initClient);
};

