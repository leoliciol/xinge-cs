import axios from 'axios';

interface Message {
  role: string;
  content: string;
}

interface ChatHistory {
  role: string;
  content: string;
  content_type: string;
}

interface RequestBody {
  stream: boolean;
  auto_save_history: boolean;
  user_id: string;
  bot_id: string;
  additional_messages: ChatHistory[];
}

const fetchCozeCompletions = async (
  botId: string,
  token: string,
  messages: Message[],
): Promise<string | undefined> => {
  const user = 'apiuser';
  const chatHistory: ChatHistory[] = messages.map((message) => ({
    role: message.role,
    content: message.content,
    content_type: 'text',
  }));

  const requestBody: RequestBody = {
    stream: true,
    auto_save_history: false,
    user_id: user,
    bot_id: botId,
    additional_messages: chatHistory,
  };

  const cozeApiUrl = `https://api.coze.cn/v3/chat`;

  try {
    const response = await axios.post(cozeApiUrl, requestBody, {
      timeout: 300000,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      responseType: 'stream',
    });

    if (!response.data.pipe) {
      throw new Error('Expected response data to be a stream');
    }

    let result = '';
    const promise = new Promise<string>((resolve, reject) => {
      let buffer = '';

      response.data.on('data', (chunk: Buffer) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n\n');

        // eslint-disable-next-line no-restricted-syntax
        for (const line of lines) {
          const [eventLine, dataLine] = line.split('\n').map((l) => l.trim());
          if (
            !eventLine ||
            !dataLine ||
            !eventLine.startsWith('event:') ||
            !dataLine.startsWith('data:')
          ) {
            continue;
          }

          const event = eventLine.slice(6).trim();
          const data = dataLine.slice(5).trim();

          if (event === 'done') {
            resolve(result);
            return;
          }

          try {
            const parsedData = JSON.parse(data);
            if (parsedData.status && parsedData.status === 'failed') {
              throw new Error(
                `Error ${parsedData.last_error.code}: ${parsedData.last_error.msg}`,
              );
            }
            if (
              event === 'conversation.message.delta' &&
              parsedData.role === 'assistant' &&
              parsedData.type === 'answer'
            ) {
              result += parsedData.content;
            }
          } catch (error) {
            console.error('Error parsing data:', JSON.stringify(data));
            reject(new Error('Error parsing data.'));
          }
        }
        buffer = lines[lines.length - 1];
      });

      response.data.on('end', () => {
        resolve(result);
      });

      response.data.on('error', (error: Error) => {
        console.error('Stream error:', error.message);
        reject(new Error('Stream error.'));
      });
    });

    return promise;
  } catch (error: any) {
    console.error('Error:', error.message);
    return Promise.reject(error.message);
  }
};

export { fetchCozeCompletions };
