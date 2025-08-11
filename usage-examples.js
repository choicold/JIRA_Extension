// Usage Examples for Data Refiner
// Claude AI 기반 데이터 정제 시스템 사용 예제

console.log('=== Data Refiner Usage Examples ===');

// 1. 기본 사용법
async function basicUsageExample() {
  console.log('\n1. 기본 사용법');
  
  const apiKey = 'your-claude-api-key-here';
  const refiner = new DataRefiner(apiKey);
  
  const transcript = `
    개발팀 회의 - 2024년 프로젝트
    참석자: 김개발(팀장), 이기획, 박디자인
    
    김개발: 새로운 웹 애플리케이션 개발을 시작합니다.
    이기획: React와 Node.js를 사용하겠습니다.
    박디자인: UI/UX 개선과 API 개발을 담당하겠습니다.
    김개발: 테스트 코드와 문서화도 필요합니다.
  `;
  
  try {
    const result = await refiner.refineTranscript(transcript);
    console.log('처리 결과:', JSON.stringify(result, null, 2));
    
    // 결과 저장
    await refiner.saveRefinedData(result, 'meeting-data.json');
    console.log('데이터가 meeting-data.json에 저장되었습니다.');
    
  } catch (error) {
    console.error('오류:', error.message);
  }
}

// 2. 매니저를 사용한 통합 처리
async function managerUsageExample() {
  console.log('\n2. 매니저를 사용한 통합 처리');
  
  const apiKey = 'your-claude-api-key-here';
  const manager = new DataRefinerManager(apiKey);
  
  const transcript = `
    스타트업 전체 회의
    CEO: 우리 회사 '테크이노베이션'의 Q1 목표를 논의하겠습니다.
    CTO: 개발팀에서 새로운 AI 플랫폼을 구축하겠습니다.
    PM: 기획팀에서 사용자 경험 개선에 집중하겠습니다.
    디자이너: Python과 TensorFlow를 활용한 머신러닝 모델 개발이 필요합니다.
    개발자: 데이터베이스 최적화와 API 성능 향상 작업을 하겠습니다.
  `;
  
  try {
    // 시각화와 연동된 처리
    const result = await manager.processTranscriptForVisualization(transcript);
    console.log('시각화 데이터가 업데이트되었습니다.');
    console.log('노드 수:', result.nodes.length);
    console.log('링크 수:', result.links.length);
    
  } catch (error) {
    console.error('처리 오류:', error.message);
  }
}

// 3. 일괄 처리 예제
async function batchProcessingExample() {
  console.log('\n3. 여러 녹취록 일괄 처리');
  
  const apiKey = 'your-claude-api-key-here';
  const manager = new DataRefinerManager(apiKey);
  
  const transcripts = [
    `주간 개발팀 회의 - React 프로젝트 진행상황 논의`,
    `기획팀 브레인스토밍 - 신규 서비스 아이디어 발굴`,
    `디자인팀 리뷰 - UI/UX 개선안 검토 및 피드백`
  ];
  
  try {
    console.log(`${transcripts.length}개의 녹취록을 처리합니다...`);
    const results = await manager.batchProcess(transcripts);
    
    results.forEach((result, index) => {
      if (result) {
        console.log(`녹취록 ${index + 1}: 성공 (노드 ${result.nodes.length}개)`);
      } else {
        console.log(`녹취록 ${index + 1}: 실패`);
      }
    });
    
  } catch (error) {
    console.error('일괄 처리 오류:', error.message);
  }
}

// 4. 커스텀 few-shot 예제 추가
function customFewShotExample() {
  console.log('\n4. 커스텀 few-shot 예제 추가');
  
  const refiner = new DataRefiner('your-api-key');
  
  // 기존 예제에 새로운 패턴 추가
  const customExample = {
    input: `글로벌 팀 미팅
    참석자: John(US), Marie(France), Takeshi(Japan)
    
    John: We need to integrate the payment system with Stripe API.
    Marie: I'll handle the frontend with Vue.js.
    Takeshi: Database optimization with PostgreSQL is my priority.`,
    
    output: {
      "nodes": [
        {
          "id": "company",
          "name": "GlobalTech",
          "type": "company",
          "value": 20,
          "color": "#2E86AB"
        },
        {
          "id": "team1",
          "name": "International Team",
          "type": "team", 
          "value": 15,
          "color": "#A23B72"
        },
        // ... 더 많은 노드들
      ],
      "links": [
        { "source": "company", "target": "team1", "value": 0.9 },
        // ... 더 많은 링크들
      ]
    }
  };
  
  // 예제 추가
  refiner.fewShotExamples.push(customExample);
  console.log('커스텀 예제가 추가되었습니다.');
}

// 5. 실시간 처리 시뮬레이션
async function realTimeProcessingExample() {
  console.log('\n5. 실시간 처리 시뮬레이션');
  
  const manager = new DataRefinerManager('your-api-key');
  
  // 실시간으로 들어오는 녹취록 데이터 시뮬레이션
  const streamingTranscripts = [
    '회의 시작: 오늘의 주제는...',
    '김개발: 새로운 기능을 추가해야 합니다.',
    '이기획: React 컴포넌트 구조를 개선하겠습니다.',
    '박디자인: API 엔드포인트를 새로 만들어야겠네요.'
  ];
  
  let accumulatedTranscript = '';
  
  for (let i = 0; i < streamingTranscripts.length; i++) {
    accumulatedTranscript += streamingTranscripts[i] + ' ';
    
    console.log(`처리 중... (${i + 1}/${streamingTranscripts.length})`);
    
    try {
      // 일정 길이 이상일 때만 처리
      if (accumulatedTranscript.length > 100) {
        const result = await manager.processTranscriptForVisualization(accumulatedTranscript);
        console.log(`중간 결과: 노드 ${result.nodes.length}개, 링크 ${result.links.length}개`);
      }
      
      // 처리 간격 시뮬레이션
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      console.error(`처리 ${i + 1} 오류:`, error.message);
    }
  }
}

// 6. 데이터 품질 검증 예제
function dataQualityValidationExample(refinedData) {
  console.log('\n6. 데이터 품질 검증');
  
  // 필수 필드 검증
  const validateNode = (node) => {
    const required = ['id', 'name', 'type', 'value', 'color'];
    return required.every(field => node.hasOwnProperty(field));
  };
  
  const validateLink = (link) => {
    const required = ['source', 'target', 'value'];
    return required.every(field => link.hasOwnProperty(field));
  };
  
  // 검증 실행
  const nodeValidation = refinedData.nodes.every(validateNode);
  const linkValidation = refinedData.links.every(validateLink);
  
  console.log('노드 검증:', nodeValidation ? '✅ 통과' : '❌ 실패');
  console.log('링크 검증:', linkValidation ? '✅ 통과' : '❌ 실패');
  
  // 고아 노드 검증 (링크에 참조되지 않는 노드)
  const nodeIds = new Set(refinedData.nodes.map(n => n.id));
  const referencedIds = new Set();
  refinedData.links.forEach(l => {
    referencedIds.add(l.source);
    referencedIds.add(l.target);
  });
  
  const orphanNodes = [...nodeIds].filter(id => !referencedIds.has(id));
  console.log('고아 노드:', orphanNodes.length === 0 ? '✅ 없음' : `⚠️  ${orphanNodes.length}개`);
  
  // 타입별 분포 분석
  const typeDistribution = {};
  refinedData.nodes.forEach(node => {
    typeDistribution[node.type] = (typeDistribution[node.type] || 0) + 1;
  });
  
  console.log('타입별 분포:', typeDistribution);
}

// 7. 성능 측정 예제
async function performanceTestExample() {
  console.log('\n7. 성능 측정');
  
  const manager = new DataRefinerManager('your-api-key');
  const testTranscript = '테스트용 회의 녹취록...';
  
  const startTime = performance.now();
  
  try {
    const result = await manager.processTranscriptForVisualization(testTranscript);
    
    const endTime = performance.now();
    const processingTime = (endTime - startTime) / 1000;
    
    console.log(`처리 시간: ${processingTime.toFixed(2)}초`);
    console.log(`생성된 데이터 크기: ${JSON.stringify(result).length} 문자`);
    console.log(`평균 노드 생성 시간: ${(processingTime / result.nodes.length).toFixed(3)}초/노드`);
    
  } catch (error) {
    console.error('성능 테스트 오류:', error.message);
  }
}

// 8. 에러 처리 예제
async function errorHandlingExample() {
  console.log('\n8. 에러 처리');
  
  const manager = new DataRefinerManager('invalid-api-key');
  
  try {
    await manager.processTranscriptForVisualization('테스트 녹취록');
    
  } catch (error) {
    console.log('예상된 에러 발생:');
    console.log('- 에러 타입:', error.name);
    console.log('- 에러 메시지:', error.message);
    console.log('- 에러 처리 완료');
  }
}

// 실행 함수들을 export (브라우저 환경에서는 주석 처리)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    basicUsageExample,
    managerUsageExample,
    batchProcessingExample,
    customFewShotExample,
    realTimeProcessingExample,
    dataQualityValidationExample,
    performanceTestExample,
    errorHandlingExample
  };
}

// 브라우저 환경에서의 전역 함수
if (typeof window !== 'undefined') {
  window.DataRefinerExamples = {
    basicUsageExample,
    managerUsageExample,
    batchProcessingExample,
    customFewShotExample,
    realTimeProcessingExample,
    dataQualityValidationExample,
    performanceTestExample,
    errorHandlingExample
  };
}

console.log('\n📖 사용 가능한 예제:');
console.log('1. basicUsageExample() - 기본 사용법');
console.log('2. managerUsageExample() - 매니저 사용');
console.log('3. batchProcessingExample() - 일괄 처리');
console.log('4. customFewShotExample() - 커스텀 예제');
console.log('5. realTimeProcessingExample() - 실시간 처리');
console.log('6. dataQualityValidationExample(data) - 품질 검증');
console.log('7. performanceTestExample() - 성능 측정');
console.log('8. errorHandlingExample() - 에러 처리');