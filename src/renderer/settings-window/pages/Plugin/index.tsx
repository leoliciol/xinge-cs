import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  useToast,
  Card,
  CardHeader,
  CardBody,
  Text,
  VStack,
  Switch,
  Flex,
  Heading,
} from '@chakra-ui/react';
import {
  getCustomPluginList as getLocalPluginList,
  getConfig,
  updateConfig,
} from '../../../common/services/apis/controller';
import { PluginConfig } from '../../../common/services/apis/types';
import MyLoading from '../../../common/components/MyLoading';
import MySelect from '../../../common/components/MySelect';

interface PluginSettingsProps {
  appId?: string;
  instanceId?: string;
}

const PluginSettings: React.FC<PluginSettingsProps> = ({
  appId,
  instanceId,
}) => {
  const toast = useToast();
  const [config, setConfig] = useState<PluginConfig | null>(null);
  const { data: localPluginData } = useQuery(
    ['localPlugins', 'plugin'],
    async () => {
      const resp = await getLocalPluginList();
      return resp.data;
    },
    {
      retry: true,
      retryDelay: 1000,
    },
  );

  const { data, isLoading } = useQuery(
    ['config', 'plugin', appId, instanceId],
    async () => {
      try {
        const resp = await getConfig<PluginConfig>({
          appId,
          instanceId,
          type: 'plugin',
        });
        return resp;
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

        return null;
      }
    },
  );

  useEffect(() => {
    if (data) {
      const obj = data.data;
      setConfig(obj);
    }
  }, [data]);

  const handleUpdateConfig = async (newConfig: Partial<PluginConfig>) => {
    if (!config) return;
    const updatedConfig = { ...config, ...newConfig };
    setConfig(updatedConfig);
    try {
      await updateConfig({
        appId,
        instanceId,
        type: 'plugin',
        cfg: updatedConfig,
      });
      toast({
        title: '配置更新成功',
        status: 'success',
        position: 'top',
        duration: 5000,
        isClosable: true,
      });
    } catch (error) {
      const errormsg =
        error instanceof Error ? error.message : JSON.stringify(error);
      toast({
        title: '更新配置失败',
        description: errormsg,
        position: 'top',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  return (
    <Box py={8} bg="gray.50" minHeight="50vh">
      <Card bg="white">
        <CardHeader bg="blue.500" color="white">
          <Heading size="lg">插件设置</Heading>
        </CardHeader>
        <CardBody>
          <VStack spacing={6} align="stretch">
            <Text color="gray.600" fontSize="md">
              详细的插件配置，请在首页的插件管理中进行配置
            </Text>
            {isLoading ? (
              <MyLoading />
            ) : (
              <>
                <Flex alignItems="center" justifyContent="space-between">
                  <Text fontWeight="medium">启用插件</Text>
                  <Switch
                    size="lg"
                    isChecked={config?.usePlugin}
                    onChange={(e) =>
                      handleUpdateConfig({ usePlugin: e.target.checked })
                    }
                    colorScheme="blue"
                  />
                </Flex>

                <Box>
                  <Text mb={2} fontWeight="medium">
                    选择插件
                  </Text>
                  <MySelect
                    options={
                      localPluginData?.map((plugin) => ({
                        value: plugin.id,
                        label: plugin.title || plugin.id,
                      })) || []
                    }
                    value={config?.pluginId}
                    onChange={(value) => {
                      handleUpdateConfig({ pluginId: value });
                    }}
                    placeholder="选择插件"
                    showError
                    isDisabled={!config?.usePlugin}
                  />
                </Box>
              </>
            )}
          </VStack>
        </CardBody>
      </Card>
    </Box>
  );
};

export default PluginSettings;
