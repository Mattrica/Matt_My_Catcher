/*
 * -----------------------------------------------------------------
 * 步骤 4.1： 填入你的“三把钥匙”
 * -----------------------------------------------------------------
 */
const AIRTABLE_API_KEY = ''; 
const AIRTABLE_BASE_ID = 'appTzNoYHYzWG5Kne';
const AIRTABLE_TABLE_NAME = 'Ideas'; // 确保这和你的表格名一致!

// 这是 Airtable API 的固定地址
const AIRTABLE_URL = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_NAME}`;

/*
 * -----------------------------------------------------------------
 * 步骤 4.2： 找到 HTML 里的“元素”
 * -----------------------------------------------------------------
 */
const manualInput = document.getElementById('manual-input');
const manualSaveButton = document.getElementById('manual-save');

const modalBackdrop = document.getElementById('modal-backdrop');
const clipboardContent = document.getElementById('clipboard-content');
const modalSaveButton = document.getElementById('modal-save');
const modalCancelButton = document.getElementById('modal-cancel');

// 用一个变量来存储“刚刚”保存过的内容，防止重复提示

/*
 * -----------------------------------------------------------------
 * 步骤 4.3： 核心功能 1 - "保存到 Airtable" (V2)
 * -----------------------------------------------------------------
 */
async function saveToAirtable(content) {
    console.log('正在保存:', content);

    const dataToSend = {
        "records": [ { "fields": { "Content": content } } ]
    };

    try {
        const response = await fetch(AIRTABLE_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${AIRTABLE_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dataToSend)
        });

        if (response.ok) {
            console.log('保存成功!');
            // 'lastClipboardContent = content;' ⬅️ 这行被删掉了
            hideModal();
            manualInput.value = '';
            alert('保存成功！');
            loadHistory(); // 刷新列表 (这行是对的)

        } else {
            const errorData = await response.json();
            console.error('Airtable API 错误:', errorData);
            alert('保存失败! 检查 F12 控制台的错误信息。');
        }
    } catch (error) {
        console.error('网络错误:', error);
        alert('保存失败! 检查你的网络连接。');
    }
}

/*
 * -----------------------------------------------------------------
 * 步骤 4.4： 核心功能 2 - "检查剪贴板" (V2)
 * -----------------------------------------------------------------
 */
async function checkClipboard() {
    try {
        const text = await navigator.clipboard.readText();

        // ⬇️⬇️⬇️ 【V9 核心修复】 ⬇️⬇️⬇️
        //
        // "哨兵"被枪毙了！
        // 我们只检查“剪贴板是不是空的”，
        // 我们再也不管 "text === lastClipboardContent" 了！
        //
        if (!text || text.trim() === '') {
            console.log('剪贴板是空的。');
            alert('你的剪贴板是空的！'); // 给个提示
            return;
        }

        // 只要不是空的，就“立刻”显示！
        console.log('检测到新内容:', text);
        showModal(text);

    } catch (error) {
        console.warn('读取剪贴板失败 (可能未获授权):', error.message);
        // (这个 catch 不变, 是对的)
    }
}

/*
 * -----------------------------------------------------------------
 * 步骤 4.5： 辅助功能 - "显示/隐藏 Modal"
 * -----------------------------------------------------------------
 */
function showModal(content) {
    clipboardContent.textContent = content; // 把内容放进卡片
    modalBackdrop.style.display = 'flex'; // **关键：** CSS 从 'none' 变为 'flex'
}

function hideModal() {
    modalBackdrop.style.display = 'none'; // **关键：** 隐藏卡片
}

/*
 * -----------------------------------------------------------------
 * 步骤 4.6： 绑定“事件” (V3)
 * -----------------------------------------------------------------
 */

// 1. “同步”按钮 (这是我们的新“扳机”)
const syncButton = document.getElementById('sync-button');

// 【平台修复】
// ⬇️⬇️⬇️ 'mouseup' 换回 'click' (这才能在手机上用) ⬇️⬇️⬇️
syncButton.addEventListener('click', checkClipboard);


// 2. “魔法卡片”上的按钮
modalSaveButton.addEventListener('click', () => {
    const content = clipboardContent.textContent;
    saveToAirtable(content);
});

modalCancelButton.addEventListener('click', () => {
    // ⬇️⬇️⬇️ '哨兵' 也从这里删掉了 ⬇️⬇️⬇️
    hideModal();
});

// 3. “备用”的手动输入区
manualSaveButton.addEventListener('click', () => {
    const content = manualInput.value;
    if (content) {
        saveToAirtable(content);
    }
});

// 4. 页面加载时，自动加载历史
window.addEventListener('load', loadHistory);
// (在 loadHistory 这行的下面...)

// 【V10 核心修复】
// 监听“可见性”变化。
// 只要 App 从“隐藏” -> “可见” (比如你切回 App)
// 就立刻执行“加载历史”
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        loadHistory();
    }
});
// (在 V10 那个 visibilitychange 的下面...)

// 【V11 核心修复】
// 绑定“刷新”按钮
const refreshButton = document.getElementById('refresh-button');
refreshButton.addEventListener('click', loadHistory);
/*
 * -----------------------------------------------------------------
 * 步骤 4.7： (V3 洁癖版) - "加载历史 (跳过空值)"
 * -----------------------------------------------------------------
 */
async function loadHistory() {
    const container = document.getElementById('history-container');
    container.innerHTML = '<p class="loading-text">正在加载...</p>';

    try {
        const response = await fetch(`${AIRTABLE_URL}?sort[0][field]=Date&sort[0][direction]=desc`, {
            headers: { 'Authorization': `Bearer ${AIRTABLE_API_KEY}` }
        });

        if (!response.ok) { throw new Error('加载失败了。'); }

        const data = await response.json();
        container.innerHTML = ''; // 清空“加载中”

        data.records.forEach(record => {

            // ⬇️⬇️⬇️ 【这就是 V3 的核心修复】 ⬇️⬇️⬇️
            //
            // 检查：这个 record 里的 "fields" 里的 "Content"
            // 它是否存在？并且，它（去掉空格后）是不是不等于“空”？
            //
            if (record.fields.Content && record.fields.Content.trim() !== '') {

                // 【只有通过了检查，才允许画卡片！】

                const content = record.fields.Content;
                const id = record.id;

                // 2. 创建“卡片” (div)
                const itemDiv = document.createElement('div');
                itemDiv.className = 'history-item';

                // 3. 创建“文本” (p)
                const textP = document.createElement('p');
                textP.textContent = content;

                // 4. 创建“删除按钮” (button)
                const deleteBtn = document.createElement('button');
                deleteBtn.className = 'delete-button';
                deleteBtn.textContent = '删除';

                // 5. 绑定“删除”事件
                deleteBtn.addEventListener('click', () => {
                    deleteFromAirtable(id);
                });

                // 6. 组装
                itemDiv.appendChild(textP);
                itemDiv.appendChild(deleteBtn);

                // 7. 塞进容器
                container.appendChild(itemDiv);

            } // ⬅️ 如果 if 检查失败 (内容是空的), "forEach" 循环
              // 会“默默地”跳过这一条，啥也不干。

        });

    } catch (error) {
        console.error('加载历史时出错:', error);
        container.innerHTML = '<p class="loading-text" style="color: red;">加载失败，请检查网络或 API Key。</p>';
    }
}
// 页面一加载，就立刻执行“加载历史”
window.addEventListener('load', loadHistory);
/*
 * -----------------------------------------------------------------
 * 步骤 4.8： 新功能 - "从 Airtable 删除"
 * -----------------------------------------------------------------
 */
async function deleteFromAirtable(recordId) {
    console.log('正在删除 ID:', recordId);

    // 确认一下，防止手滑
    if (!confirm('你确定要删除这条灵感吗？')) {
        console.log('用户取消了删除。');
        return; // 用户点了“取消”，函数停止
    }

    try {
        // "打电话" (Fetch)
        // 1. URL 变了：必须是 `.../表格名/记录ID`
        // 2. Method 变了：必须是 'DELETE'
        const response = await fetch(`${AIRTABLE_URL}/${recordId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${AIRTABLE_API_KEY}`
                // DELETE 请求不需要 'Content-Type' 或 'body'
            }
        });

        if (response.ok) {
            console.log('删除成功!');
            // 删除成功后，我们“立刻”刷新列表
            loadHistory();
        } else {
            // 如果权限错了，会在这里失败
            const errorData = await response.json();
            console.error('Airtable API 错误:', errorData);
            alert('删除失败! 检查 F12 控制台。');
        }
    } catch (error) {
        console.error('网络错误:', error);
        alert('删除失败! 检查你的网络连接。');
    }
}