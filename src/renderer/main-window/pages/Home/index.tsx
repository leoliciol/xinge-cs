import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Divider,
  Flex,
  Text,
  Button,
  VStack,
  Spinner,
  useToast,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import { useWebSocketContext } from '../../hooks/useBroadcastContext';
import useGlobalStore from '../../../settings-window/stores/useGlobalStore';
import Logs from '../../components/AppManager/Logs';
import defaultPlatformIcon from '../../../../../assets/base/default-platform-icon.png';
import {
  getPlatformList,
  getTasks,
  removeTask,
  addTask,
  pauseTask,
} from '../../../common/services/apis/controller';
import { Instance, App, LogObj } from '../../../common/services/apis/types';
import InstanceList from './InstanceList';
import AppList from './AppList';
import { glassCard } from '../../../common/styles/xinge';

/**
 * 返回全部应用列表
 */
const usePlatformList = () => {
  const [retryCount, setRetryCount] = useState(0);
  const { data, error, refetch, isLoading } = useQuery(
    ['platformList'],
    getPlatformList,
    {
      retry: false, // 禁用 react-query 内置的重试机制
    },
  );

  // eslint-disable-next-line consistent-return
  useEffect(() => {
    if ((data?.data?.length === 0 || !data) && retryCount < 20) {
      const timer = setTimeout(() => {
        setRetryCount(retryCount + 1);
        refetch();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [data, retryCount, refetch]);

  return {
    data: data?.data || [],
    isLoading,
    error,
    retryCount,
    refetchApp: refetch,
  };
};

/**
 * 返回全部应用的全部实例
 */
const useInstances = () => {
  const { data: taskData, refetch: refetchTasks } = useQuery(['tasks'], () =>
    getTasks(),
  );
  const instances = taskData?.data || [];

  return { instances, refetchTasks };
};

/**
 * 返回当前选择的应用下的实例
 */
const useFilteredInstances = (
  dataList: App[] | undefined,
  instances: Instance[],
  selectedAppId: string | null,
) => {
  const [filteredInstances, setFilteredInstances] = useState<Instance[]>([]);

  useEffect(() => {
    if (selectedAppId && dataList) {
      const matchedInstances = instances.filter(
        (instance) => instance.app_id === selectedAppId,
      );

      const updatedInstances = matchedInstances.map((instance) => ({
        ...instance,
        avatar:
          dataList.find((app) => app.id === instance.app_id)?.avatar ||
          defaultPlatformIcon,
      }));
      setFilteredInstances(updatedInstances);
    } else {
      setFilteredInstances([]);
    }
  }, [selectedAppId, instances, dataList]);

  return { filteredInstances };
};

const HomePage = () => {
  const toast = useToast();
  const [isLogVisible, setLogVisible] = useState(true);
  const { logs, clearLogs, addLog } = useGlobalStore();
  const { registerEventHandler } = useWebSocketContext();
  const [isTasksLoading, setIsTasksLoading] = useState(false);
  const { data: appList, isLoading } = usePlatformList();
  const { instances, refetchTasks } = useInstances();
  const [selectedAppId, setSelectedAppId] = useState('');
  const { filteredInstances } = useFilteredInstances(
    appList,
    instances,
    selectedAppId,
  );
  const [filteredAppList, setFilteredAppList] = useState<App[]>([]);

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

  // 初始化 selectedAppId
  useEffect(() => {
    if (appList && appList.length > 0) {
      setSelectedAppId(appList[0].id);
      setFilteredAppList(appList);
    }
  }, [appList]);

  const clearLog = () => {
    clearLogs();
  };

  const openSelectedFolder = () => {
    window.electron.ipcRenderer.sendMessage('open-logger-folder');
  };

  const handleOpenAppSettings = () => {
    window.electron.ipcRenderer.sendMessage('open-settings-window', {
      appId: selectedAppId,
    });
  };

  const handleOpenInstanceSettings = (instanceId: string) => {
    window.electron.ipcRenderer.sendMessage('open-settings-window', {
      appId: selectedAppId,
      instanceId,
    });
  };

  const toggleLog = () => {
    setLogVisible((prev) => !prev);
  };

  const handleSearch = (searchTerm: string) => {
    // 过滤应用列表
    setFilteredAppList(appList.filter((app) => app.name.includes(searchTerm)));
  };

  /**
   * 添加任务
   */
  const handleAddInstance = useCallback(async () => {
    if (selectedAppId) {
      setIsTasksLoading(true);
      try {
        const { error } = await addTask(selectedAppId);
        if (error) {
          toast({
            title: '创建失败',
            description: error,
            status: 'error',
            duration: 3000,
            isClosable: true,
            position: 'top',
          });
        }

        await refetchTasks();
      } finally {
        setIsTasksLoading(false);
      }
    }
  }, [toast, selectedAppId, refetchTasks]);

  const handleDeleteInstance = useCallback(
    async (taskId: string) => {
      try {
        await removeTask(taskId);
        refetchTasks();
      } catch (error) {
        console.error('删除失败:', (error as Error).message || '未知错误');
      }
    },
    [refetchTasks],
  );

  const handlePause = async (taskId: string, isPaused: boolean) => {
    try {
      setIsTasksLoading(true);
      await pauseTask(null, taskId, isPaused);
      await refetchTasks();
      addLog({
        time: new Date().toLocaleTimeString(),
        level: 'INFO',
        content: isPaused
          ? `已暂停实例 ${taskId} 的自动回复`
          : `已恢复实例 ${taskId} 的自动回复`,
        instance: { app_id: selectedAppId },
      });
    } catch (error) {
      console.error(
        '暂停/启动任务失败:',
        (error as Error).message || '未知错误',
      );
      toast({
        title: '操作失败',
        description: '暂停/启动任务失败',
        status: 'error',
        duration: 3000,
        isClosable: true,
        position: 'top',
      });
    } finally {
      setIsTasksLoading(false);
    }
  };

  return (
    <Flex direction="column" p="4" height="calc(100vh - 56px)" minH="0">
      {/* 设置容器高度 */}
      <Box
        display="flex"
        flex="1"
        justifyContent="space-between"
        height="full"
        minH="0"
        gap="16px"
      >
        <Box w="38%" {...glassCard} overflow="hidden">
          <AppList
            appList={filteredAppList}
            isLoading={isLoading}
            selectedAppId={selectedAppId}
            setSelectedAppId={setSelectedAppId}
            openSettings={handleOpenAppSettings}
            handleSearch={handleSearch}
          />
        </Box>

        <Box
          w="62%"
          {...glassCard}
          display="flex"
          flexDirection="column"
          height="full"
          minH="0"
          overflow="hidden"
        >
          {/* 使用 flex 使其填满高度 */}
          <Flex
            justify="space-between"
            align="center"
            mb={2}
            p={4}
            borderBottom="1px solid"
            borderColor="xinge.border"
          >
            <Text fontSize="15px" fontWeight={600} color="xinge.text">
              实例列表
            </Text>
            <Button
              onClick={handleAddInstance}
              variant="outline"
              size="sm"
            >
              创建实例
            </Button>
          </Flex>
          <VStack
            spacing={2}
            align="stretch"
            flex="0 1 34%"
            minH="80px"
            overflowY="auto"
            px={3}
            py={2}
          >
            {isTasksLoading || isLoading ? (
              <Flex
                justifyContent="center"
                alignItems="center"
                w="100%"
                h="50px"
              >
                <Spinner size="md" color="xinge.primary" />
              </Flex>
            ) : (
              <InstanceList
                tasks={filteredInstances}
                handleDeleteInstance={handleDeleteInstance}
                handleEditInstance={handleOpenInstanceSettings}
                handlePause={handlePause}
              />
            )}
          </VStack>
          <Divider borderColor="xinge.border" />
          <Logs
            logs={logs}
            currentAppId={selectedAppId}
            toggleLog={toggleLog}
            isLogVisible={isLogVisible}
            clearLog={clearLog}
            openSelectedFolder={openSelectedFolder}
          />
        </Box>
      </Box>
    </Flex>
  );
};

export default HomePage;
