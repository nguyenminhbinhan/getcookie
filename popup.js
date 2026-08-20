const SAVED_ACCOUNTS_KEY = "binhAnSavedFacebookAccounts";
let currentTab;
let currentCookies = [];

function element(id) {
  return document.getElementById(id);
}

function isWebUrl(url) {
  try {
    const protocol = new URL(url).protocol;
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function showStatus(message, error = false) {
  const status = element("status");
  status.textContent = message;
  status.className = error ? "error" : "success";
}

function requireCurrentWebTab() {
  if (!currentTab || !isWebUrl(currentTab.url)) {
    throw new Error("Hãy mở một website HTTP hoặc HTTPS trước.");
  }
  return currentTab.url;
}

function formatCookies(cookies) {
  return cookies.map(({ name, value }) => `${name}=${value}`).join("; ");
}

function parseCookies(text) {
  return text.split(";").map((part) => {
    const separator = part.indexOf("=");
    if (separator < 1) throw new Error(`Cookie không hợp lệ: ${part}`);
    return {
      name: part.slice(0, separator).trim(),
      value: part.slice(separator + 1).trim()
    };
  }).filter(({ name }) => name);
}

function loadCookies() {
  try {
    const url = requireCurrentWebTab();
    chrome.cookies.getAll({ url }, (cookies) => {
      if (chrome.runtime.lastError) {
        showStatus(chrome.runtime.lastError.message, true);
        return;
      }
      currentCookies = cookies || [];
      element("cookieText").value = formatCookies(currentCookies);
      const currentUrl = new URL(url);
      element("currentSite").textContent = currentUrl.hostname;
      element("currentUrl").textContent = currentUrl.origin;
      showStatus(`${currentCookies.length} cookie đang có trên trang.`);
    });
  } catch (error) {
    showStatus(error.message, true);
  }
}

function importCookies() {
  try {
    const url = requireCurrentWebTab();
    const cookies = parseCookies(element("cookieText").value);
    if (cookies.length === 0) throw new Error("Chưa có cookie để nhập.");
    const hostname = new URL(url).hostname;
    if (!window.confirm(`Ghi ${cookies.length} cookie vào ${hostname}?`)) return;
    let completed = 0;
    cookies.forEach((cookie) => {
      chrome.cookies.set({ url, name: cookie.name, value: cookie.value, path: "/" }, () => {
        completed += 1;
        if (chrome.runtime.lastError) {
          showStatus(chrome.runtime.lastError.message, true);
        } else if (completed === cookies.length) {
          loadCookies();
          showStatus(`${completed} cookie đã được nhập.`);
        }
      });
    });
  } catch (error) {
    showStatus(error.message, true);
  }
}

function clearCookies() {
  try {
    const url = requireCurrentWebTab();
    chrome.cookies.getAll({ url }, (cookies) => {
      cookies.forEach((cookie) => {
        chrome.cookies.remove({ url, name: cookie.name, storeId: cookie.storeId });
      });
      element("cookieText").value = "";
      showStatus("Đã yêu cầu xóa cookie của trang hiện tại.");
    });
  } catch (error) {
    showStatus(error.message, true);
  }
}

function getSavedAccounts() {
  return JSON.parse(localStorage.getItem(SAVED_ACCOUNTS_KEY) || "[]");
}

function saveAccount() {
  const name = window.prompt("Tên nhận diện tài khoản:");
  if (!name) return;
  const accounts = getSavedAccounts();
  accounts.push({ name, cookie: element("cookieText").value });
  localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(accounts));
  renderAccounts();
  showStatus("Đã lưu cục bộ trên trình duyệt này.");
}

function renderAccounts() {
  const list = element("accountList");
  const accounts = getSavedAccounts();
  list.replaceChildren();
  accounts.forEach((account, index) => {
    const row = document.createElement("div");
    row.className = "account";
    const loadButton = document.createElement("button");
    loadButton.textContent = account.name;
    loadButton.onclick = () => {
      element("cookieText").value = account.cookie;
      showStatus("Đã nạp cookie vào ô soạn thảo, chưa ghi vào trình duyệt.");
    };
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "Xóa";
    deleteButton.onclick = () => {
      accounts.splice(index, 1);
      localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(accounts));
      renderAccounts();
    };
    row.append(loadButton, deleteButton);
    list.append(row);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    currentTab = tabs[0];
    loadCookies();
    
  });
  element("reloadButton").onclick = loadCookies;
  element("importButton").onclick = importCookies;
  element("saveButton").onclick = saveAccount;
  element("clearButton").onclick = clearCookies;
  renderAccounts();
});
