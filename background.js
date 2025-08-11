// Background Service Worker
console.log('[Background] Jira Helper 백그라운드 스크립트 실행됨');

// Claude AI API 호출을 백그라운드에서 처리
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CLAUDE_API_CALL') {
    handleClaudeAPICall(message.data)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    
    // 비동기 응답을 위해 true 반환
    return true;
  }
});

// Claude AI API 호출 함수
async function handleClaudeAPICall(requestData) {
  const { apiKey, prompt } = requestData;
  
  try {
    console.log('[Background] Claude API 호출 시작...');
    
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20240620',
        max_tokens: 4000,
        messages: [{
          role: 'user',
          content: prompt
        }]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[Background] API 응답 오류:', response.status, errorText);
      throw new Error(`API 호출 실패: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('[Background] API 호출 성공');
    
    return data;
    
  } catch (error) {
    console.error('[Background] API 호출 중 오류:', error);
    throw error;
  }
}

chrome.runtime.onInstalled.addListener(() => {
  console.log("Jira Helper with Claude AI installed");
});

// 향후 필요 시: 커맨드, 컨텍스트 메뉴, 알람 등 백그라운드 로직 추가
