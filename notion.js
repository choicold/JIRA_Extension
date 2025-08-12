document.addEventListener('DOMContentLoaded', () => {
    const notionQueryInput = document.getElementById('notionQuery');
    const searchNotionButton = document.getElementById('searchNotion');
    const notionResultsDiv = document.getElementById('notionResults');
    const notionSuggestionsDiv = document.getElementById('notionSuggestions');

    // Placeholder values - replace with actual Notion API Key and Database ID
    const NOTION_API_KEY = 'secret_JoF9lDaSv9B3T2Z7GYYKEmALz5kLLDPSRGjjJXrv5Yo'; // e.g., 'secret_YOUR_SECRET_TOKEN'
    const NOTION_DATABASE_ID = 'fcfed78be149432baf4bf31927786266'; // e.g., 'a1b2c3d4-e5f6-7890-1234-567890abcdef'

    // Function to fetch data from Notion (now via background script)
    async function fetchNotionData(query = '', pageSize = 10) {
        const filter = query ? {
            property: 'Name', // Assuming 'Name' is the title property
            title: {
                contains: query
            }
        } : undefined; // No filter if query is empty

        const sorts = [
            {
                property: 'Date', // Assuming 'Date' is a date property
                direction: 'descending'
            }
        ];

        const requestBody = JSON.stringify({
            filter: filter,
            sorts: sorts,
            page_size: pageSize
        });

        try {
            const response = await new Promise((resolve, reject) => {
                chrome.runtime.sendMessage({
                    type: 'fetchNotion',
                    url: `https://api.notion.com/v1/databases/${NOTION_DATABASE_ID}/query`,
                    options: {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${NOTION_API_KEY}`,
                            'Notion-Version': '2022-06-28',
                            'Content-Type': 'application/json'
                        },
                        body: requestBody
                    }
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        return reject(chrome.runtime.lastError);
                    }
                    resolve(response);
                });
            });

            if (!response.success) {
                throw new Error(`Notion API error: ${response.error}`);
            }
            
            return response.data.results; // Return the array of Notion pages
        } catch (error) {
            console.error('Error fetching Notion data:', error);
            notionResultsDiv.innerHTML = `데이터 로드 실패: ${error.message}`;
            return [];
        }
    }

    // Function to fetch content of a Notion page
    async function fetchPageContent(pageId) {
        try {
            const response = await new Promise((resolve, reject) => {
                chrome.runtime.sendMessage({
                    type: 'fetchNotion',
                    url: `https://api.notion.com/v1/blocks/${pageId}/children`,
                    options: {
                        method: 'GET',
                        headers: {
                            'Authorization': `Bearer ${NOTION_API_KEY}`,
                            'Notion-Version': '2022-06-28'
                        }
                    }
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        return reject(chrome.runtime.lastError);
                    }
                    resolve(response);
                });
            });

            if (!response.success) {
                throw new Error(`Notion API error: ${response.error}`);
            }

            let content = '';
            for (const block of response.data.results) {
                if (block.type === 'paragraph' && block.paragraph.rich_text.length > 0) {
                    content += block.paragraph.rich_text.map(textPart => textPart.plain_text).join('') + '\n';
                } else if (block.type === 'heading_1' && block.heading_1.rich_text.length > 0) {
                    content += block.heading_1.rich_text.map(textPart => textPart.plain_text).join('') + '\n';
                } else if (block.type === 'heading_2' && block.heading_2.rich_text.length > 0) {
                    content += block.heading_2.rich_text.map(textPart => textPart.plain_text).join('') + '\n';
                } else if (block.type === 'heading_3' && block.heading_3.rich_text.length > 0) {
                    content += block.heading_3.rich_text.map(textPart => textPart.plain_text).join('') + '\n';
                } else if (block.type === 'bulleted_list_item' && block.bulleted_list_item.rich_text.length > 0) {
                    content += '- ' + block.bulleted_list_item.rich_text.map(textPart => textPart.plain_text).join('') + '\n';
                } else if (block.type === 'numbered_list_item' && block.numbered_list_item.rich_text.length > 0) {
                    content += '1. ' + block.numbered_list_item.rich_text.map(textPart => textPart.plain_text).join('') + '\n';
                } else if (block.type === 'to_do' && block.to_do.rich_text.length > 0) {
                    content += '- [ ] ' + block.to_do.rich_text.map(textPart => textPart.plain_text).join('') + '\n';
                }
                // Add more block types as needed
            }
            return content;
        } catch (error) {
            console.error('Error fetching Notion page content:', error);
            return '';
        }
    }

    // Function to render suggestions (remains the same)
    function renderSuggestions(pages) {
        notionSuggestionsDiv.innerHTML = ''; // Clear previous suggestions
        if (pages.length === 0) {
            notionSuggestionsDiv.style.display = 'none';
            return;
        }

        const ul = document.createElement('ul');
        ul.classList.add('notion-suggestions-list'); // Add a class for styling

        pages.forEach(page => {
            const titleProperty = page.properties.Name?.title[0]?.plain_text || 'Untitled'; // Get title
            const li = document.createElement('li');
            li.textContent = titleProperty;
            li.dataset.title = titleProperty; // Store title for easy access
            li.classList.add('notion-suggestion-item'); // Add a class for styling

            li.addEventListener('click', () => {
                notionQueryInput.value = li.dataset.title;
                notionSuggestionsDiv.style.display = 'none'; // Hide suggestions
            });
            ul.appendChild(li);
        });
        notionSuggestionsDiv.appendChild(ul);
        notionSuggestionsDiv.style.display = 'block'; // Show suggestions
    }

    // Event listener for input focus (remains the same)
    notionQueryInput.addEventListener('focus', async () => {
        if (notionQueryInput.value === '') {
            const recentPages = await fetchNotionData('', 10); // Fetch 10 recent items
            renderSuggestions(recentPages);
        }
    });

    // Event listener for input changes (typing) (remains the same)
    notionQueryInput.addEventListener('input', async () => {
        const query = notionQueryInput.value;
        if (query.length > 0) {
            const filteredPages = await fetchNotionData(query, 20); // Fetch more if typing
            renderSuggestions(filteredPages);
        }
    });

    // Hide suggestions when clicking outside (remains the same)
    document.addEventListener('click', (event) => {
        if (!notionSuggestionsDiv.contains(event.target) && event.target !== notionQueryInput) {
            notionSuggestionsDiv.style.display = 'none';
        }
    });

    searchNotionButton.addEventListener('click', async () => {
        const query = notionQueryInput.value;
        if (!query) {
            alert('검색어를 입력해주세요.');
            return;
        }

        notionResultsDiv.innerHTML = '검색 중...';
        const searchResults = await fetchNotionData(query, 20); // Limit to 20 results to avoid being too slow

        if (searchResults.length > 0) {
            let resultsHtml = '<h3>검색 결과:</h3><ul>';
            notionResultsDiv.innerHTML = resultsHtml + '<li>결과를 불러오는 중...</li></ul>'; // Initial feedback

            let finalResultsHtml = '';
            for (const page of searchResults) {
                const title = page.properties.Name?.title[0]?.plain_text || 'Untitled';
                const content = await fetchPageContent(page.id);
                const previewContent = content.substring(0, 100).replace(/\n/g, ' '); // 100 chars, newlines replaced

                finalResultsHtml += `
                    <li data-page-id="${page.id}" style="cursor: pointer; padding: 10px; border-bottom: 1px solid #eee; transition: background-color 0.2s;" onmouseover="this.style.backgroundColor='#f0f0f0'" onmouseout="this.style.backgroundColor='transparent'">
                        <strong>${title}</strong>
                        <p style="font-size: 0.9em; color: #555; margin: 5px 0 0 0;">
                            ${previewContent}...
                        </p>
                        <small style="color: #007bff; font-weight: bold;">클릭하여 데이터 정제 탭으로 보내기</small>
                    </li>`;
            }
            notionResultsDiv.innerHTML = '<h3>검색 결과:</h3><ul>' + finalResultsHtml + '</ul>';


            // Add click listener to the results list
            notionResultsDiv.querySelector('ul').addEventListener('click', async (event) => {
                const li = event.target.closest('li');
                if (li && li.dataset.pageId) {
                    const pageId = li.dataset.pageId;
                    const originalHtml = li.innerHTML;
                    li.innerHTML = '<em><b>페이지 전체 내용을 불러와 처리 중입니다...</b></em>';
                    
                    const content = await fetchPageContent(pageId);
                    
                    try {
                        // Use Claude AI to process the content properly
                        li.innerHTML = '<em><b>🤖 Claude AI로 데이터 정제 중...</b></em>';
                        
                        // Get API key from config or localStorage
                        const apiKey = getClaudeApiKey();
                        if (!apiKey) {
                            throw new Error('Claude API 키가 설정되지 않았습니다.');
                        }
                        
                        // Initialize DataRefinerManager and process content
                        const refinerManager = new DataRefinerManager(apiKey);
                        const visualizationData = await refinerManager.processTranscriptForVisualization(content);
                        
                        // Update visualization directly
                        if (typeof updateVisualizationData === 'function') {
                            updateVisualizationData(visualizationData);
                            li.innerHTML = originalHtml;
                            notionResultsDiv.innerHTML = `<p style="color: green; font-weight: bold; padding: 10px; background: #e8f5e8; border-radius: 5px;">✅ <b>${li.querySelector('strong').textContent}</b> 페이지가 Claude AI로 정제되어 시각화 그래프가 생성되었습니다!</p>`;
                        } else {
                            // Fallback: save to storage for iframe communication
                            chrome.storage.local.set({ notionPageContent: content }, () => {
                                li.innerHTML = originalHtml;
                                notionResultsDiv.innerHTML = `<p style="color: orange; padding: 10px;">⚠️ <b>${li.querySelector('strong').textContent}</b> 페이지 내용이 저장되었습니다. 페이지를 새로고침해주세요.</p>`;
                            });
                        }
                    } catch (error) {
                        console.error('Error processing Notion content with Claude AI:', error);
                        li.innerHTML = originalHtml;
                        let errorMessage = '오류: Claude AI 처리에 실패했습니다.';
                        if (error.message.includes('API')) {
                            errorMessage += ' API 키를 확인해주세요.';
                        }
                        notionResultsDiv.innerHTML = `<p style="color: red; padding: 10px; background: #ffebee; border-radius: 5px;">❌ ${errorMessage}</p>`;
                    }
                }
            });

        } else {
            notionResultsDiv.innerHTML = '검색 결과가 없습니다.';
        }
    });

    // Function to process Notion content into visualization data
    function processNotionContentToVisualization(content) {
        // Simple text processing to extract keywords and relationships
        const lines = content.split('\n').filter(line => line.trim());
        const nodes = [];
        const links = [];
        
        // Extract main topics and create nodes
        const keywords = new Set();
        const topics = [];
        
        lines.forEach((line, index) => {
            const cleanLine = line.trim();
            if (cleanLine.length > 10) { // Ignore very short lines
                // Extract potential keywords (words longer than 3 characters)
                const words = cleanLine.split(/[\s,\.\-:;]+/)
                    .filter(word => word.length > 3)
                    .map(word => word.toLowerCase());
                
                words.forEach(word => keywords.add(word));
                topics.push({ id: `topic_${index}`, text: cleanLine, line: index });
            }
        });
        
        // Create nodes from main topics
        topics.slice(0, 15).forEach((topic, index) => { // Limit to 15 topics
            nodes.push({
                id: topic.id,
                name: topic.text.substring(0, 30) + (topic.text.length > 30 ? '...' : ''),
                type: index === 0 ? 'main' : 'topic',
                value: Math.max(10, 20 - index),
                color: index === 0 ? '#667eea' : `hsl(${(index * 137.5) % 360}, 70%, 60%)`
            });
        });
        
        // Create links between related topics
        for (let i = 0; i < Math.min(topics.length - 1, 14); i++) {
            links.push({
                source: topics[i].id,
                target: topics[i + 1].id,
                value: 0.7
            });
            
            // Add some cross-connections
            if (i < Math.min(topics.length - 3, 12)) {
                links.push({
                    source: topics[i].id,
                    target: topics[i + 2].id,
                    value: 0.4
                });
            }
        }
        
        return { nodes, links };
    }
    
    // API 키 가져오기 함수 (기존 코드와 동일)
    function getClaudeApiKey() {
        // 저장된 API 키 또는 config에서 로드
        const savedApiKey = localStorage.getItem('claude_api_key');
        if (savedApiKey) {
            return savedApiKey;
        } else if (typeof CONFIG !== 'undefined' && CONFIG.CLAUDE_API_KEY && CONFIG.CLAUDE_API_KEY !== 'your-claude-api-key-here') {
            localStorage.setItem('claude_api_key', CONFIG.CLAUDE_API_KEY);
            return CONFIG.CLAUDE_API_KEY;
        }
        return null;
    }
});