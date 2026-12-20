import React, { useState, useEffect, useMemo } from 'react';
import {
  Grid,
  Tabs,
  Box,
  TabList,
  TabPanels,
  Tab,
  Flex,
  TabPanel,
  useToast,
  Button,
  useColorModeValue,
} from '@chakra-ui/react';
import { AddIcon } from '@chakra-ui/icons';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Plugin, PluginConfig } from '../../../common/services/apis/types';
import {
  deleteCustomPlugin,
  getCustomPluginList as getLocalPluginList,
  getThirdPartyPluginList,
  getThirdPartyPluginDetail,
  getConfig,
  updateConfig,
  addCustomPlugin,
} from '../../../common/services/apis/controller';
import PluginCard from './PluginCard';
import { SystemPluginList } from '../../../common/utils/plugins/system';
import useGlobalStore from '../../hooks/useGlobalStore';
import MyLoading from '../../../common/components/MyLoading';

const MotionGrid = motion(Grid);
const MotionFlex = motion(Flex);

const PluginPage = () => {
  const [tabIndex, setTabIndex] = useState(0);
  const [customPlugins, setCustomPlugins] = useState<Plugin[]>([]);
  const navigate = useNavigate();
  const toast = useToast();
  const { setCurrentPlugin } = useGlobalStore();

  const bgColor = useColorModeValue('white', 'gray.800');
  const tabBgColor = useColorModeValue('gray.100', 'gray.700');

  const {
    data: localPluginData,
    isLoading: isLocalLoading,
    refetch: refetchLocalLoading,
  } = useQuery(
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

  const { data: thirdPartyPluginData, isLoading: isThirdPartyLoading } =
    useQuery(
      ['thirdPartyPlugins'],
      () => {
        return getThirdPartyPluginList();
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

  const { data: configData, isLoading: isConfigLoading } = useQuery(
    ['config', 'plugin'],
    async () => {
      try {
        const resp = await getConfig({
          type: 'plugin',
        });
        return resp;
      } catch (error) {
        return null;
      }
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

  const [config, setConfig] = useState<PluginConfig | null>(null);

  useEffect(() => {
    if (configData) {
      setConfig(configData.data as PluginConfig);
    }
  }, [configData]);

  useEffect(() => {
    if (localPluginData) {
      setCustomPlugins([
        {
          type: 'custom',
          title: '创建自定义工具',
          description: '',
          tags: [],
        },
        ...localPluginData,
      ]);
    }
  }, [localPluginData]);

  const handleSavePlugin = async (plugin: Plugin) => {
    if (!config) return;
    let newConfig: PluginConfig;
    if (plugin.source === 'custom' && plugin.id) {
      newConfig = { ...config, usePlugin: true, pluginId: plugin.id };
    } else {
      const newPlugin = { ...plugin, source: 'custom' };
      const resp = await addCustomPlugin(newPlugin);
      if (resp && resp.data && resp.data.id) {
        newConfig = { ...config, usePlugin: true, pluginId: resp.data.id };
      } else {
        throw new Error('Failed to add custom plugin');
      }
    }
    setConfig(newConfig);
    await updateConfig({ type: 'plugin', cfg: newConfig });
    setTabIndex(2);
    await refetchLocalLoading();
  };

  const handleActivate = async (plugin: Plugin) => {
    if (!config) return;
    try {
      await handleSavePlugin(plugin);
      toast({
        title: '激活插件成功',
        description: `已经激活 ${plugin.title} 插件`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      console.error(error);
      toast({
        title: '激活插件失败',
        description:
          error instanceof Error ? error.message : JSON.stringify(error),
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleEdit = (plugin: Plugin) => {
    setCurrentPlugin(plugin.type === 'plugin' ? plugin : null);
    navigate('/editor');
  };

  const handleDeletePlugin = async (id: number) => {
    try {
      await deleteCustomPlugin(id);
      toast({
        title: '删除插件成功',
        position: 'top',
        description: '插件已删除',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      await refetchLocalLoading();
    } catch (error) {
      const errormsg =
        error instanceof Error ? error.message : JSON.stringify(error);
      toast({
        title: '删除插件失败',
        position: 'top',
        description: errormsg,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleCopy = async (plugin: Plugin) => {
    try {
      let newPlugin: Plugin;
      if (plugin.source === 'third-party' && plugin._id) {
        const resp = await getThirdPartyPluginDetail(plugin._id);
        newPlugin = { ...resp, source: 'custom' };
        setCurrentPlugin(newPlugin);
      } else if (plugin.source === 'system') {
        newPlugin = { ...plugin, source: 'custom' };
        setCurrentPlugin(newPlugin);
      } else {
        newPlugin = { ...plugin, source: 'custom' };
        setCurrentPlugin(newPlugin);
      }

      newPlugin.id = undefined;
      await handleSavePlugin(newPlugin);

      toast({
        title: '复制插件',
        description: `复制了 ${plugin.title} 插件`,
        status: 'info',
        duration: 3000,
        position: 'top',
        isClosable: true,
      });

      navigate('/editor');
    } catch (error) {
      console.error(error);
      toast({
        position: 'top',
        title: '复制插件失败',
        description:
          error instanceof Error ? error.message : JSON.stringify(error),
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleAddCustomPlugin = () => {
    toast({
      title: '打开添加自定义插件对话框',
      status: 'info',
      duration: 3000,
      isClosable: true,
    });
  };

  const renderPlugins = useMemo(() => {
    function getPlugins() {
      if (tabIndex === 0) {
        return SystemPluginList.map((item) => {
          return {
            ...item,
            source: 'system',
          };
        });
      }
      if (tabIndex === 1) {
        return thirdPartyPluginData?.map((item) => {
          return {
            ...item,
            source: 'third-party',
          };
        });
      }
      return customPlugins?.map((item) => {
        return {
          ...item,
          source: 'custom',
        };
      });
    }

    const plugins = (getPlugins() as Plugin[]) || [];

    return (
      <AnimatePresence>
        <MotionGrid
          templateColumns="repeat(auto-fill, minmax(350px, 1fr))"
          gap={6}
          p={4}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {plugins?.map((plugin, index) => (
            <PluginCard
              key={index}
              plugin={plugin}
              isActive={plugin.id === config?.pluginId}
              onActivate={() => handleActivate(plugin)}
              onEdit={() => handleEdit(plugin)}
              onCopy={() => handleCopy(plugin)}
              onDelete={() => handleDeletePlugin(plugin.id as number)}
            />
          ))}
        </MotionGrid>
      </AnimatePresence>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabIndex, SystemPluginList, thirdPartyPluginData, customPlugins, config]);

  return (
    <MotionFlex
      direction="column"
      h="100%"
      m={4}
      p={4}
      bg={bgColor}
      borderRadius="lg"
      boxShadow="lg"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {isLocalLoading || isThirdPartyLoading || isConfigLoading ? (
        <Box mt={4} px={4}>
          <MyLoading />
        </Box>
      ) : (
        <Tabs
          index={tabIndex}
          onChange={setTabIndex}
          variant="soft-rounded"
          colorScheme="blue"
        >
          <Flex justify="space-between" align="center" mb={4}>
            <TabList bg={tabBgColor} p={2} borderRadius="full">
              <Tab>系统内置</Tab>
              <Tab>用户分享</Tab>
              <Tab>自定义</Tab>
            </TabList>
            <Button
              onClick={handleAddCustomPlugin}
              colorScheme="blue"
              leftIcon={<AddIcon />}
            >
              新增自定义插件
            </Button>
          </Flex>

          <TabPanels>
            <TabPanel>{renderPlugins}</TabPanel>
            <TabPanel>{renderPlugins}</TabPanel>
            <TabPanel>{renderPlugins}</TabPanel>
          </TabPanels>
        </Tabs>
      )}
    </MotionFlex>
  );
};

export default PluginPage;
