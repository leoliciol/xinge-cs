import React, { useEffect, useState } from 'react';
import {
  Alert,
  AlertIcon,
  Button,
  FormControl,
  FormHelperText,
  FormLabel,
  HStack,
  Input,
  InputGroup,
  InputRightElement,
  IconButton,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Select,
  Text,
  VStack,
  useToast,
} from '@chakra-ui/react';
import { ViewIcon, ViewOffIcon } from '@chakra-ui/icons';
import {
  getConfig,
  updateConfig,
  checkGptHealth,
} from '../../../common/services/apis/controller';
import { LLMConfig } from '../../../common/services/apis/types';

const BASE_URL = 'https://api.deepseek.com';
const MODELS = ['deepseek-flash', 'deepseek-v4-pro'];

type ApiKeySettingsProps = {
  isOpen: boolean;
  onClose: () => void;
};

const ApiKeySettings = ({ isOpen, onClose }: ApiKeySettingsProps) => {
  const toast = useToast();
  const [cfg, setCfg] = useState<LLMConfig>({});
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('deepseek-flash');
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    latencyMs?: number;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTestResult(null);
    setShowKey(false);
    (async () => {
      try {
        const resp = await getConfig<LLMConfig>({ type: 'llm' });
        const data = resp.data || {};
        setCfg(data);
        setApiKey(data.key || '');
        setModel(MODELS.includes(data.model || '') ? data.model! : MODELS[0]);
      } catch (error) {
        toast({
          title: '读取配置失败',
          description: String((error as Error).message || error),
          status: 'error',
          duration: 3000,
        });
      }
    })();
  }, [isOpen, toast]);

  const buildCfg = (): LLMConfig => ({
    ...cfg,
    baseUrl: BASE_URL,
    llmType: 'deepseek',
    model,
    key: apiKey.trim(),
    aiUseMode: 'normal',
  });

  const handleTest = async () => {
    if (!apiKey.trim()) {
      setTestResult({ ok: false, message: '请先填写 API Key' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    const startedAt = Date.now();
    try {
      const resp: any = await checkGptHealth(buildCfg());
      const ok = Boolean(resp?.status);
      setTestResult({
        ok,
        message: resp?.message || (ok ? '连接成功' : '连接失败'),
        latencyMs: resp?.latencyMs ?? Date.now() - startedAt,
      });
    } catch (error) {
      setTestResult({
        ok: false,
        message: String((error as Error).message || error),
        latencyMs: Date.now() - startedAt,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    if (!apiKey.trim()) {
      toast({ title: '请填写 API Key', status: 'warning', duration: 2000 });
      return;
    }
    setLoading(true);
    try {
      await updateConfig({ type: 'llm', cfg: buildCfg() });
      toast({ title: '已保存', status: 'success', duration: 2000 });
      onClose();
    } catch (error) {
      toast({
        title: '保存失败',
        description: String((error as Error).message || error),
        status: 'error',
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>API Key 设置</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack spacing={5} align="stretch">
            <FormControl>
              <FormLabel>大模型类型</FormLabel>
              <Input value="DeepSeek" isReadOnly bg="whiteAlpha.100" />
            </FormControl>

            <FormControl isRequired>
              <FormLabel>API Key</FormLabel>
              <InputGroup>
                <Input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  placeholder="sk-..."
                  autoComplete="off"
                  onChange={(e) => setApiKey(e.target.value)}
                />
                <InputRightElement>
                  <IconButton
                    aria-label={showKey ? '隐藏' : '显示'}
                    variant="ghost"
                    size="sm"
                    icon={showKey ? <ViewOffIcon /> : <ViewIcon />}
                    onClick={() => setShowKey((v) => !v)}
                  />
                </InputRightElement>
              </InputGroup>
              <FormHelperText>
                Key 仅保存在本机配置中，界面默认掩码显示。
              </FormHelperText>
            </FormControl>

            <FormControl>
              <FormLabel>模型</FormLabel>
              <Select
                value={model}
                onChange={(e) => setModel(e.target.value)}
              >
                {MODELS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </Select>
              <FormHelperText>
                接口地址固定为 {BASE_URL}
              </FormHelperText>
            </FormControl>

            {testResult && (
              <Alert status={testResult.ok ? 'success' : 'error'} borderRadius="md">
                <AlertIcon />
                <Text fontSize="sm">
                  {testResult.ok ? '连接成功' : '连接失败'}：
                  {testResult.message}
                  {typeof testResult.latencyMs === 'number'
                    ? `（${testResult.latencyMs} ms）`
                    : ''}
                </Text>
              </Alert>
            )}
          </VStack>
        </ModalBody>
        <ModalFooter>
          <HStack spacing={3}>
            <Button
              variant="outline"
              isLoading={testing}
              loadingText="测试中"
              onClick={handleTest}
            >
              测试连接
            </Button>
            <Button colorScheme="blue" isLoading={loading} onClick={handleSave}>
              保存
            </Button>
          </HStack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default ApiKeySettings;
