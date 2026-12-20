import axios from 'axios';

interface Message {
  role: string;
  content: string;
}

interface RequestBody {
  inputs: { [key: string]: string };
  query?: string;
  response_mode: string;
  conversation_id: string;
  user: string;
  auto_generate_name: boolean;
}

const fetchDifyCompletions = async (
  difyUrl: string,
  token: string,
  messages: Message[],
): Promise<string | undefined> => {
  const user = 'apiuser';
  const lastMessage = messages[messages.length - 1];
  const queryString = `here is our talk history:\n'''\n${messages
    .slice(0, -1)
    .map((message) => `${message.role}: ${message.content}`)
    .join('\n')}\n'''\n\nhere is my question:\n${lastMessage.content}`;

  const requestBody: RequestBody = {
    inputs: {},
    query: queryString,
    response_mode: 'streaming',
    conversation_id: '',
    user,
    auto_generate_name: false,
  };

  const difyApiUrl = `${difyUrl}/chat-messages`;

  try {
    const response = await axios.post(difyApiUrl, requestBody, {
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
    let isResponseEnded = false;
    const promise = new Promise<string>((resolve, reject) => {
      let buffer = '';
      let isFirstChunk = true;

      response.data.on('data', (chunk: Buffer) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');

        for (let i = 0; i < lines.length - 1; i++) {
          let line = lines[i].trim();

          if (!line.startsWith('data:')) continue;
          line = line.slice(5).trim();
          let chunkObj;
          try {
            if (line.startsWith('{')) {
              chunkObj = JSON.parse(line);
            } else {
              continue;
            }
          } catch (error) {
            console.error('Error parsing chunk:', error);
            continue;
          }

          if (
            chunkObj.event === 'message' ||
            chunkObj.event === 'agent_message' ||
            chunkObj.event === 'text_chunk'
          ) {
            let chunkContent;
            if (chunkObj.event === 'text_chunk') {
              chunkContent = chunkObj.data.text;
            } else {
              chunkContent = chunkObj.answer;
            }

            if (isFirstChunk) {
              chunkContent = chunkContent.trimStart();
              isFirstChunk = false;
            }
            if (chunkContent !== '') {
              result += chunkContent;
            }
          } else if (
            chunkObj.event === 'workflow_finished' ||
            chunkObj.event === 'message_end'
          ) {
            isResponseEnded = true;
            resolve(result);
            return;
          } else if (chunkObj.event === 'error') {
            console.error(`Error: ${chunkObj.code}, ${chunkObj.message}`);
            reject(new Error(chunkObj.message));
            return;
          }
        }

        buffer = lines[lines.length - 1];
      });

      response.data.on('end', () => {
        if (!isResponseEnded) {
          resolve(result);
        }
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

export { fetchDifyCompletions };
