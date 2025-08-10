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
    'company': '회사', 'team': '팀', 'person': '인원', 'meeting': '회의',
    'task': '업무', 'todo': '할일', 'technology': '기술'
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