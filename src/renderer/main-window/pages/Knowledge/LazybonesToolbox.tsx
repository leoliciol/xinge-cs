import React, { useState } from 'react';
import {
  Text,
  Button,
  Box,
  Flex,
  Grid,
  Card,
  VStack,
  Heading,
  useDisclosure,
} from '@chakra-ui/react';
import { motion } from 'framer-motion';
import { InfoIcon } from '@chakra-ui/icons';
import { LLMConfig } from '../../../common/services/apis/types';
import MyLoading from '../../../common/components/MyLoading';
import Login from '../../components/Login';
import CreateAppCard from './CreateAppCard';
import OpenApiModal from './OpenApiModal';
import AppCard from './AppCard';
import useUserStore from '../../hooks/useUserStore';
import useLazyTools from '../../hooks/useLazyToolsApi';

interface LazybonesToolboxProps {
  config: LLMConfig;
  handleUpdateConfig: (newConfig: Partial<LLMConfig>) => void;
}

const LazybonesToolbox = ({
  config,
  handleUpdateConfig,
}: LazybonesToolboxProps) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const { token, logout } = useUserStore(); // 获取 token

  const { appListQuery, openApiListQuery, useCreateOpenApiMutation } =
    useLazyTools(token);

  const {
    data: appList,
    isLoading: appListLoading,
    error: appListError,
  } = appListQuery;

  const {
    data: openApiList,
    refetch: fetchOpenApiList,
    isLoading: openApiListLoading,
  } = openApiListQuery(selectedAppId!);

  const handleLogout = async () => {
    handleUpdateConfig({ lazyToken: '' });
    logout();
  };

  const handleUseApp = (appId: string) => {
    setSelectedAppId(appId);
    fetchOpenApiList();
    onOpen();
  };

  const createOpenApiMutation = useCreateOpenApiMutation();

  const handleAddApi = async () => {
    await createOpenApiMutation.mutateAsync({
      appId: selectedAppId!,
      apiName: '信鸽知识库 New API',
    });
    fetchOpenApiList();
  };

  const handleEnable = () => {
    handleUpdateConfig({ aiUseMode: 'lazy' });
  };

  if (token && appListLoading) {
    return <MyLoading />;
  }

  if (appListError) {
    return (
      <Box p={5} borderWidth="1px" borderRadius="md" w={'100%'}>
        <Text>获取应用列表出现了点问题:</Text>
        <Text color="red.500">{`${appListError}`}</Text>

        <Box display="flex" justifyContent="center" alignItems="center" mt={10}>
          <Button onClick={handleLogout}>退出登录后重试</Button>
        </Box>
      </Box>
    );
  }

  if (config.aiUseMode !== 'lazy') {
    return (
      <Card p={5} borderRadius="md" w="100%" h={'70vh'}>
        <Flex direction="column" justifyContent="center" h="100%">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Flex direction="column" alignItems="center" textAlign="center">
              <InfoIcon boxSize={10} color="blue.500" mb={4} />
              <Heading size="md" mb={2}>
                信鸽知识库知识库
              </Heading>
              <Text mb={4}>当前未启用信鸽知识库知识库</Text>
              <Button colorScheme="blue" onClick={handleEnable}>
                立即启用
              </Button>
            </Flex>
          </motion.div>
        </Flex>
      </Card>
    );
  }

  return (
    <Box p={5} w={'100%'}>
      {token ? (
        <>
          <Flex justify="space-between" align="center" mb={3}>
            <VStack align="start">
              <Text fontSize="xl" fontWeight="bold">
                信鸽知识库应用列表
              </Text>
              <Text fontSize="md" color="gray.500">
                知识库是您的 AI 工具箱，您可以在这里找到您需要的 AI 应用
              </Text>
            </VStack>
            <Button onClick={handleLogout}>退出登录</Button>
          </Flex>
          <Grid templateColumns="repeat(3, 1fr)" gap={5}>
            <CreateAppCard />
            {appList &&
              appList.map((app, i) => (
                <AppCard
                  app={app}
                  handleUseApp={handleUseApp}
                  config={config}
                  key={i}
                />
              ))}
          </Grid>
        </>
      ) : (
        <Login />
      )}

      <OpenApiModal
        isOpen={isOpen}
        isLoading={openApiListLoading}
        appId={selectedAppId!}
        activeApiId={config.lazyUseOpenId!}
        openApiList={openApiList || []}
        onClose={onClose}
        handleAddApi={handleAddApi}
        handleUpdateConfig={handleUpdateConfig}
      />
    </Box>
  );
};

export default LazybonesToolbox;
