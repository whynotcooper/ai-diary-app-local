/**
 * DeepSeek LLM 集成
 * 用于 AI 目标分析、计划拆解、反思建议等功能
 */

import axios from 'axios';

interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface LLMResponse {
  content: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
  };
}

const DEEPSEEK_API_URL = process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com/v1';
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

/**
 * 调用 DeepSeek API
 */
export async function callDeepSeekAPI(
  messages: Message[],
  temperature: number = 0.7
): Promise<LLMResponse> {
  if (!DEEPSEEK_API_KEY) {
    throw new Error('DeepSeek API key not configured');
  }

  try {
    const response = await axios.post(
      `${DEEPSEEK_API_URL}/chat/completions`,
      {
        model: 'deepseek-chat',
        messages: messages,
        temperature: temperature,
        max_tokens: 2000
      },
      {
        headers: {
          'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const content = response.data.choices[0]?.message?.content || '';
    const usage = response.data.usage;

    return {
      content,
      usage
    };
  } catch (error) {
    console.error('[DeepSeek] API Error:', error);
    throw error;
  }
}

/**
 * AI 目标分析
 */
export async function analyzeGoalWithAI(goalDescription: string): Promise<string> {
  const messages: Message[] = [
    {
      role: 'system',
      content: `你是一个专业的目标分析师。请分析用户提供的目标，并提供以下内容：
1. 目标的可行性评估（高/中/低）
2. 目标的难度等级（1-10分）
3. 关键成功因素（3-5个）
4. 可能的挑战和障碍
5. 建议的时间框架

请用中文回答，格式清晰。`
    },
    {
      role: 'user',
      content: `请分析我的目标：${goalDescription}`
    }
  ];

  const response = await callDeepSeekAPI(messages, 0.7);
  return response.content;
}

/**
 * AI 计划拆解
 */
export async function generatePlanWithAI(
  goalDescription: string,
  analysis: string
): Promise<string> {
  const messages: Message[] = [
    {
      role: 'system',
      content: `你是一个专业的项目规划师。基于目标分析，请生成详细的计划拆解：
1. 将目标分解为 3-5 个主要阶段
2. 每个阶段包含具体的任务和里程碑
3. 为每个任务估计所需时间
4. 提供每个阶段的成功标准
5. 建议每周的行动步骤

请用中文回答，格式清晰，便于执行。`
    },
    {
      role: 'user',
      content: `目标：${goalDescription}\n\n分析结果：${analysis}\n\n请为我生成详细的计划拆解。`
    }
  ];

  const response = await callDeepSeekAPI(messages, 0.7);
  return response.content;
}

/**
 * AI 反思分析
 */
export async function generateReflectionWithAI(
  goalDescription: string,
  checkInContent: string,
  previousReflections?: string
): Promise<string> {
  const previousContext = previousReflections
    ? `\n\n之前的反思记录：\n${previousReflections}`
    : '';

  const messages: Message[] = [
    {
      role: 'system',
      content: `你是一个富有同情心和洞察力的反思指导师。请基于用户的打卡记录，提供深入的反思分析：
1. 今天的进展和成就
2. 遇到的挑战和学到的经验
3. 与目标的关联性分析
4. 明天的改进建议
5. 鼓励和正面反馈

请用中文回答，语气温暖鼓励，富有洞察力。`
    },
    {
      role: 'user',
      content: `目标：${goalDescription}\n\n今天的打卡记录：${checkInContent}${previousContext}\n\n请为我提供深入的反思分析和建议。`
    }
  ];

  const response = await callDeepSeekAPI(messages, 0.8);
  return response.content;
}

/**
 * 解析 JSON 格式的 AI 响应
 */
export async function callDeepSeekAPIWithJSON(
  messages: Message[],
  jsonSchema: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const response = await callDeepSeekAPI(messages, 0.3);

  try {
    // 尝试解析 JSON
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    // 如果没有找到 JSON，返回原始内容
    return { content: response.content };
  } catch (error) {
    console.error('[DeepSeek] JSON Parse Error:', error);
    return { content: response.content };
  }
}
