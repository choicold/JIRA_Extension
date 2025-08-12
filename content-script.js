function extractIssueKeyFromUrl(url) {
  if (!url) return null;
  const match = url.match(/\b[A-Z][A-Z0-9]+-\d+\b/);
  return match ? match[0] : null;
}

function extractIssueKeyFromTitle() {
  const title = document.title || "";
  const match = title.match(/\b[A-Z][A-Z0-9]+-\d+\b/);
  return match ? match[0] : null;
}

function getIssueKey() {
  const fromUrl = extractIssueKeyFromUrl(location.href);
  if (fromUrl) return fromUrl;
  const fromTitle = extractIssueKeyFromTitle();
  if (fromTitle) return fromTitle;
  return null;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && message.type === "GET_ISSUE_KEY") {
    sendResponse({ issueKey: getIssueKey() });
    return true;
  }
});

// ---------------- Visualization 탭 주입 로직 ----------------
const VIS_TAB_ID = "__jira_helper_visualization_tab";
const VIS_PANEL_ID = "__jira_helper_visualization_panel";
const VIS_ROUTE_CONTAINER_ID = "__jira_helper_visualization_route";
const VIS_ACTIVE_CLASS = "__jh-active";
// Jira 선택/비선택 스타일 전환을 위한 클래스 상수
const JH_SELECTED_OUTER_ADD_CLASSES = [
  '_18postnw','_19do12x7','_32rx12x7','_1x88ze3t','_15l21wug','_aetrb3bt','_1qdg1l7b','_1hfk1yx7','_1bqq1mrw'
];
const JH_INNER_BASE_UNSELECTED = '_2rkoiti9 _1rjc1b66 _19bv12x7 _u5f312x7 _1e0c1txw _kqswh2mm _1kz6zwfg _vchhusvi _uhwn1ris _4cvr1h6o _2lx21sbv _1cwg1i6y _y31iugt7 _ixiwstnw _1wtq12x7 _1j2w12x7 _9di1ze3t _l3ja1wug _1boqb3bt _1kmz1l7b _4tpu1yx7 _x2d61mrw';
const JH_INNER_ACTIVE_FULL = JH_INNER_BASE_UNSELECTED + ' ' + JH_SELECTED_OUTER_ADD_CLASSES.join(' ');
const JH_ACTIVE_LABEL_CLASSES = '_19pkidpf _2hwxidpf _otyridpf _18u0idpf _4bfu18uv _1hmsglyw _ajmmnqa1 _zulp1b66 _1e0c1txw _1q51pxbi _y4ti1b66 _85i5pxbi _bozgze3t _k48p1wq8 _1wybdlk8 _1dyz4jg8 _o5721q9c _4t3izwfg _vchhusvi _1ul91ris _syaz1yx7 _4cvr1h6o _nt751r31 _mizu1r31 _49pcglyw _ra3xglyw _1hvw1o36 _128m1o36 _1nrm18uv _1a3b18uv _vjfr18uv _9oik18uv _c2waglyw _4fprglyw _10xfglyw _1bnxglyw _1iohnqa1 _5goinqa1 _1w0vnqa1 _jf4cnqa1 _180dglyw _7ehiglyw _1ejjglyw _1dbzglyw _9h8hhppw _f8pj1yx7 _v0vw1yx7 _30l31yx7 _gcm1hppw';
let __jiraHelperVisualizationActive = false;
let __jhSelectedLiClassNames = null;
let __jhSelectedInteractiveClassNames = null;
let __jhSelectedInteractiveTagName = 'H2';
let __jhSelectedInteractiveTestId = 'navigation-kit-ui-tab.ui.link-tab.non-interactive-tab';
let __jhSelectedWrapperClassName = null;
let __jhUnselectedLiClassNames = null;
let __jhUnselectedInteractiveClassNames = null;
let __jhUnselectedWrapperClassName = null;
let __jhInactiveInteractiveTestId = 'navigation-kit-ui-tab.ui.link-tab';
let __jhPrevSelectedInteractive = null;
let __jhPrevSelectedLi = null;

function isOnJiraSoftwarePage() {
  return /\/jira\/software\//.test(location.pathname);
}

function findJiraTabListElement() {
  // 우선 사용자 제공 클래스 기반 탐색
  const tabItems = document.querySelectorAll("li._qtt8glyw._19pkidpf");
  if (tabItems && tabItems.length >= 2) {
    const list = tabItems[0].closest("ul, nav");
    if (list) return list;
  }
  // 대안: role 기반 탐색
  const roleTabList = document.querySelector('[role="tablist"]');
  if (roleTabList) return roleTabList;
  return null;
}

function ensureVisualizationStylesInjected() {
  if (document.getElementById('__jh_vis_styles')) return;
  const style = document.createElement('style');
  style.id = '__jh_vis_styles';
  style.textContent = `
    li#${VIS_TAB_ID} [data-jh-interactive] { position: relative; }
    li#${VIS_TAB_ID}.${VIS_ACTIVE_CLASS} [data-jh-interactive]::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: -2px;
      height: 2px;
      background: currentColor;
      border-radius: 1px;
    }
    /* 선택된 기본 탭을 시각화 활성화 시 비활성 스타일로 보이게 */
    li[data-jh-deactivated] h2[data-testid*='navigation-kit-ui-tab.ui.link-tab.non-interactive-tab'] {
      color: inherit !important;
      font-weight: inherit !important;
    }
    li[data-jh-deactivated] h2[data-testid*='navigation-kit-ui-tab.ui.link-tab.non-interactive-tab']::after {
      display: none !important;
    }
    li[data-jh-deactivated] [aria-selected='true']::after { display: none !important; }
  `;
  document.head.appendChild(style);
}

function findAllTabItems(tabList) {
  return Array.from(tabList ? tabList.querySelectorAll('li') : []);
}

function findSelectedInteractive(tabList) {
  const interactive = tabList && (
    tabList.querySelector('[role="tab"][aria-selected="true"]') ||
    tabList.querySelector('a[aria-selected="true"]') ||
    tabList.querySelector('button[aria-selected="true"]')
  );
  if (interactive) return interactive;
  // 폴백: selected/ is-selected 클래스 보유 항목 탐색
  const byClass = tabList && (
    tabList.querySelector('li.selected, li.is-selected, [aria-current="page"]')
  );
  if (byClass) {
    const i = findInteractiveElement(byClass);
    if (i) return i;
  }
  return null;
}

function markDeactivatedTabsForVisualization(active) {
  const tabList = findJiraTabListElement();
  if (!tabList) return;
  const selectedInteractive = findSelectedInteractive(tabList);
  const selectedLi = selectedInteractive ? selectedInteractive.closest('li') : null;
  const visLi = document.getElementById(VIS_TAB_ID);
  // 모두 초기화
  const allLis = Array.from(tabList.querySelectorAll('li'));
  allLis.forEach(li => {
    li.removeAttribute('data-jh-deactivated');
    // 클래스 원복
    const inner = li.querySelector(':scope > div > div > div');
    const outer = li.querySelector(':scope > div > div');
    if (inner && inner.hasAttribute('data-jh-deact-inner-original')) {
      inner.className = inner.getAttribute('data-jh-deact-inner-original') || inner.className;
      inner.removeAttribute('data-jh-deact-inner-original');
    }
    if (outer && outer.hasAttribute('data-jh-deact-outer-original')) {
      outer.className = outer.getAttribute('data-jh-deact-outer-original') || outer.className;
      outer.removeAttribute('data-jh-deact-outer-original');
    }
  });
  if (active) {
    // 현재 선택된 기본 탭이 우리 탭이 아니면 비활성 마커 부여
    if (selectedLi && visLi && selectedLi !== visLi) {
      selectedLi.setAttribute('data-jh-deactivated', '1');
      // 밑줄 제거를 위해 선택 전용 클래스 제거 및 기본(비활성) 클래스 적용
      const inner = selectedLi.querySelector(':scope > div > div > div');
      const outer = selectedLi.querySelector(':scope > div > div');
      if (inner) {
        if (!inner.hasAttribute('data-jh-deact-inner-original')) {
          inner.setAttribute('data-jh-deact-inner-original', inner.className);
        }
        inner.className = JH_INNER_BASE_UNSELECTED;
      }
      if (outer) {
        if (!outer.hasAttribute('data-jh-deact-outer-original')) {
          outer.setAttribute('data-jh-deact-outer-original', outer.className);
        }
        const cls = new Set(outer.className.split(/\s+/).filter(Boolean));
        JH_SELECTED_OUTER_ADD_CLASSES.forEach(c => cls.delete(c));
        outer.className = Array.from(cls).join(' ');
      }
    }
  }
}

function captureSelectedClassTemplates(tabList) {
  if (__jhSelectedLiClassNames && __jhSelectedInteractiveClassNames) return;
  const current = findSelectedInteractive(tabList);
  if (!current) return;
  const li = current.closest('li');
  if (!li) return;
  __jhSelectedLiClassNames = Array.from(li.classList || []);
  __jhSelectedInteractiveClassNames = Array.from(current.classList || []);
  __jhSelectedInteractiveTagName = (current.tagName || 'H2');
  __jhSelectedInteractiveTestId = current.getAttribute('data-testid') || __jhSelectedInteractiveTestId;
  // wrapper: li > div > div (관찰된 구조)
  const wrapper = li.querySelector(':scope > div > div');
  if (wrapper) {
    __jhSelectedWrapperClassName = wrapper.className;
  }
}

function captureUnselectedClassTemplates(tabList) {
  if (__jhUnselectedLiClassNames && __jhUnselectedInteractiveClassNames) return;
  const lis = Array.from(findAllTabItems(tabList));
  for (const li of lis) {
    const i = findInteractiveElement(li);
    if (!i) continue;
    const sel = i.getAttribute('aria-selected') === 'true' || i.getAttribute('aria-current') === 'page';
    if (!sel) {
      __jhUnselectedLiClassNames = Array.from(li.classList || []);
      __jhUnselectedInteractiveClassNames = Array.from(i.classList || []);
      const wrapper = li.querySelector(':scope > div > div');
      if (wrapper) __jhUnselectedWrapperClassName = wrapper.className;
      break;
    }
  }
}

function deactivateNativeSelectedTab(tabList) {
  if (!tabList) return;
  const current = findSelectedInteractive(tabList);
  if (!current) return;
  __jhPrevSelectedInteractive = current;
  __jhPrevSelectedLi = current.closest('li');
  // aria
  try { current.setAttribute('aria-selected', 'false'); } catch (_) {}
  // 선택/비선택 클래스 차이만 제거하여 타이포 영향 최소화
  captureSelectedClassTemplates(tabList);
  captureUnselectedClassTemplates(tabList);
  const li = __jhPrevSelectedLi;
  if (Array.isArray(__jhSelectedInteractiveClassNames)) {
    const removeInteractive = __jhSelectedInteractiveClassNames.filter(
      (cls) => !(__jhUnselectedInteractiveClassNames || []).includes(cls)
    );
    removeInteractive.forEach((cls) => current.classList.remove(cls));
  }
  if (li && Array.isArray(__jhSelectedLiClassNames)) {
    const removeLi = __jhSelectedLiClassNames.filter(
      (cls) => !(__jhUnselectedLiClassNames || []).includes(cls)
    );
    removeLi.forEach((cls) => li.classList.remove(cls));
  }
  // 선택 상태에서 h2가 사용되는 경우, 비선택 시에도 큰 타이포가 남지 않도록 임시 타이포 수정
  if (current.tagName === 'H2' || (current.getAttribute('data-testid') || '').includes('non-interactive-tab')) {
    if (!current.hasAttribute('data-jh-typography-patched')) {
      current.setAttribute('data-jh-typography-patched', '1');
      current.setAttribute('data-jh-prev-font-size', current.style.fontSize || '');
      current.setAttribute('data-jh-prev-font-weight', current.style.fontWeight || '');
      current.setAttribute('data-jh-prev-line-height', current.style.lineHeight || '');
    }
    current.style.fontSize = 'inherit';
    current.style.fontWeight = 'inherit';
    current.style.lineHeight = 'inherit';
  }
}

function applySelectedToVisualizationTab() {
  const visLi = document.getElementById(VIS_TAB_ID);
  const visInteractive = visLi ? findInteractiveElement(visLi) : null;
  if (!visLi || !visInteractive) return;
  // 다른 탭 DOM을 건드리지 않되, 우리 탭 내부 구조의 클래스만 교체해 동일한 스타일을 유도
  // 1) 가장 안쪽 래퍼 클래스 교체
  const innerWrapper = visLi.querySelector(':scope > div > div > div');
  if (innerWrapper) {
    innerWrapper.setAttribute('data-jh-inner-wrapper-original', innerWrapper.className);
    innerWrapper.className = JH_INNER_ACTIVE_FULL;
  }
  // 2) 인터랙티브를 활성 형태(h2) 클래스로 교체
  const labelNode = visLi.querySelector(':scope h2, :scope a');
  const anchorNode = visLi.querySelector(':scope a[data-testid]') || visLi.querySelector(':scope a');
  // 우리 탭에서 실제 선택 시엔 Jira가 h2(non-interactive)를 사용하므로, 시각적으로 일치시키기 위해 h2를 동적으로 주입하고 기존 a는 숨김
  if (anchorNode) {
    let selectedNode = visLi.querySelector(':scope h2[data-jh-selected-node="1"]');
    if (!selectedNode) {
      selectedNode = document.createElement('h2');
      selectedNode.setAttribute('data-jh-selected-node', '1');
      selectedNode.setAttribute('data-delegated-focus-ring', 'true');
      selectedNode.className = JH_ACTIVE_LABEL_CLASSES;
      selectedNode.setAttribute('data-testid', 'navigation-kit-ui-tab.ui.link-tab.non-interactive-tab');
      selectedNode.setAttribute('aria-current', 'page');
      selectedNode.setAttribute('tabindex', '0');
      // 내용 복사
      selectedNode.innerHTML = anchorNode.innerHTML;
      anchorNode.parentNode.insertBefore(selectedNode, anchorNode);
    } else {
      // 존재 시 클래스/속성만 보정
      selectedNode.className = JH_ACTIVE_LABEL_CLASSES;
      selectedNode.setAttribute('data-testid', 'navigation-kit-ui-tab.ui.link-tab.non-interactive-tab');
      selectedNode.setAttribute('aria-current', 'page');
      selectedNode.setAttribute('tabindex', '0');
    }
    // 기존 a 숨김
    anchorNode.setAttribute('data-jh-anchor-hidden', '1');
    anchorNode.style.display = 'none';
  } else if (labelNode && labelNode.tagName === 'H2') {
    // 이미 h2라면 클래스/속성 보정
    labelNode.setAttribute('data-jh-label-original-class', labelNode.className);
    labelNode.className = JH_ACTIVE_LABEL_CLASSES;
    labelNode.setAttribute('data-testid', 'navigation-kit-ui-tab.ui.link-tab.non-interactive-tab');
    labelNode.setAttribute('aria-current', 'page');
    labelNode.setAttribute('tabindex', '0');
  }
  // 3) 외곽 래퍼(선택 상태 시 추가되는 클래스) 반영
  const outerWrapper = visLi.querySelector(':scope > div > div');
  if (outerWrapper) {
    outerWrapper.setAttribute('data-jh-outer-wrapper-original', outerWrapper.className);
    if (!outerWrapper.className.includes('_18postnw')) outerWrapper.className += ' _18postnw';
    if (!outerWrapper.className.includes('_19do12x7')) outerWrapper.className += ' _19do12x7';
    if (!outerWrapper.className.includes('_32rx12x7')) outerWrapper.className += ' _32rx12x7';
    if (!outerWrapper.className.includes('_1x88ze3t')) outerWrapper.className += ' _1x88ze3t';
    if (!outerWrapper.className.includes('_15l21wug')) outerWrapper.className += ' _15l21wug';
    if (!outerWrapper.className.includes('_aetrb3bt')) outerWrapper.className += ' _aetrb3bt';
    if (!outerWrapper.className.includes('_1qdg1l7b')) outerWrapper.className += ' _1qdg1l7b';
    if (!outerWrapper.className.includes('_1hfk1yx7')) outerWrapper.className += ' _1hfk1yx7';
    if (!outerWrapper.className.includes('_1bqq1mrw')) outerWrapper.className += ' _1bqq1mrw';
  }
  visLi.classList.add(VIS_ACTIVE_CLASS);
}

function findTabTemplateElement(tabList) {
  const candidates = Array.from(tabList.querySelectorAll('li'))
    .filter(li => li.id !== VIS_TAB_ID && li.offsetParent !== null);
  return candidates[0] || tabList.querySelector('li');
}

function findInteractiveElement(root) {
  // 활성: h2[data-testid*='non-interactive-tab']
  const active = root.querySelector(`h2[data-testid*='${__jhSelectedInteractiveTestId.split('.').slice(0, -1).join('.')}']`);
  if (active) return active;
  // 비활성: a[data-testid='navigation-kit-ui-tab.ui.link-tab']
  const inactive = root.querySelector(`a[data-testid='${__jhInactiveInteractiveTestId}']`);
  if (inactive) return inactive;
  // 폴백: 기존 로직
  return (
    root.querySelector('a[role="tab"]') ||
    root.querySelector('button[role="tab"]') ||
    root.querySelector('a') ||
    root.querySelector('button') ||
    root
  );
}

function setInteractiveLabel(interactiveEl, labelText) {
  if (!interactiveEl) return;
  const textNodeTargets = interactiveEl.querySelectorAll('span, div');
  if (textNodeTargets.length > 0) {
    let replaced = false;
    textNodeTargets.forEach(node => {
      if (!replaced && node.childElementCount === 0) {
        node.textContent = labelText;
        replaced = true;
      }
    });
    if (!replaced) interactiveEl.textContent = labelText;
  } else {
    interactiveEl.textContent = labelText;
  }
  interactiveEl.setAttribute('aria-label', labelText);
}

function neutralizeDefaultNavigation(interactiveEl) {
  if (!interactiveEl) return;
  if (interactiveEl.tagName.toLowerCase() === 'a') {
    interactiveEl.removeAttribute('href');
    interactiveEl.setAttribute('role', 'tab');
    interactiveEl.setAttribute('tabindex', '0');
  }
}

function attachVisualizationHandler(interactiveEl) {
  if (!interactiveEl) return;
  const handler = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    console.log('[Jira Helper] Visualization 탭 클릭됨');
    const isRouteActive = __jiraHelperVisualizationActive === true;
    showVisualizationRoute(!isRouteActive);
    const isPanelActive = document.getElementById(VIS_PANEL_ID)?.style.display === 'block';
    setVisualizationActive(!isPanelActive);
  };
  interactiveEl.addEventListener('click', handler, { capture: true });
  interactiveEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handler(e);
    }
  });
}

// --------- Custom DnD for Visualization tab only ---------
let __jhDragging = false;
let __jhDropIndicator = null;

function ensureDropIndicator() {
  if (__jhDropIndicator) return __jhDropIndicator;
  const el = document.createElement('div');
  el.style.position = 'absolute';
  el.style.width = '2px';
  el.style.background = '#1f7aec';
  el.style.height = '70%';
  el.style.top = '15%';
  el.style.zIndex = '9999';
  el.style.pointerEvents = 'none';
  __jhDropIndicator = el;
  document.body.appendChild(el);
  return el;
}

function positionDropIndicator(x, y, height) {
  const ind = ensureDropIndicator();
  ind.style.left = `${Math.round(x)}px`;
  if (typeof height === 'number') ind.style.height = `${Math.max(24, Math.round(height*0.7))}px`;
  ind.style.top = `${Math.round(y - parseInt(ind.style.height)/2)}px`;
  ind.style.display = 'block';
}

function hideDropIndicator() {
  if (__jhDropIndicator) __jhDropIndicator.style.display = 'none';
}

function computeInsertPosition(tabList, clientX) {
  const items = Array.from(tabList.querySelectorAll('li'));
  let beforeNode = null;
  let afterNode = null;
  for (const li of items) {
    const rect = li.getBoundingClientRect();
    if (clientX < rect.left + rect.width / 2) {
      beforeNode = li;
      break;
    }
  }
  if (!beforeNode) {
    afterNode = items[items.length - 1] || null;
  }
  return { beforeNode, afterNode };
}

function enableVisualizationTabDnD(tabList, visTab) {
  if (!tabList || !visTab) return;
  // 우리 탭만 HTML5 DnD 활성화
  visTab.setAttribute('draggable', 'true');

  const onDragStart = (e) => {
    __jhDragging = true;
    try { e.dataTransfer.setData('text/plain', 'jira-helper-visualization'); } catch (_) {}
    try { e.dataTransfer.effectAllowed = 'move'; } catch (_) {}
    e.stopPropagation();
  };
  const onDragEnd = (e) => {
    __jhDragging = false;
    hideDropIndicator();
    e.stopPropagation();
  };
  visTab.addEventListener('dragstart', onDragStart, { capture: true });
  visTab.addEventListener('dragend', onDragEnd, { capture: true });

  const onDragOver = (e) => {
    if (!__jhDragging) return;
    e.preventDefault();
    e.stopPropagation();
    const { clientX, clientY } = e;
    const { beforeNode, afterNode } = computeInsertPosition(tabList, clientX);
    const refRect = (beforeNode || afterNode)?.getBoundingClientRect();
    if (refRect) {
      const x = beforeNode ? refRect.left : refRect.right;
      positionDropIndicator(x, refRect.top + refRect.height/2, refRect.height);
    }
  };
  const onDrop = (e) => {
    if (!__jhDragging) return;
    e.preventDefault();
    e.stopPropagation();
    const { clientX } = e;
    const { beforeNode, afterNode } = computeInsertPosition(tabList, clientX);
    if (beforeNode) {
      tabList.insertBefore(visTab, beforeNode);
    } else if (afterNode) {
      tabList.insertBefore(visTab, afterNode.nextSibling);
    }
    hideDropIndicator();
  };
  tabList.addEventListener('dragover', onDragOver, { capture: true });
  tabList.addEventListener('drop', onDrop, { capture: true });
}

function ensureVisualizationPanel() {
  let panel = document.getElementById(VIS_PANEL_ID);
  if (!panel) {
    panel = document.createElement("div");
    panel.id = VIS_PANEL_ID;
    panel.style.padding = "12px";
    panel.style.borderTop = "1px solid rgba(0,0,0,0.08)";
    panel.style.display = "none";
    panel.innerHTML = `
      <div style="font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;">
        <h3 style="margin: 8px 0 12px;">Visualization</h3>
        <div id="__jira_helper_visualization_content" style="color:#172B4D;">
          시각화 패널입니다. 여기에 차트 또는 커스텀 보드를 렌더링할 수 있습니다.
        </div>
      </div>
    `;
    // Jira 콘텐츠 영역의 상단(탭 아래)으로 보이는 컨테이너를 탐색 후 주입
    // 일반적으로 탭 바로 아래 주요 콘텐츠 래퍼를 찾아 뒤에 삽입
    const mainContent = document.querySelector('[data-testid="software-board.container"], main, #content, [role="main"]');
    if (mainContent && mainContent.parentElement) {
      mainContent.parentElement.insertBefore(panel, mainContent.nextSibling);
    } else {
      document.body.appendChild(panel);
    }
  }
  return panel;
}

function setVisualizationActive(active) {
  const panel = ensureVisualizationPanel();
  panel.style.display = active ? "block" : "none";
}

// ----- route_entry_point 기반 렌더링 -----
function findRouteEntryPointSpan() {
  return document.querySelector('span[data-ep-placeholder-id="route_entry_point"]');
}

function createVisualizationIframe() {
  const iframe = document.createElement("iframe");
  iframe.src = chrome.runtime.getURL("visualization.html");
  iframe.style.width = "100%";
  iframe.style.height = "100%"; // 100%로 변경
  iframe.style.border = "0";
  iframe.setAttribute("title", "Visualization");
  return iframe;
}

function ensureVisualizationRouteContainer() {
  let container = document.getElementById(VIS_ROUTE_CONTAINER_ID);
  if (!container) {
    container = document.createElement("div");
    container.id = VIS_ROUTE_CONTAINER_ID;
    container.className = "css-ppmc2m";
    container.style.display = "none";
    const iframe = createVisualizationIframe();
    container.appendChild(iframe);
  }

  const placeholder = findRouteEntryPointSpan();
  if (placeholder && !placeholder.contains(container)) {
    placeholder.appendChild(container);
  }
  if (!placeholder && !container.isConnected) {
    document.body.appendChild(container);
  }
  return container;
}

function setPlaceholderChildrenHiddenExceptVisualization(active) {
  const placeholder = findRouteEntryPointSpan();
  if (!placeholder) return;

  const container = ensureVisualizationRouteContainer();
  if (!placeholder.contains(container)) {
    try { placeholder.appendChild(container); } catch (_) {}
  }

  const children = Array.from(placeholder.children || []);
  for (const child of children) {
    const isVis = child.id === VIS_ROUTE_CONTAINER_ID;
    if (active) {
      if (isVis) {
        child.style.display = "block";
      } else {
        if (!child.hasAttribute("data-jh-hidden")) {
          child.setAttribute("data-jh-hidden", "1");
          child.setAttribute("data-jh-prev-display", child.style.display || "");
          child.style.display = "none";
        }
      }
    } else {
      if (isVis) {
        child.style.display = "none";
      } else if (child.getAttribute("data-jh-hidden") === "1") {
        const prev = child.getAttribute("data-jh-prev-display") || "";
        child.style.display = prev;
        child.removeAttribute("data-jh-hidden");
        child.removeAttribute("data-jh-prev-display");
      }
    }
  }
}

function setAriaSelectedForVisualizationTab(selected) {
  const visTabButton = document.querySelector(`#${VIS_TAB_ID} > button`);
  if (visTabButton) {
    visTabButton.setAttribute("aria-selected", selected ? "true" : "false");
    visTabButton.setAttribute("aria-controls", VIS_ROUTE_CONTAINER_ID);
  }
  const visTabLi = document.getElementById(VIS_TAB_ID);
  if (visTabLi) {
    if (selected) visTabLi.classList.add("selected");
    else visTabLi.classList.remove("selected");
  }
}

function hideJiraRouteContent(hide) {
  const placeholder = findRouteEntryPointSpan();
  if (placeholder) {
    const container = placeholder.parentElement;
    const parent = container ? container.parentElement || container : null;
    if (parent) {
      const children = Array.from(parent.children);
      for (const child of children) {
        const isPlaceholderContainer = child.contains(placeholder);
        const isVisualizationContainer = child.id === VIS_ROUTE_CONTAINER_ID;
        if (!isPlaceholderContainer && !isVisualizationContainer) {
          child.style.display = hide ? "none" : "";
        }
      }
      return;
    }
  }

  const selectors = [
    '[data-testid="software-board.container"]',
    'div[data-testid="Content"]',
    'main[role="main"]',
    'main'
  ];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.id !== VIS_ROUTE_CONTAINER_ID) {
      el.style.display = hide ? "none" : "";
      break;
    }
  }
}

let __jhHeightObserver = null;

function showVisualizationRoute(active) {
  const container = ensureVisualizationRouteContainer();

  if (__jhHeightObserver) {
    __jhHeightObserver.disconnect();
    __jhHeightObserver = null;
  }

  if (active) {
    container.style.display = "block";

    const observerCallback = () => {
      // 무한 루프 방지를 위해 콜백 실행 시 감시를 잠시 중단
      if (__jhHeightObserver) __jhHeightObserver.disconnect();

      const desiredHeight = '100%';
      container.style.setProperty('height', desiredHeight, 'important');
      const iframe = container.querySelector('iframe');
      if (iframe) {
        iframe.style.setProperty('height', desiredHeight, 'important');
      }
      
      // 스타일 적용 후 감시를 다시 시작
      if (__jhHeightObserver) {
        __jhHeightObserver.observe(container, { attributes: true, attributeFilter: ['style'] });
      }
    };

    __jhHeightObserver = new MutationObserver(observerCallback);

    // 초기 스타일 적용
    const desiredHeight = '100%';
    container.style.setProperty('height', desiredHeight, 'important');
    const iframe = container.querySelector('iframe');
    if (iframe) {
        iframe.style.setProperty('height', desiredHeight, 'important');
    }

    // 감시 시작
    __jhHeightObserver.observe(container, { attributes: true, attributeFilter: ['style'] });

    setPlaceholderChildrenHiddenExceptVisualization(true);
    applySelectedToVisualizationTab();
    markDeactivatedTabsForVisualization(true);
    __jiraHelperVisualizationActive = true;
    // URL 업데이트는 이미 올바른 해시가 있을 때만 수행
    if (location.hash !== "#visualization") {
      try { history.replaceState(null, "", "#visualization"); } catch (_) {}
    }
  } else {
    container.style.display = "none";
    container.style.height = "";
    const iframe = container.querySelector('iframe');
    if (iframe) {
      iframe.style.height = "100%";
    }
    setPlaceholderChildrenHiddenExceptVisualization(false);
    // 비활성화 시 시각화 탭 선택 해제 + 이전 탭 복원 시도
    const visLi = document.getElementById(VIS_TAB_ID);
    const visInteractive = visLi ? findInteractiveElement(visLi) : null;
    if (visInteractive) {
      visInteractive.setAttribute('aria-selected', 'false');
    }
    if (visLi) {
      // 내부 클래스 원복
      const innerWrapper = visLi.querySelector(':scope > div > div > div');
      const outerWrapper = visLi.querySelector(':scope > div > div');
      const labelNode = visLi.querySelector(':scope h2[data-jh-selected-node="1"], :scope h2, :scope a');
      if (innerWrapper && innerWrapper.hasAttribute('data-jh-inner-wrapper-original')) {
        innerWrapper.className = innerWrapper.getAttribute('data-jh-inner-wrapper-original') || innerWrapper.className;
        innerWrapper.removeAttribute('data-jh-inner-wrapper-original');
      }
      if (outerWrapper && outerWrapper.hasAttribute('data-jh-outer-wrapper-original')) {
        outerWrapper.className = outerWrapper.getAttribute('data-jh-outer-wrapper-original') || outerWrapper.className;
        outerWrapper.removeAttribute('data-jh-outer-wrapper-original');
      }
      // 활성화 시 생성했던 h2 선택 노드 제거 + anchor 복원
      const createdH2 = visLi.querySelector(':scope h2[data-jh-selected-node="1"]');
      const hiddenAnchor = visLi.querySelector(':scope a[data-jh-anchor-hidden="1"]');
      if (createdH2) createdH2.remove();
      if (hiddenAnchor) {
        hiddenAnchor.style.display = '';
        hiddenAnchor.removeAttribute('data-jh-anchor-hidden');
        hiddenAnchor.setAttribute('data-testid', 'navigation-kit-ui-tab.ui.link-tab');
      }
      visLi.classList.remove(VIS_ACTIVE_CLASS);
    }

    // 이전 선택 탭 복원
    try {
      if (__jhPrevSelectedInteractive) {
        __jhPrevSelectedInteractive.setAttribute('aria-selected', 'true');
      }
      if (__jhPrevSelectedLi) {
        // li는 Jira가 자동으로 상태 클래스를 다시 적용하므로 별도 클래스는 복원하지 않음
      }
    } catch (_) {}
    markDeactivatedTabsForVisualization(false);
    __jiraHelperVisualizationActive = false;
    try {
      if (location.hash === "#visualization") {
        history.replaceState(null, "", location.pathname + location.search);
      }
    } catch (_) {}
  }
}

function createVisualizationTabElement(sampleClassName) {
  const li = document.createElement("li");
  if (sampleClassName) li.className = sampleClassName;
  li.id = VIS_TAB_ID;
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Visualization";
  button.setAttribute("aria-label", "Visualization");
  button.setAttribute("role", "tab");
  button.style.cursor = "pointer";
  button.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      button.click();
    }
  });
  button.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("[Jira Helper] Visualization 탭 클릭됨");
    // route_entry_point 기준 렌더링을 우선 사용
    const isRouteActive = __jiraHelperVisualizationActive === true;
    showVisualizationRoute(!isRouteActive);
    // 하위 호환: 이전 패널 토글(보조 표시)
    const isPanelActive = document.getElementById(VIS_PANEL_ID)?.style.display === "block";
    setVisualizationActive(!isPanelActive);
  });
  li.appendChild(button);
  return li;
}

function ensureVisualizationTabInjected() {
  if (!isOnJiraSoftwarePage()) return;
  const tabList = findJiraTabListElement();
  if (!tabList) return;

  if (document.getElementById(VIS_TAB_ID)) return; // 이미 추가됨

  const templateLi = findTabTemplateElement(tabList);
  if (!templateLi) return;

  const visTab = templateLi.cloneNode(true);
  visTab.id = VIS_TAB_ID;
  visTab.setAttribute('data-jh-visualization', '1');
  const interactive = findInteractiveElement(visTab);
  setInteractiveLabel(interactive, 'Visualization');
  neutralizeDefaultNavigation(interactive);
  attachVisualizationHandler(interactive);
  if (interactive) interactive.setAttribute('data-jh-interactive', '1');

  // 선택 상태 초기화
  if (interactive) {
    interactive.setAttribute('aria-selected', 'false');
  }

  tabList.appendChild(visTab);
  ensureVisualizationPanel();

  // 우리 탭 전용 드래그 재정렬 활성화
  enableVisualizationTabDnD(tabList, visTab);
  ensureVisualizationStylesInjected();

  // 다른 기본 탭 클릭 시 Visualization 패널 숨김 처리
  if (!tabList.__jira_helper_bound) {
    tabList.addEventListener("click", (evt) => {
      const target = evt.target;
      const withinVis = target && (target.closest(`#${VIS_TAB_ID}`) || target.id === VIS_TAB_ID);
      if (!withinVis) {
        setVisualizationActive(false);
        showVisualizationRoute(false);
      }
    });
    tabList.__jira_helper_bound = true;
  }
}

function initObserversForDynamicNavigation() {
  // DOM 변경 시도 중 탭이 그려질 때를 기다림
  const observer = new MutationObserver(() => {
    try { ensureVisualizationTabInjected(); } catch (_) {}
    try {
      if (__jiraHelperVisualizationActive) {
        // 라우트 변경이나 리렌더 이후에도 우리 컨테이너가 존재/표시되도록 보정
        ensureVisualizationRouteContainer();
        setPlaceholderChildrenHiddenExceptVisualization(true);
        setAriaSelectedForVisualizationTab(true);
      }
    } catch (_) {}
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  // SPA 내비게이션 감지 (pushState/replaceState/popstate)
  const wrap = (type) => {
    const original = history[type];
    return function () {
      const result = original.apply(this, arguments);
      window.dispatchEvent(new Event("__jira_helper_url_changed"));
      return result;
    };
  };
  if (!history.__jira_helper_patched) {
    history.pushState = wrap("pushState");
    history.replaceState = wrap("replaceState");
    history.__jira_helper_patched = true;
  }
  const onUrlChange = () => {
    try { ensureVisualizationTabInjected(); } catch (_) {}
    try {
      // URL 해시로 직접 접근 시 자동 활성화 (무한 루프 방지)
      if (location.hash === "#visualization" && !__jiraHelperVisualizationActive) {
        showVisualizationRoute(true);
      } else if (location.hash !== "#visualization" && __jiraHelperVisualizationActive) {
        // 다른 라우트로 이동한 경우 비활성화
        showVisualizationRoute(false);
      }
    } catch (_) {}
  };
  window.addEventListener("popstate", onUrlChange);
  window.addEventListener("__jira_helper_url_changed", onUrlChange);
}

// 초기 실행
try {
  ensureVisualizationTabInjected();
  initObserversForDynamicNavigation();
} catch (_) {
  // 무시: 페이지 초기 로드/권한 문제 등에서 실패할 수 있음
}
