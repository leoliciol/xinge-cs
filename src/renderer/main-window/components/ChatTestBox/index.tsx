/* eslint-disable no-nested-ternary */
import React, { useState, useEffect } from 'react';
import {
  Button,
  Box,
  VStack,
  HStack,
  Text,
  Flex,
  useToast,
  Alert,
  Card,
  CardHeader,
  CardBody,
  Grid,
  AlertIcon,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { RepeatIcon } from '@chakra-ui/icons';
import { FiPlay } from 'react-icons/fi';
import {
  checkPluginAvailability,
  getCustomPluginList as getLocalPluginList,
} from '../../../common/services/apis/controller';
import { useSystemStore } from '../../stores/useSystemStore';
import useUserStore from '../../hooks/useUserStore';
import useLazyTools from '../../hooks/useLazyToolsApi';
import { useWebSocketContext } from '../../hooks/useBroadcastContext';
import useGlobalStore from '../../../settings-window/stores/useGlobalStore';
import { Message, Variable, LogObj } from '../../../common/services/apis/types';
import {
  ContextKeys,
  MockCtx,
  MockMessages,
} from '../../../common/utils/constants';

import ConsoleLog from './components/ConsoleLog';
import ContextModal from './components/ContextModal';
import ContextTable from './components/ContextTable';
import KnowledgeBaseSelector from './components/KnowledgeBaseSelector';
import MessageList from './components/MessageList';
import MessageModal from './components/MessageModal';
import OptionCheckboxes from './components/OptionCheckboxes';
import PluginSelector from './components/PluginSelector';

const ChatTestBox = ({
  code,
  variables,
}: {
  code?: string;
  variables?: Variable[];
}) => {
  const { token } = useUserStore();
  const toast = useToast();
  const [pluginId, setPluginId] = useState<number>(0);
  const { logs, clearLogs, addLog } = useGlobalStore();
  const [hasRuning, setHasRuning] = useState(false);
  const [newMessage, setNewMessage] = useState<Message>({
    sender: '',
    content: '',
    role: 'SELF',
    type: 'TEXT',
  });
  const { registerEventHandler } = useWebSocketContext();
  const [selectedContextKey, setSelectedContextKey] = useState<string>(
    ContextKeys[0],
  );

  const [hasKeywordMatch, setHasKeywordMatch] = useState<boolean>(true);
  const [hasUseGpt, setHasUseGpt] = useState<boolean>(true);
  const [hasReplace, setHasReplace] = useState<boolean>(true);
  const [hasOpenOcr, setHasOpenOcr] = useState<boolean>(false);
  const [hasExtractQtCode, setHasExtractQtCode] = useState<boolean>(false);
  const [hasUseGoodsAppend, setHasUseGoodsAppend] = useState<boolean>(false);

  const [contextValue, setContextValue] = useState<string>('');
  const {
    context,
    setContext,
    clearContext,
    deleteContext,
    updateMessage,
    addMessage,
    messages,
    removeMessage,
  } = useSystemStore();

  const [selectedKnowledgeBase, setSelectedKnowledgeBase] =
    useState<string>('');

  const { appListQuery } = useLazyTools(token);

  const { data: localPluginData } = useQuery(
    ['localPlugins', 'plugin'],
    async () => {
      const resp = await getLocalPluginList();
      return resp.data;
    },
    {
      retry: () => {
        return true;
      },
      retryDelay: () => {
        return 1000;
      },
    },
  );

  useEffect(() => {
    const unregister = registerEventHandler((message) => {
      if (message.event === 'log_show') {
        if (message.data) {
          const log = message.data as LogObj;
          if (log) {
            addLog(log);
          }
        }
      }
    });

    // 组件卸载时注销事件处理器
    return () => unregister();
  }, [registerEventHandler]); // eslint-disable-line

  const { data: appList, isLoading: appListLoading } = appListQuery;

  const handleAddMessage = () => {
    addMessage(newMessage);
    setNewMessage({ sender: '', content: '', role: 'SELF', type: 'TEXT' });
  };

  const handleUpdateMessage = (index: number, message: Partial<Message>) => {
    updateMessage(index, message);
  };

  const handleSetContext = () => {
    setContext(selectedContextKey, contextValue);
    setContextValue('');
  };

  const handleDeleteContext = (key: string) => {
    deleteContext(key);
  };

  const handleCheckPlugin = async () => {
    try {
      let testCode = code;
      let testVariables = [];

      if (!code && !pluginId) {
        toast({
          title: '请选择一个插件',
          description: '请选择一个插件',
          status: 'warning',
          position: 'top',
          duration: 5000,
          isClosable: true,
        });
        return;
      }

      if (!code) {
        const plugin = localPluginData?.find((p) => p.id === pluginId);
        if (!plugin) {
          toast({
            title: '插件不存在',
            description: '插件不存在',
            status: 'error',
            position: 'top',
            duration: 5000,
            isClosable: true,
          });
          return;
        }

        testCode = plugin.code;
        testVariables = plugin.variables || [];
      } else {
        testCode = code;
        testVariables = variables || [];
      }

      setHasRuning(true);
      const resp = await checkPluginAvailability({
        code: testCode || '',
        ctx: context,
        variables: testVariables || [],
        messages,
        knowledgeId: selectedKnowledgeBase,
        hasKeywordMatch,
        hasUseGpt,
        hasReplace,
        hasOpenOcr,
        hasUseGoodsAppend,
        hasExtractQtCode,
      });

      if (resp.consoleOutput) {
        resp.consoleOutput.forEach((log) => {
          // 转换时间类型 "2024-09-01T15:22:18.954Z"
          const date = new Date(log.time);
          addLog({
            level: log.level.toUpperCase(),
            time: date.toLocaleTimeString(),
            content: log.message,
          });
        });
      }

      addLog({
        level: 'INFO',
        time: new Date().toLocaleTimeString(),
        content: '===============执行完成，这是分割线===============',
      });

      if (resp.status && resp.message) {
        toast({
          title: '插件测试通过',
          position: 'top',
          description: resp.message,
          status: 'success',
          duration: 5000,
          isClosable: true,
        });
      } else {
        let error_msg = '未知错误';
        if (resp.error) {
          error_msg = resp.error;
        } else if (!resp.message) {
          error_msg = '回复消息为空';
        }

        toast({
          title: '插件测试失败',
          position: 'top',
          description: error_msg,
          status: 'error',
          duration: 5000,
          isClosable: true,
        });
      }
    } catch (error) {
      console.error(error);
      toast({
        title: '检查插件失败',
        description: error instanceof Error ? error.message : '未知错误',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setHasRuning(false);
    }
  };

  const handleSetDefault = () => {
    clearContext();
    // eslint-disable-next-line no-restricted-syntax
    for (const [key, value] of MockCtx) {
      setContext(key, value);
    }
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      removeMessage(i);
    }
    // eslint-disable-next-line no-restricted-syntax
    for (const msg of MockMessages) {
      // @ts-ignore
      addMessage(msg);
    }
  };

  const [isContextModalOpen, setContextModalOpen] = useState(false);
  const [isMessageModalOpen, setMessageModalOpen] = useState(false);

  return (
    <VStack spacing="4" align="start" borderRadius="md">
      <Box width="100%" mb={4} p={3} boxShadow={'md'} bg={'white'}>
        <Grid templateColumns="repeat(2, 1fr)" gap={4}>
          {!code && (
            <PluginSelector
              pluginId={pluginId}
              setPluginId={setPluginId}
              localPluginData={localPluginData}
            />
          )}

          {appListLoading ? (
            <Alert status="warning" borderRadius="md" p={4} mb={4}>
              <AlertIcon />
              <Text fontWeight="bold">登录信鸽知识库后才能选择知识库</Text>
            </Alert>
          ) : appList && appList.length > 0 ? (
            <KnowledgeBaseSelector
              appList={appList}
              selectedKnowledgeBase={selectedKnowledgeBase}
              setSelectedKnowledgeBase={setSelectedKnowledgeBase}
            />
          ) : (
            <Box>没有应用</Box>
          )}
        </Grid>

        <OptionCheckboxes
          hasKeywordMatch={hasKeywordMatch}
          setHasKeywordMatch={setHasKeywordMatch}
          hasUseGpt={hasUseGpt}
          setHasUseGpt={setHasUseGpt}
          hasReplace={hasReplace}
          setHasReplace={setHasReplace}
          hasOpenOcr={hasOpenOcr}
          setHasOpenOcr={setHasOpenOcr}
          setHasUseGoodsAppend={setHasUseGoodsAppend}
          hasUseGoodsAppend={hasUseGoodsAppend}
          setHasExtractQtCode={setHasExtractQtCode}
          hasExtractQtCode={hasExtractQtCode}
        />
      </Box>

      <Box width="100%" mb={4} p={3} boxShadow={'md'} bg={'white'}>
        <Alert status="info" mr={'20px'}>
          用于测试信鸽当前的插件或者流程是否正常工作，它也能用于检查关键词匹配是否正常工作。
        </Alert>
        <HStack my={3}>
          <Button
            leftIcon={<FiPlay />}
            onClick={handleCheckPlugin}
            colorScheme="green"
            size="sm"
            isLoading={hasRuning}
          >
            测试插件
          </Button>
          <Button
            leftIcon={<RepeatIcon />}
            onClick={handleSetDefault}
            size="sm"
          >
            设置默认
          </Button>
        </HStack>

        <Grid templateColumns="repeat(2, 1fr)" gap={4} width="100%">
          <Card title="测试代码" m={4}>
            <CardHeader title="测试代码">
              <Flex width="100%" justifyContent="space-between">
                <Text fontSize="lg" fontWeight="bold">
                  模拟的上下文信息
                </Text>
                <Button
                  onClick={() => setContextModalOpen(true)}
                  colorScheme="blue"
                  size="sm"
                >
                  编辑上下文
                </Button>
              </Flex>
            </CardHeader>
            <CardBody>
              <ContextTable
                context={context}
                onDelete={handleDeleteContext}
                onUpdate={setContext}
              />
            </CardBody>
          </Card>

          <Card title="测试代码" m={4}>
            <CardHeader>
              <Flex justifyContent="space-between">
                <Text fontSize="lg" fontWeight="bold">
                  模拟的消息列表
                </Text>
                <Button
                  onClick={() => setMessageModalOpen(true)}
                  colorScheme="blue"
                  size="sm"
                >
                  添加消息
                </Button>
              </Flex>
            </CardHeader>
            <CardBody>
              <MessageList
                messages={messages}
                removeMessage={removeMessage}
                updateMessage={handleUpdateMessage}
              />
            </CardBody>
          </Card>
        </Grid>
      </Box>

      <ConsoleLog consoleLogs={logs} clearLogs={clearLogs} />

      <ContextModal
        isOpen={isContextModalOpen}
        onClose={() => setContextModalOpen(false)}
        selectedContextKey={selectedContextKey}
        setSelectedContextKey={setSelectedContextKey}
        contextValue={contextValue}
        setContextValue={setContextValue}
        handleSetContext={handleSetContext}
      />

      <MessageModal
        isOpen={isMessageModalOpen}
        onClose={() => setMessageModalOpen(false)}
        newMessage={newMessage}
        setNewMessage={setNewMessage}
        handleAddMessage={handleAddMessage}
      />
    </VStack>
  );
};

export default ChatTestBox;
