async function loadOptions() {
  const { defaultProjectKey } = await chrome.storage.sync.get({ defaultProjectKey: "" });
  const input = document.getElementById("defaultProjectKey");
  input.value = defaultProjectKey || "";
}

async function saveOptions() {
  const value = document.getElementById("defaultProjectKey").value.trim();
  await chrome.storage.sync.set({ defaultProjectKey: value });
  const status = document.getElementById("status");
  status.textContent = " 저장됨";
  setTimeout(() => (status.textContent = ""), 1200);
}

document.getElementById("save").addEventListener("click", saveOptions);
loadOptions();
