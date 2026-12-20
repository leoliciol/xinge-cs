import axios, { AxiosResponse } from 'axios';

// 定义接口请求和响应的类型
interface OpenAIRequest {
  chatId?: string;
  variables: Object;
  messages: {
    role: string;
    content: string;
  }[];
  stream?: boolean;
}

interface OpenAIErrors {
  code: number;
  statusText: string;
  message: string;
  data: null;
}

interface OpenAIResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: {
    message: {
      role: string;
      content: string;
    };
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// 创建一个函数来发送请求
async function fetchFastAIResponse(
  url: string,
  key: string,
  request: OpenAIRequest,
): Promise<AxiosResponse<OpenAIResponse>> {
  try {
    const response = await axios.post<OpenAIResponse & OpenAIErrors>(
      `${url}/chat/completions`,
      request,
      {
        timeout: 300000,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
      },
    );

    if (response.status !== 200) {
      throw new Error(
        `Unexpected status code: ${response.status}, ${response.statusText}`,
      );
    }

    if (response.data.code && response.data.code !== 200) {
      throw new Error(
        `Unexpected response code: ${response.data.code}, ${response.data.message}, ${JSON.stringify(response.data)}`,
      );
    }

    return response;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error('Axios error:', error.response?.data || error.message);
    } else {
      console.error('Unexpected error:', error);
    }
    throw error;
  }
}

export { fetchFastAIResponse };
