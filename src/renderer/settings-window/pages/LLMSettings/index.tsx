import React, { useState, useEffect, ChangeEvent } from 'react';
import {
  FormControl,
  FormLabel,
  RadioGroup,
  Radio,
  VStack,
  HStack,
  useToast,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import {
  getConfig,
  updateConfig,
  checkGptHealth,
} from '../../../common/services/apis/controller';
import { LLMConfig } from '../../../common/services/apis/types';
import ThirdPartyInterface from './ThirdParty';
import LazybonesToolbox from './LazybonesToolbox';
import MyLoading from '../../../common/components/MyLoading';
import CozeSettings from './CozeSettings';

interface LLMSettingsProps {
  appId?: string;
  instanceId?: string;
}

const LLMSettings: React.FC<LLMSettingsProps> = ({ appId, instanceId }) => {
  const toast = useToast();
  const [show, setShow] = useState(false);
  const [reply, setReply] = useState('');
  const [selectedOption, setSelectedOption] = useState('lazy');

  const { data, isLoading } = useQuery(
    ['config', 'llm', appId, instanceId],
    async () => {
      try {
        const resp = await getConfig<LLMConfig>({
          appId,
          instanceId,
          type: 'llm',
        });
        return resp.data;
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

  const [config, setConfig] = useState<LLMConfig>({
    appId: '',
    instanceId: '',
    llmType: '',
    model: '',
    baseUrl: '',
    key: '',
    aiUseMode: 'normal',
    cozeBotId: '',
    cozeBotKey: '',
    lazyUseAppId: '',
    lazyUseOpenId: '',
    lazyToken: '',
  });

  useEffect(() => {
    if (data) {
      const obj = data;
      setConfig(obj);
      setSelectedOption(obj.aiUseMode);
    }
  }, [data]);

  const handleUpdateConfig = async (newConfig: Partial<LLMConfig>) => {
    const updatedConfig = { ...config, ...newConfig };
    setConfig(updatedConfig);
    try {
      await updateConfig({
        appId,
        instanceId,
        type: 'llm',
        cfg: updatedConfig,
      });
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

  const handleBaseURLChange = (e: ChangeEvent<HTMLInputElement>) => {
    let { value } = e.target;
    if (!value.startsWith('http://') && !value.startsWith('https://')) {
      value = `https://${value}`;
    }

    handleUpdateConfig({ baseUrl: value });
  };

  const handleCheckHealth = async () => {
    try {
      if (!config) return;
      const resp = await checkGptHealth(config);
      if (!resp.status) {
        throw new Error(resp.message);
      }

      setReply(resp.message);

      toast({
        title: '连接成功',
        position: 'top',
        description: 'GPT 连接成功',
        status: 'success',
        duration: 5000,
        isClosable: true,
      });
    } catch (error) {
      const errormsg =
        error instanceof Error ? error.message : JSON.stringify(error);
      toast({
        title: '连接失败',
        position: 'top',
        description: errormsg,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  if (isLoading) {
    return <MyLoading />;
  }

  return (
    <VStack spacing="4" align="start">
      <FormControl>
        <FormLabel htmlFor="option">选择模式</FormLabel>
        <RadioGroup
          id="option"
          value={selectedOption}
          onChange={(value) => {
            setSelectedOption(value);
            handleUpdateConfig({ aiUseMode: value });
          }}
        >
          <HStack align="start">
            <Radio value="lazy">信鸽知识库接入</Radio>
            <Radio value="coze">使用 Coze 接入</Radio>
            <Radio value="normal">其它接口接入</Radio>
          </HStack>
        </RadioGroup>
      </FormControl>

      {selectedOption === 'normal' && (
        <ThirdPartyInterface
          config={config}
          handleUpdateConfig={handleUpdateConfig}
          handleBaseURLChange={handleBaseURLChange}
          handleCheckHealth={handleCheckHealth}
          reply={reply}
          show={show}
          setShow={setShow}
        />
      )}

      {selectedOption === 'lazy' && (
        <LazybonesToolbox
          appId={appId}
          config={config}
          handleUpdateConfig={handleUpdateConfig}
        />
      )}

      {selectedOption === 'coze' && (
        <CozeSettings config={config} handleUpdateConfig={handleUpdateConfig} />
      )}
    </VStack>
  );
};

export default LLMSettings;
