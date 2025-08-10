async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function requestIssueKey(tabId) {
  try {
    const response = await chrome.tabs.sendMessage(tabId, { type: "GET_ISSUE_KEY" });
    return response && response.issueKey ? response.issueKey : null;
  } catch (err) {
    return null;
  }
}

async function render() {
  const urlEl = document.getElementById("url");
  const issueKeyEl = document.getElementById("issueKey");
  const tab = await getActiveTab();
  urlEl.textContent = tab?.url || "(알 수 없음)";

  const issueKey = await requestIssueKey(tab.id);
  issueKeyEl.textContent = issueKey || "(감지되지 않음)";
}

document.getElementById("refresh").addEventListener("click", render);
render();
