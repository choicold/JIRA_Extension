// Data Refiner - Claude AI powered transcript to structured data conversion
class DataRefiner {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.apiUrl = 'https://api.anthropic.com/v1/messages';
    this.fewShotExamples = this.getFewShotExamples();
  }
  /**
   * Few-shot examples for consistent data transformation
   */
  getFewShotExamples() {
    return [
      {
        input: `Meeting transcript:
"안녕하세요, 오늘 테크솔루션즈 개발팀과 기획팀이 모여서 새로운 프로젝트에 대해 논의하겠습니다. 
김개발님은 사용자 인증 시스템을 담당하고, React와 Node.js를 사용할 예정입니다.
이기획님은 UI/UX 개선 작업을, 박디자인님은 API 개발을 맡겠습니다.
다음주까지 테스트 코드 작성과 문서화가 필요합니다."`,
        
        output: {
          "nodes": [
            {
              "id": "topic1",
              "name": "새로운프로젝트",
              "type": "topic",
              "value": 18,
              "color": "#2E86AB"
            },
            {
              "id": "decision1",
              "name": "기술스택선택",
              "type": "decision",
              "value": 14,
              "color": "#4CAF50"
            },
            {
              "id": "action1",
              "name": "사용자인증시스템개발",
              "type": "action",
              "value": 10,
              "color": "#FF9800"
            },
            {
              "id": "action2",
              "name": "UI/UX개선작업",
              "type": "action",
              "value": 9,
              "color": "#FF9800"
            },
            {
              "id": "action3",
              "name": "API개발",
              "type": "action",
              "value": 9,
              "color": "#FF9800"
            },
            {
              "id": "technology1",
              "name": "React",
              "type": "technology",
              "value": 9,
              "color": "#2196F3"
            },
            {
              "id": "technology2",
              "name": "Node.js",
              "type": "technology",
              "value": 9,
              "color": "#2196F3"
            },
            {
              "id": "requirement1",
              "name": "테스트코드작성",
              "type": "requirement",
              "value": 7,
              "color": "#9C27B0"
            },
            {
              "id": "requirement2",
              "name": "문서화",
              "type": "requirement",
              "value": 7,
              "color": "#9C27B0"
            }
          ],
          "links": [
            { "source": "topic1", "target": "decision1", "value": 0.9 },
            { "source": "decision1", "target": "technology1", "value": 0.8 },
            { "source": "decision1", "target": "technology2", "value": 0.8 },
            { "source": "topic1", "target": "action1", "value": 0.7 },
            { "source": "topic1", "target": "action2", "value": 0.7 },
            { "source": "topic1", "target": "action3", "value": 0.7 },
            { "source": "action1", "target": "technology1", "value": 0.6 },
            { "source": "action1", "target": "technology2", "value": 0.6 },
            { "source": "action1", "target": "requirement1", "value": 0.5 },
            { "source": "action2", "target": "requirement2", "value": 0.5 }
          ]
        }
      }
    ];
  }

  /**
   * Create system prompt for Claude AI
   */
  createSystemPrompt() {
    return `You are a data extraction expert that converts meeting transcripts into structured JSON data for visualization.

Your task is to extract meaningful concepts, ideas, decisions, and relationships from meeting transcripts and convert them into a JSON format for a knowledge graph visualization.

IMPORTANT RULES:
1. Focus on CONTENT and IDEAS, not organizational structure
2. Extract key concepts: main topics, decisions, problems, solutions, action items, technologies, requirements
3. Show relationships between ideas, not people or departments
4. Use clear, meaningful names for concepts
5. Always include "id", "name", "type", "value", "color" for nodes
6. Always include "source", "target", "value" for links
7. Link values should be between 0.1-1.0 representing conceptual relationship strength

Entity Types and Colors (CONTENT-FOCUSED):
- topic: #2E86AB (value: 15-20) - Main subjects or themes discussed
- decision: #4CAF50 (value: 12-15) - Decisions made or conclusions reached
- problem: #F44336 (value: 10-12) - Issues or challenges identified
- solution: #8BC34A (value: 10-12) - Proposed or agreed solutions
- action: #FF9800 (value: 8-10) - Tasks or next steps to be taken
- technology: #2196F3 (value: 8-10) - Technical tools or platforms mentioned
- requirement: #9C27B0 (value: 6-8) - Needs or specifications identified
- idea: #607D8B (value: 6-8) - Suggestions or proposals discussed

Return ONLY valid JSON with "nodes" and "links" arrays. No explanations.`;
  }

  /**
   * Create few-shot prompt with examples
   */
  createFewShotPrompt(transcript) {
    let prompt = this.createSystemPrompt() + "\n\nEXAMPLES:\n";
    
    this.fewShotExamples.forEach((example, index) => {
      prompt += `\nExample ${index + 1}:\nInput: ${example.input}\nOutput: ${JSON.stringify(example.output, null, 2)}\n`;
    });
    
    prompt += `\nNow process this transcript:\nInput: ${transcript}\nOutput:`;
    
    return prompt;
  }

  /**
   * Call Claude AI API to refine transcript data (Chrome Extension compatible)
   */
  async refineTranscript(transcript) {
    try {
      const prompt = this.createFewShotPrompt(transcript);
      
      // Chrome Extension 환경에서 백그라운드 스크립트를 통해 API 호출
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        console.log('[DataRefiner] Chrome Extension 환경에서 백그라운드 API 호출');
        
        const response = await new Promise((resolve, reject) => {
          chrome.runtime.sendMessage({
            type: 'CLAUDE_API_CALL',
            data: {
              apiKey: this.apiKey,
              prompt: prompt
            }
          }, (response) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else if (response.success) {
              resolve(response.data);
            } else {
              reject(new Error(response.error));
            }
          });
        });
        
        const refinedText = response.content[0].text.trim();
        
        // Parse JSON response
        const jsonStart = refinedText.indexOf('{');
        const jsonEnd = refinedText.lastIndexOf('}') + 1;
        
        if (jsonStart === -1 || jsonEnd === 0) {
          throw new Error('No valid JSON found in response');
        }
        
        const jsonStr = refinedText.substring(jsonStart, jsonEnd);
        const refinedData = JSON.parse(jsonStr);
        
        // Validate structure
        if (!refinedData.nodes || !refinedData.links || 
            !Array.isArray(refinedData.nodes) || !Array.isArray(refinedData.links)) {
          throw new Error('Invalid data structure returned');
        }

        return this.postProcessData(refinedData);
        
      } else {
        // 일반 브라우저 환경에서 직접 API 호출
        console.log('[DataRefiner] 일반 브라우저 환경에서 직접 API 호출');
        
        const response = await fetch(this.apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': this.apiKey,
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
          throw new Error(`API call failed: ${response.status}`);
        }

        const data = await response.json();
        const refinedText = data.content[0].text.trim();
        
        // Parse JSON response
        const jsonStart = refinedText.indexOf('{');
        const jsonEnd = refinedText.lastIndexOf('}') + 1;
        
        if (jsonStart === -1 || jsonEnd === 0) {
          throw new Error('No valid JSON found in response');
        }
        
        const jsonStr = refinedText.substring(jsonStart, jsonEnd);
        const refinedData = JSON.parse(jsonStr);
        
        // Validate structure
        if (!refinedData.nodes || !refinedData.links || 
            !Array.isArray(refinedData.nodes) || !Array.isArray(refinedData.links)) {
          throw new Error('Invalid data structure returned');
        }

        return this.postProcessData(refinedData);
      }
      
    } catch (error) {
      console.error('Error refining transcript:', error);
      throw error;
    }
  }

  /**
   * Post-process and validate the refined data
   */
  postProcessData(data) {
    // Add missing IDs if needed
    data.nodes.forEach((node, index) => {
      if (!node.id) {
        node.id = `node_${index}`;
      }
    });

    // Add positioning hints for better initial layout
    data.nodes.forEach((node, index) => {
      const angle = (index / data.nodes.length) * 2 * Math.PI;
      const radius = node.type === 'company' ? 0 : 
                   node.type === 'team' ? 100 :
                   node.type === 'person' ? 150 :
                   node.type === 'meeting' ? 80 :
                   node.type === 'task' ? 200 :
                   node.type === 'todo' ? 250 : 180;
      
      if (!node.x) node.x = Math.cos(angle) * radius;
      if (!node.y) node.y = Math.sin(angle) * radius;
    });

    // Validate links reference existing nodes
    const nodeIds = new Set(data.nodes.map(n => n.id));
    data.links = data.links.filter(link => 
      nodeIds.has(link.source) && nodeIds.has(link.target)
    );

    return data;
  }

  /**
   * Save refined data to file
   */
  async saveRefinedData(refinedData, filename = 'data.json') {
    try {
      const dataStr = JSON.stringify(refinedData, null, 2);
      
      // For browser environment
      if (typeof window !== 'undefined') {
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        return true;
      }
      
      // For Node.js environment
      const fs = require('fs').promises;
      await fs.writeFile(filename, dataStr, 'utf8');
      return true;
      
    } catch (error) {
      console.error('Error saving refined data:', error);
      throw error;
    }
  }
}

// Usage examples and utility functions
class DataRefinerManager {
  constructor(apiKey) {
    this.refiner = new DataRefiner(apiKey);
  }

  /**
   * Process transcript and update visualization
   */
  async processTranscriptForVisualization(transcript) {
    try {
      console.log('Processing transcript...');
      const refinedData = await this.refiner.refineTranscript(transcript);
      
      // Update the global data and refresh visualization
      if (typeof updateVisualizationData === 'function') {
        updateVisualizationData(refinedData);
      }
      
      console.log('Transcript processed successfully');
      return refinedData;
      
    } catch (error) {
      console.error('Failed to process transcript:', error);
      throw error;
    }
  }

  /**
   * Batch process multiple transcripts
   */
  async batchProcess(transcripts) {
    const results = [];
    for (let i = 0; i < transcripts.length; i++) {
      try {
        console.log(`Processing transcript ${i + 1}/${transcripts.length}`);
        const result = await this.refiner.refineTranscript(transcripts[i]);
        results.push(result);
        
        // Add delay to avoid rate limiting
        if (i < transcripts.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      } catch (error) {
        console.error(`Failed to process transcript ${i + 1}:`, error);
        results.push(null);
      }
    }
    return results;
  }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DataRefiner, DataRefinerManager };
} else if (typeof window !== 'undefined') {
  window.DataRefiner = DataRefiner;
  window.DataRefinerManager = DataRefinerManager;
}