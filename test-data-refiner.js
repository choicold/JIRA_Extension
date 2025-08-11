// Test Data Refiner with provided API key
console.log('=== Testing Data Refiner with API Key ===');

const config = require('./configure.js');

// API 키 설정
const API_KEY = config.CLAUDE_API_KEY;

// 테스트용 녹취록
const testTranscript = `
UNITHON 해커톤 팀 회의
참석자: 김개발(풀스택 개발자), 이디자인(UI/UX 디자이너), 박기획(프로덕트 매니저)
프로젝트: JIRA 확장 프로그램

김개발: 안녕하세요, JIRA 확장 프로그램 개발에 대해 논의하겠습니다.
이디자인: 네, amChart를 사용한 시각화 작업을 담당하고 있습니다.
박기획: 사용자 경험 개선을 위해 Claude AI 연동이 필요합니다.
김개발: React와 JavaScript로 프론트엔드를 구현하겠습니다.
이디자인: Force-directed tree 시각화가 핵심 기능이네요.
박기획: 데이터 정제와 실시간 업데이트가 중요합니다.
김개발: API 문서화와 테스트 코드도 작성해야겠습니다.
이디자인: 다음주까지 프로토타입을 완성하겠습니다.
`;

// 데이터 정제 테스트 함수
async function testDataRefiner() {
  console.log('\n🚀 데이터 정제기 테스트 시작...');
  
  try {
    // 데이터 정제기 초기화
    const refiner = new DataRefiner(API_KEY);
    console.log('✅ 데이터 정제기 초기화 완료');
    
    // 녹취록 처리
    console.log('\n📝 녹취록 처리 중...');
    const startTime = Date.now();
    
    const result = await refiner.refineTranscript(testTranscript);
    
    const endTime = Date.now();
    const processingTime = (endTime - startTime) / 1000;
    
    console.log(`✅ 처리 완료! (소요 시간: ${processingTime.toFixed(2)}초)`);
    console.log(`📊 생성된 노드: ${result.nodes.length}개`);
    console.log(`🔗 생성된 링크: ${result.links.length}개`);
    
    // 결과 출력
    console.log('\n📋 생성된 데이터:');
    console.log(JSON.stringify(result, null, 2));
    
    // 데이터 검증
    console.log('\n🔍 데이터 검증:');
    validateData(result);
    
    // 파일 저장
    await saveToFile(result, 'test-refined-data.json');
    
    return result;
    
  } catch (error) {
    console.error('❌ 오류 발생:', error.message);
    console.error('상세 오류:', error);
    throw error;
  }
}

// 매니저를 사용한 테스트
async function testDataRefinerManager() {
  console.log('\n🎯 데이터 정제 매니저 테스트 시작...');
  
  try {
    const manager = new DataRefinerManager(API_KEY);
    console.log('✅ 매니저 초기화 완료');
    
    const result = await manager.processTranscriptForVisualization(testTranscript);
    
    console.log('✅ 시각화 연동 처리 완료!');
    console.log(`📊 노드: ${result.nodes.length}개, 링크: ${result.links.length}개`);
    
    return result;
    
  } catch (error) {
    console.error('❌ 매니저 테스트 오류:', error.message);
    throw error;
  }
}

// 데이터 검증 함수
function validateData(data) {
  const requiredNodeFields = ['id', 'name', 'type', 'value', 'color'];
  const requiredLinkFields = ['source', 'target', 'value'];
  
  // 노드 검증
  const nodeValidation = data.nodes.every(node => 
    requiredNodeFields.every(field => node.hasOwnProperty(field))
  );
  console.log(`📋 노드 필드 검증: ${nodeValidation ? '✅ 통과' : '❌ 실패'}`);
  
  // 링크 검증
  const linkValidation = data.links.every(link => 
    requiredLinkFields.every(field => link.hasOwnProperty(field))
  );
  console.log(`🔗 링크 필드 검증: ${linkValidation ? '✅ 통과' : '❌ 실패'}`);
  
  // 타입별 분포
  const typeDistribution = {};
  data.nodes.forEach(node => {
    typeDistribution[node.type] = (typeDistribution[node.type] || 0) + 1;
  });
  console.log('📈 타입별 분포:', typeDistribution);
  
  // 고아 노드 검사
  const nodeIds = new Set(data.nodes.map(n => n.id));
  const referencedIds = new Set();
  data.links.forEach(l => {
    referencedIds.add(l.source);
    referencedIds.add(l.target);
  });
  
  const orphanNodes = [...nodeIds].filter(id => !referencedIds.has(id));
  console.log(`👻 고아 노드: ${orphanNodes.length === 0 ? '✅ 없음' : `⚠️ ${orphanNodes.length}개`}`);
  
  return nodeValidation && linkValidation;
}

// 파일 저장 함수
async function saveToFile(data, filename) {
  try {
    const dataStr = JSON.stringify(data, null, 2);
    
    // Node.js 환경에서 파일 저장
    if (typeof require !== 'undefined') {
      const fs = require('fs').promises;
      await fs.writeFile(filename, dataStr, 'utf8');
      console.log(`💾 파일 저장 완료: ${filename}`);
    } else {
      console.log('💾 브라우저 환경에서는 다운로드로 저장됩니다');
    }
    
  } catch (error) {
    console.error('💾 파일 저장 오류:', error.message);
  }
}

// 시각화 연동 테스트
function testVisualizationIntegration(refinedData) {
  console.log('\n🎨 시각화 연동 테스트...');
  
  // updateVisualizationData 함수가 있는지 확인
  if (typeof updateVisualizationData === 'function') {
    try {
      updateVisualizationData(refinedData);
      console.log('✅ 시각화 데이터 업데이트 완료');
    } catch (error) {
      console.error('❌ 시각화 업데이트 오류:', error.message);
    }
  } else {
    console.log('ℹ️ 시각화 함수를 찾을 수 없습니다 (visualization.js 로드 필요)');
  }
}

// 전체 테스트 실행
async function runAllTests() {
  console.log('🧪 전체 테스트 시작...');
  
  try {
    // 1. 기본 데이터 정제 테스트
    console.log('\n=== 1. 기본 데이터 정제 테스트 ===');
    const basicResult = await testDataRefiner();
    
    // 2. 매니저 테스트
    console.log('\n=== 2. 매니저 테스트 ===');
    const managerResult = await testDataRefinerManager();
    
    // 3. 시각화 연동 테스트
    console.log('\n=== 3. 시각화 연동 테스트 ===');
    testVisualizationIntegration(managerResult);
    
    console.log('\n🎉 모든 테스트 완료!');
    
    return {
      basic: basicResult,
      manager: managerResult
    };
    
  } catch (error) {
    console.error('\n💥 테스트 실패:', error.message);
    throw error;
  }
}

// 즉시 실행 (Node.js 환경)
if (typeof module !== 'undefined' && require.main === module) {
  // data-refiner.js 로드
  const { DataRefiner, DataRefinerManager } = require('./data-refiner.js');
  
  runAllTests().catch(error => {
    console.error('테스트 실행 오류:', error);
    process.exit(1);
  });
}

// 브라우저 환경용 export
if (typeof window !== 'undefined') {
  window.TestDataRefiner = {
    testDataRefiner,
    testDataRefinerManager,
    validateData,
    testVisualizationIntegration,
    runAllTests,
    API_KEY,
    testTranscript
  };
  
  // 자동 실행을 위한 전역 함수
  window.runDataRefinerTests = runAllTests;
}

console.log('\n📖 사용법:');
console.log('- Node.js: node test-data-refiner.js');
console.log('- Browser: runDataRefinerTests() 호출');
console.log('- Manual: TestDataRefiner 객체의 개별 함수 호출');