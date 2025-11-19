/*
 * =================================================================
 * V15 终极版：Google Sheets 后端
 * =================================================================
 */

// ⬇️⬇️⬇️ 请把你的 Google Web App URL 填在这里 ⬇️⬇️⬇️
const GOOGLE_SCRIPT_URL = 'https://script.googleusercontent.com/macros/echo?user_content_key=AehSKLgRqlZyuoZbb5nUxhOh3FXRIlQqe2PXuxDmfKWjznWutZKuEzi1ycHKHxyuJT9_Qrp4ec7Furm5zgLxF1IoCpBhLu60EyycAVXee7koUm8Xv7lwlCkNOQ7dOIcbMJ1XguF8TP0-Cci-Q4bcNRQrNV51T1C9hPTrThIJrcT2Ls4boUrMqE4iD4e4vBaaTgqYhaD2EIkzUdRDdwqjuxMLZWNAXe5ybkTTRGlwplV1XCQ448UmfPywbHUtPEC18eivU5wMOrQO6dUFjjFm7m-K2YToBOvKjA&lib=MqFhx4FUOkb8YB8XnLb0Wcd_JTmCnSgwC';

// 1. "同步"按钮
const syncButton = document.getElementById('sync-button');
// 2. "手动输入"区
const manualInput = document.getElementById('manual-input');
const manualSaveButton = document.getElementById('manual-save');
// 3. "魔法卡片"区
const modalBackdrop = document.getElementById('modal-backdrop');
const clipboardContent = document.getElementById('clipboard-content');
const modalSaveButton = document.getElementById('modal-save');
const modalCancelButton = document.getElementById('modal-cancel');
// 4. "历史记录"区
const refreshButton = document.getElementById('refresh-button');

/*
 * --- 核心功能 1: 保存到 Google Sheets ---
 */
async function saveToGoogle(content) {
    console.log('正在保存:', content);

    // 准备数据：告诉后端这是一个 "create" (保存) 动作
    // 注意：Google Script 需要 text/plain 避免跨域预检问题，但内容是 JSON 字符串
    const payload = {
        action: "create",
        content: content
    };

    try {
        const response = await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            // 使用 text/plain 是为了防止 Google 的跨域(CORS)报错，脚本里我们会解析它
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            console.log('保存成功!');
            hideModal();
            manualInput.value = '';
            alert('保存成功！');
            loadHistory(); // 刷新列表
        } else {
            alert('保存失败! Google 服务器没响应。');
        }
    } catch (error) {
        console.error('网络错误:', error);
        alert('保存失败! 请检查网络。');
    }
}

/*
 * --- 核心功能 2: 从 Google Sheets 删除 ---
 */
async function deleteFromGoogle(rowId) {
    console.log('正在删除行号:', rowId);

    if (!confirm('你确定要删除这条灵感吗？')) return;

    const payload = {
        action: "delete",
        id: rowId
    };

    try {
        const response = await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            console.log('删除成功!');
            loadHistory(); // 立刻刷新，获取最新的行号
        } else {
            alert('删除失败!');
        }
    } catch (error) {
        console.error('错误:', error);
        alert('删除失败!');
    }
}

/*
 * --- 核心功能 3: 加载历史 ---
 */
async function loadHistory() {
    const container = document.getElementById('history-container');
    container.innerHTML = '<p class="loading-text">正在从 Google 表格加载...</p>';

    try {
        // GET 请求
        const response = await fetch(GOOGLE_SCRIPT_URL);
        const data = await response.json();

        container.innerHTML = ''; // 清空

        // data.records 是我们在 GAS 里定义的格式
        // 注意：我们要倒序显示 (最新的在上面)，所以用 .reverse()
        const records = data.records.reverse();

        if (records.length === 0) {
            container.innerHTML = '<p class="loading-text">还没有灵感，快去捕捉吧！</p>';
            return;
        }

        records.forEach(record => {
            const content = record.fields.Content;
            const id = record.id; // 这是行号

            const itemDiv = document.createElement('div');
            itemDiv.className = 'history-item';

            const textP = document.createElement('p');
            textP.textContent = content;

            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-button';
            deleteBtn.textContent = '删除';

            deleteBtn.addEventListener('click', () => {
                deleteFromGoogle(id);
            });

            itemDiv.appendChild(textP);
            itemDiv.appendChild(deleteBtn);
            container.appendChild(itemDiv);
        });

    } catch (error) {
        console.error('加载出错:', error);
        container.innerHTML = '<p class="loading-text" style="color: red;">加载失败，请检查网络。</p>';
    }
}

/*
 * --- 辅助功能: 剪贴板与交互 ---
 */
async function checkClipboard() {
    try {
        const text = await navigator.clipboard.readText();
        if (!text || text.trim() === '') {
            alert('你的剪贴板是空的！');
            return;
        }
        showModal(text);
    } catch (error) {
        console.warn('读取失败:', error.message);
        alert('无法读取剪贴板，请允许权限。');
    }
}

function showModal(content) {
    clipboardContent.textContent = content;
    modalBackdrop.style.display = 'flex';
}

function hideModal() {
    modalBackdrop.style.display = 'none';
}

/*
 * --- 事件绑定 ---
 */

// 1. 同步按钮
syncButton.addEventListener('click', checkClipboard);

// 2. 魔法卡片按钮
modalSaveButton.addEventListener('click', () => {
    const content = clipboardContent.textContent;
    saveToGoogle(content);
});
modalCancelButton.addEventListener('click', hideModal);

// 3. 手动保存按钮
manualSaveButton.addEventListener('click', () => {
    const content = manualInput.value;
    if (content) saveToGoogle(content);
});

// 4. 刷新按钮
refreshButton.addEventListener('click', loadHistory);

// 5. 自动刷新 (可见性改变时)
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        loadHistory();
    }
});

// 6. 页面加载
window.addEventListener('load', loadHistory);