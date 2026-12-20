import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { VStack, useToast } from '@chakra-ui/react';
import {
  getConfig,
  updateConfig,
} from '../../../common/services/apis/controller';
import { LLMConfig } from '../../../common/services/apis/types';
import MyLoading from '../../../common/components/MyLoading';
import LazybonesToolbox from './LazybonesToolbox';
import useUserStore from '../../hooks/useUserStore';

const Knowledge = () => {
  const toast = useToast();
  const { setUserInfo } = useUserStore();
  const [config, setConfig] = useState<LLMConfig>({
    appId: '',
    instanceId: '',
    llmType: '',
    model: '',
    baseUrl: '',
    key: '',
    aiUseMode: 'lazy',
    cozeBotId: '',
    cozeBotKey: '',
    lazyUseAppId: '',
    lazyUseOpenId: '',
    lazyToken: '',
  });

  const { data, isLoading } = useQuery(
    ['config', 'llm'],
    async () => {
      try {
        const resp = await getConfig<LLMConfig>({ type: 'llm' });
        return resp?.data;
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
    {
      refetchInterval: false, // 取消自动定时刷新
      refetchOnMount: true, // 每次挂载时都刷新
    },
  );

  useEffect(() => {
    if (data) {
      setConfig(data);
      setUserInfo({ token: data.lazyToken }); // 将 token 设置到全局状态
    }
  }, [data, setUserInfo]);

  const handleUpdateConfig = async (newConfig: Partial<LLMConfig>) => {
    const updatedConfig = { ...config, ...newConfig, aiUseMode: 'lazy' };
    setConfig(updatedConfig);
    try {
      await updateConfig({ type: 'llm', cfg: updatedConfig });
      setUserInfo({ token: updatedConfig.lazyToken }); // 更新 token 到全局状态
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
  };

  return (
    <VStack
      spacing="4"
      align="start"
      m={2}
      bg={'white'}
      borderRadius="md"
      p={4}
      boxShadow="md"
    >
      {isLoading ? (
        <MyLoading />
      ) : (
        <LazybonesToolbox
          config={config}
          handleUpdateConfig={handleUpdateConfig}
        />
      )}
    </VStack>
  );
};

export default Knowledge;
