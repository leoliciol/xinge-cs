import React, { useEffect, useState, useCallback } from 'react';
import {
  ChakraProvider,
  Flex,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Heading,
  useToast,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  Checkbox,
  Text,
  Button,
  HStack,
} from '@chakra-ui/react';
import { loader } from '@monaco-editor/react';
import { QuestionIcon } from '@chakra-ui/icons';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import GeneralSettings from './pages/Settings/GeneralSettings';
import LLMSettings from './pages/LLMSettings';
import AboutPage from './pages/About';
import PluginSettings from './pages/Plugin';
import ErrorBoundary from '../common/components/ErrorBoundary';
import { trackPageView } from '../common/services/analytics';
import {
  checkConfigActive,
  activeConfig,
} from '../common/services/apis/controller';
import theme from '../common/styles/theme';
import '../common/App.css';

const assetsPath = window.electron.ipcRenderer.get('get-assets-path');

console.log('assetsPath', assetsPath);

loader.config({
  paths: {
    vs: `http://127.0.0.1:${window.electron.getPort()}/assets/monaco-editor.0.43.0`,
  },
});

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      keepPreviousData: true,
      refetchOnWindowFocus: false,
      retry: false,
      cacheTime: 10,
    },
  },
});

const App = () => {
  const [settings, setSettings] = useState<{
    appId?: string;
    instanceId?: string;
  }>({});
  const toast = useToast();
  const [isActive, setIsActive] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(true);

  useEffect(() => {
    trackPageView('Settings');
  }, []);

  const fetchConfigActive = useCallback(
    async (appId: string, instanceId?: string) => {
      try {
        setIsModalOpen(true);
        const resp = await checkConfigActive({ appId, instanceId });
        console.log('checkConfigActive', appId, instanceId, resp);

        setIsActive(resp.data.active);
        if (resp.data.active) {
          setIsModalOpen(false);
        }
      } catch (error) {
        const errormsg =
          error instanceof Error ? error.message : JSON.stringify(error);
        toast({
          title: '获取配置失败',
          description: errormsg,
          status: 'error',
          duration: 5000,
          isClosable: true,
        });
        setIsActive(false);
      }
    },
    [toast],
  );

  const handleCheckboxChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      try {
        const { appId, instanceId } = settings;

        setIsActive(event.target.checked);
        await activeConfig({
          active: event.target.checked,
          appId,
          instanceId,
        });
        toast({
          title: '更新配置成功',
          position: 'top',
          status: 'success',
          duration: 5000,
          isClosable: true,
        });

        setIsModalOpen(!event.target.checked); // Close modal after activation
      } catch (error) {
        const errormsg =
          error instanceof Error ? error.message : JSON.stringify(error);
        toast({
          title: '更新配置失败',
          description: errormsg,
          status: 'error',
          duration: 5000,
          isClosable: true,
        });
      }
    },
    [settings, toast],
  );

  useEffect(() => {
    const { electron } = window;
    const handleParams = (receivedArgs: string[]) => {
      const settingsArgs = receivedArgs.reduce(
        (acc: { appId?: string; instanceId?: string }, arg: string) => {
          if (arg.startsWith('settings-app-id-')) {
            acc.appId = arg.replace('settings-app-id-', '');
          }
          if (arg.startsWith('settings-instance-id-')) {
            acc.instanceId = arg.replace('settings-instance-id-', '');
          }
          return acc;
        },
        {},
      );

      setSettings(settingsArgs);

      // If both appId and instanceId are present, fetch config active state
      if (settingsArgs.appId) {
        fetchConfigActive(settingsArgs.appId, settingsArgs.instanceId);
      }
    };

    if (electron) {
      const receivedArgs = electron.getArgs();
      handleParams(receivedArgs);

      electron.ipcRenderer.on(
        'update-settings-params',
        // @ts-ignore
        // eslint-disable-next-line @typescript-eslint/no-shadow
        (receivedArgs: string[]) => {
          console.log('update-settings-params', receivedArgs);
          handleParams(receivedArgs);
        },
      );
    }

    return () => {
      window.electron.ipcRenderer.remove('update-settings-params');
    };
  }, [fetchConfigActive]);

  const renderSettingsTabs = () => (
    <Tabs variant="enclosed" orientation="vertical" flex="1">
      <TabList
        p={4}
        width="200px"
        bg="gray.100"
        borderRight="1px solid"
        borderColor="gray.200"
      >
        <Tab
          _selected={{ bg: 'gray.200' }}
          _hover={{ bg: 'gray.300' }}
          textAlign="left"
        >
          通用设置
        </Tab>

        <Tab
          _selected={{ bg: 'gray.200' }}
          _hover={{ bg: 'gray.300' }}
          textAlign="left"
        >
          AI 配置
        </Tab>

        {settings.appId && (
          <Tab
            _selected={{ bg: 'gray.200' }}
            _hover={{ bg: 'gray.300' }}
            textAlign="left"
          >
            插件
          </Tab>
        )}

        {!settings.appId && (
          <Tab
            _selected={{ bg: 'gray.200' }}
            _hover={{ bg: 'gray.300' }}
            textAlign="left"
          >
            关于
          </Tab>
        )}
      </TabList>

      <TabPanels flex="1" overflowY="auto" p={4}>
        <TabPanel>
          <Heading as="h3" size="md" mb={4}>
            <HStack>
              <Text>通用设置</Text>
              <QuestionIcon
                color="gray.500"
                _hover={{ cursor: 'pointer' }}
                onClick={() => {
                  window.open(
                    'https://doc.lazaytools.top/tutorial-basics/settings',
                    '_blank',
                  );
                }}
              />
            </HStack>
          </Heading>
          <GeneralSettings
            style={{ width: '60vw' }}
            appId={settings.appId}
            instanceId={settings.instanceId}
          />
        </TabPanel>
        <TabPanel>
          <LLMSettings
            appId={settings.appId}
            instanceId={settings.instanceId}
          />
        </TabPanel>

        {settings.appId && (
          <TabPanel>
            <PluginSettings
              appId={settings.appId}
              instanceId={settings.instanceId}
            />
          </TabPanel>
        )}

        {!settings.appId && (
          <>
            <TabPanel>
              <AboutPage />
            </TabPanel>
          </>
        )}
      </TabPanels>
    </Tabs>
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ChakraProvider theme={theme}>
        <ErrorBoundary>
          <Flex direction="row" height="99vh">
            {renderSettingsTabs()}
          </Flex>

          {settings.appId && (
            <Modal isOpen={isModalOpen} onClose={() => {}}>
              <ModalOverlay />
              <ModalContent>
                <ModalHeader>
                  设置
                  <Checkbox
                    ml={4}
                    isChecked={isActive}
                    onChange={handleCheckboxChange}
                  >
                    激活{' '}
                    {settings.instanceId
                      ? `客服 ${settings.instanceId} 设置`
                      : `应用 ${settings.appId} 设置`}
                  </Checkbox>
                  <Text color="red.500" fontSize="2xl">
                    请注意：激活平台独立设置后，会覆盖全局设置（左下角的齿轮按钮），如果你希望使用全局设置，请不要激活该设置。正常情况下，只有同个平台有多个店铺，需要回复不同的店铺消息时，才需要激活平台独立设置。如果只有一个店铺，或者多个店铺都需要回复相同的消息，不需要激活平台独立设置。
                  </Text>
                </ModalHeader>
                <ModalBody>{/* 具体内容可在这里添加 */}</ModalBody>
              </ModalContent>
            </Modal>
          )}

          {settings.appId && isActive && (
            <Button
              position="fixed"
              top="16px"
              right="16px"
              colorScheme="red"
              onClick={() => {
                // @ts-ignore
                handleCheckboxChange({ target: { checked: false } });
              }}
            >
              取消激活
            </Button>
          )}
        </ErrorBoundary>
      </ChakraProvider>
    </QueryClientProvider>
  );
};

export default React.memo(App);
