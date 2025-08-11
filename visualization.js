// Jira Helper - 시각화 (Force-directed tree with animated bullets)
console.log("[Jira Helper] Visualization iframe loaded");

let series;
let originalData; // 원본 {nodes, links} 데이터
let lastFilteredData = { nodes: [], links: [] }; // 내보내기를 위한 마지막 필터링 데이터

// DOM 로드 완료 후 초기화
document.addEventListener('DOMContentLoaded', () => {
  console.log("[Jira Helper] DOM loaded, initializing visualization");
  initialize();
});

// 초기화 함수
async function initialize() {
  await loadData();
  setupEventListeners();
}

/**
 * 플랫한 노드/링크 데이터를 계층적 구조로 변환합니다.
 */
function buildHierarchy(nodes, links) {
  if (!nodes || nodes.length === 0) return null;

  const nodeMap = new Map(nodes.map(n => [n.id, { ...n, children: [] }]));
  const processedNodes = new Set();

  const childIds = new Set(links.map(l => l.target));
  let rootNode = nodeMap.get('company') || nodes.map(n => nodeMap.get(n.id)).find(n => !childIds.has(n.id));

  if (!rootNode) {
    rootNode = nodeMap.get(nodes[0].id);
  }

  const linksBySource = new Map();
  for (const link of links) {
    if (!linksBySource.has(link.source)) {
      linksBySource.set(link.source, []);
    }
    linksBySource.get(link.source).push(link);
  }

  const queue = [rootNode];
  processedNodes.add(rootNode.id);

  while (queue.length > 0) {
    const parent = queue.shift();
    const childLinks = linksBySource.get(parent.id) || [];

    for (const link of childLinks) {
      const childNode = nodeMap.get(link.target);
      if (childNode && !processedNodes.has(childNode.id)) {
        parent.children.push(childNode);
        processedNodes.add(childNode.id);
        queue.push(childNode);
      }
    }
  }
  return rootNode;
}

// 데이터 로딩
async function loadData() {
  try {
    const response = await fetch('data.json');
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    
    originalData = await response.json();
    if (!originalData.nodes || !originalData.links) throw new Error("Invalid data format");

    lastFilteredData = { ...originalData };
    createChart();
    updateStats(originalData.nodes.length, originalData.links.length);

  } catch (error) {
    console.error("[Jira Helper] 데이터 로딩 오류:", error);
    showError('데이터를 불러올 수 없습니다: ' + error.message);
  }
}

// 외부에서 데이터를 업데이트하는 함수 (Claude AI 연동용)
function updateVisualizationData(newData) {
  try {
    if (!newData.nodes || !newData.links) {
      throw new Error("Invalid data format");
    }
    
    originalData = newData;
    lastFilteredData = { ...newData };
    
    if (series) {
      const hierarchicalData = buildHierarchy(newData.nodes, newData.links);
      series.data.setAll(hierarchicalData ? [hierarchicalData] : []);
      updateStats(newData.nodes.length, newData.links.length);
    }
    
    console.log("[Jira Helper] 시각화 데이터가 업데이트되었습니다");
    
  } catch (error) {
    console.error("[Jira Helper] 데이터 업데이트 오류:", error);
    showError('데이터 업데이트 실패: ' + error.message);
  }
}

// 차트 생성
function createChart() {
  try {
    if (typeof am5 === 'undefined' || typeof am5hierarchy === 'undefined') {
      showError('amCharts 라이브러리를 불러올 수 없습니다.');
      return;
    }

    const root = am5.Root.new("chartdiv");
    root.setThemes([am5themes_Animated.new(root)]);

    series = root.container.children.push(am5hierarchy.ForceDirected.new(root, {
      downDepth: 1,
      initialDepth: 2,
      nodePadding: 10,
      valueField: "value",
      categoryField: "name",
      childDataField: "children"
    }));

    series.linkBullets.push((root, source, target) => {
      const bullet = am5.Bullet.new(root, {
        locationX: 0.5,
        autoRotate: true,
        autoRotateAngle: 180,
        sprite: am5.Graphics.new(root, {
          fill: source.get("fill"),
          centerY: am5.percent(50),
          centerX: am5.percent(50),
          draw: function(display) {
            display.moveTo(0, -4);
            display.lineTo(10, 0);
            display.lineTo(0, 4);
            display.lineTo(2, 0);
            display.lineTo(0, -4);
          }
        })
      });

      bullet.animate({
        key: "locationX",
        from: 1.1,
        to: -0.1,
        duration: Math.random() * 1000 + 2000,
        loops: Infinity,
        easing: am5.ease.linear
      });

      return bullet;
    });

    series.nodes.template.setAll({
        tooltipText: "{name}",
        cursorOverStyle: "pointer"
    });
    series.nodes.template.adapters.add("fill", (fill, target) => {
        return am5.color(target.dataItem.dataContext.color || "#000");
    });
    series.nodes.template.events.on("click", (ev) => {
      const data = ev.target.dataItem?.dataContext;
      if (data) showNodeInfo(data);
    });

    const hierarchicalData = buildHierarchy(originalData.nodes, originalData.links);
    series.data.setAll(hierarchicalData ? [hierarchicalData] : []);
    series.set("selectedDataItem", series.dataItems[0]);

  } catch (error) {
    console.error("[Jira Helper] Error creating chart:", error);
    showError('차트를 생성할 수 없습니다: ' + error.message);
  }
}

// 이벤트 리스너 설정
function setupEventListeners() {
    document.getElementById('nodeTypeFilter').addEventListener('change', filterData);
    const linkStrengthFilter = document.getElementById('linkStrengthFilter');
    const linkStrengthValue = document.getElementById('linkStrengthValue');
    linkStrengthFilter.value = 0.3;
    linkStrengthValue.textContent = '0.3';
    linkStrengthFilter.addEventListener('input', (e) => {
        linkStrengthValue.textContent = e.target.value;
        filterData();
    });
    document.getElementById('resetView').addEventListener('click', () => {
        if (series) {
            series.goHome(1000); // 확대/축소 및 위치 리셋
        }
    });
    document.getElementById('exportData').addEventListener('click', exportFilteredData);
    
    // Claude AI 데이터 정제 이벤트 리스너
    setupDataRefinerListeners();
}

// Claude AI 데이터 정제 이벤트 리스너 설정
function setupDataRefinerListeners() {
    const loadExampleBtn = document.getElementById('loadExampleTranscript');
    const processBtn = document.getElementById('processTranscript');
    const clearBtn = document.getElementById('clearTranscript');
    const transcriptInput = document.getElementById('transcriptInput');
    const apiKeyInput = document.getElementById('claudeApiKey');

    // 예제 녹취록 로드
    loadExampleBtn.addEventListener('click', () => {
        const exampleTranscript = `UNITHON 해커톤 팀 회의
프로젝트: JIRA 확장 프로그램 개발

주요 논의사항:
- JIRA 확장 프로그램의 핵심 기능으로 회의 내용 시각화를 결정
- amChart를 활용한 Force-directed tree 시각화 방식 채택
- Claude AI 연동을 통한 자동 데이터 정제 기능 추가 필요
- React와 JavaScript 기반 프론트엔드 개발 진행
- 사용자 경험 개선이 최우선 과제

결정사항:
- 기술 스택: React, JavaScript, amChart, Claude AI
- 핵심 기능: 회의록 자동 분석 및 관계도 시각화
- 개발 일정: 다음주까지 프로토타입 완성

액션 아이템:
- API 문서화 작업 필요
- 테스트 코드 작성 및 품질 보증
- 데이터 정제 알고리즘 최적화
- 실시간 업데이트 기능 구현

해결해야 할 문제:
- 기존 JIRA 인터페이스와의 자연스러운 통합
- 대용량 회의록 처리 성능 최적화`;
        
        transcriptInput.value = exampleTranscript;
        showStatus('예제 녹취록이 로드되었습니다.', 'success');
    });

    // 녹취록 처리
    processBtn.addEventListener('click', async () => {
        const apiKey = apiKeyInput.value.trim();
        const transcript = transcriptInput.value.trim();

        if (!apiKey) {
            showStatus('Claude API 키를 입력해주세요.', 'error');
            return;
        }

        if (!transcript) {
            showStatus('녹취록을 입력해주세요.', 'error');
            return;
        }

        await processTranscriptWithClaude(apiKey, transcript);
    });

    // 내용 지우기
    clearBtn.addEventListener('click', () => {
        transcriptInput.value = '';
        hideStatus();
    });

    // API 키 저장
    apiKeyInput.addEventListener('change', () => {
        const apiKey = apiKeyInput.value.trim();
        if (apiKey) {
            localStorage.setItem('claude_api_key', apiKey);
        }
    });

    // 저장된 API 키 로드 또는 config에서 로드
    const savedApiKey = localStorage.getItem('claude_api_key');
    if (savedApiKey && !apiKeyInput.value) {
        apiKeyInput.value = savedApiKey;
    } else if (typeof CONFIG !== 'undefined' && CONFIG.CLAUDE_API_KEY && CONFIG.CLAUDE_API_KEY !== 'your-claude-api-key-here') {
        apiKeyInput.value = CONFIG.CLAUDE_API_KEY;
        localStorage.setItem('claude_api_key', CONFIG.CLAUDE_API_KEY);
    }
}

// Claude AI로 녹취록 처리
async function processTranscriptWithClaude(apiKey, transcript) {
    const processBtn = document.getElementById('processTranscript');
    
    try {
        // UI 상태 변경
        processBtn.disabled = true;
        showStatus('🚀 Claude AI로 녹취록을 처리하는 중... (20-30초 소요)', 'loading');
        
        // 데이터 정제 매니저 초기화
        const refinerManager = new DataRefinerManager(apiKey);
        
        // 녹취록 처리
        const startTime = Date.now();
        const refinedData = await refinerManager.processTranscriptForVisualization(transcript);
        const endTime = Date.now();
        
        const processingTime = (endTime - startTime) / 1000;
        
        // 성공 메시지
        showStatus(
            `✅ 처리 완료! (${processingTime.toFixed(1)}초) - 노드 ${refinedData.nodes.length}개, 링크 ${refinedData.links.length}개 생성`,
            'success'
        );
        
        // 시각화 업데이트
        updateVisualizationData(refinedData);
        
        console.log('[Claude AI] 데이터 정제 완료:', refinedData);
        
    } catch (error) {
        console.error('[Claude AI] 처리 오류:', error);
        
        let errorMessage = '처리 중 오류가 발생했습니다.';
        if (error.message.includes('401')) {
            errorMessage = 'API 키가 유효하지 않습니다. 다시 확인해주세요.';
        } else if (error.message.includes('rate limit')) {
            errorMessage = 'API 호출 한도를 초과했습니다. 잠시 후 다시 시도해주세요.';
        } else if (error.message.includes('network')) {
            errorMessage = '네트워크 연결을 확인해주세요.';
        }
        
        showStatus(`❌ ${errorMessage}`, 'error');
        
    } finally {
        processBtn.disabled = false;
    }
}

// 상태 메시지 표시
function showStatus(message, type = 'info') {
    const statusElement = document.getElementById('processingStatus');
    statusElement.textContent = message;
    statusElement.className = `status-message ${type}`;
    statusElement.style.display = 'block';
    
    // 성공/에러 메시지는 5초 후 자동 숨김
    if (type === 'success' || type === 'error') {
        setTimeout(hideStatus, 5000);
    }
}

// 상태 메시지 숨김
function hideStatus() {
    const statusElement = document.getElementById('processingStatus');
    statusElement.style.display = 'none';
}

// 데이터 필터링 (개선된 로직)
function filterData() {
  const nodeType = document.getElementById('nodeTypeFilter').value;
  const linkStrength = parseFloat(document.getElementById('linkStrengthFilter').value);

  let finalNodes;
  let finalLinks;

  if (nodeType === 'all') {
    finalNodes = originalData.nodes;
    finalLinks = originalData.links.filter(link => (link.value || 0.5) >= linkStrength);
    
    const nodesInFinalLinks = new Set();
    finalLinks.forEach(link => {
        nodesInFinalLinks.add(link.source);
        nodesInFinalLinks.add(link.target);
    });
    finalNodes = finalNodes.filter(node => nodesInFinalLinks.has(node.id));

  } else {
    const linksByTarget = new Map();
    originalData.links.forEach(link => {
        if (!linksByTarget.has(link.target)) linksByTarget.set(link.target, []);
        linksByTarget.get(link.target).push(link.source);
    });

    const requiredNodeIds = new Set();
    const queue = originalData.nodes.filter(n => n.type === nodeType).map(n => n.id);
    queue.forEach(id => requiredNodeIds.add(id));

    let head = 0;
    while(head < queue.length) {
        const currentNodeId = queue[head++];
        const parentIds = linksByTarget.get(currentNodeId) || [];
        for (const parentId of parentIds) {
            if (!requiredNodeIds.has(parentId)) {
                requiredNodeIds.add(parentId);
                queue.push(parentId);
            }
        }
    }
    finalNodes = originalData.nodes.filter(n => requiredNodeIds.has(n.id));
    finalLinks = originalData.links.filter(link => 
        requiredNodeIds.has(link.source) && 
        requiredNodeIds.has(link.target) &&
        (link.value || 0.5) >= linkStrength
    );
  }

  lastFilteredData = { nodes: finalNodes, links: finalLinks };

  const hierarchicalData = buildHierarchy(finalNodes, finalLinks);
  series.data.setAll(hierarchicalData ? [hierarchicalData] : []);
  updateStats(finalNodes.length, finalLinks.length);
}

// 노드 정보 표시
function showNodeInfo(node) {
  const info = `<div class="node-info"><h4>${node.name}</h4><p><strong>타입:</strong> ${getTypeName(node.type)}</p><p><strong>값:</strong> ${node.value || 'N/A'}</p></div>`;
  document.getElementById('nodeInfo').innerHTML = info;
}

// 타입 이름 변환
function getTypeName(type) {
  const typeNames = {
    'topic': '주제', 'decision': '결정사항', 'problem': '문제/이슈', 
    'solution': '해결방안', 'action': '액션아이템', 'technology': '기술/도구',
    'requirement': '요구사항', 'idea': '아이디어'
  };
  return typeNames[type] || type;
}

// 통계 업데이트
function updateStats(nodeCount, linkCount) {
  document.getElementById('totalNodes').textContent = originalData.nodes.length;
  document.getElementById('totalLinks').textContent = originalData.links.length;
  document.getElementById('visibleNodes').textContent = nodeCount;
  document.getElementById('visibleLinks').textContent = linkCount;
}

// 필터링된 데이터 내보내기
function exportFilteredData() {
  if (!lastFilteredData || lastFilteredData.nodes.length === 0) {
    alert("내보낼 데이터가 없습니다.");
    return;
  }
  const dataStr = JSON.stringify(lastFilteredData, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  
  const link = document.createElement('a');
  link.href = URL.createObjectURL(dataBlob);
  link.download = 'filtered_jira_data.json';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

// 오류 표시
function showError(message) {
  const chartdiv = document.getElementById('chartdiv');
  chartdiv.innerHTML = `<div class="error-message">${message}</div>`;
}