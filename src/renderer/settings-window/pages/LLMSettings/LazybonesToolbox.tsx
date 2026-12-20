import React, { useEffect, useState } from 'react';
import { Text, Flex, Heading, Card, Box } from '@chakra-ui/react';
import { WarningIcon, InfoIcon, ChatIcon } from '@chakra-ui/icons';
import { motion, AnimatePresence } from 'framer-motion';
import useUserStore from '../../stores/useUserStore';
import useLazyTools from '../../stores/useLazyToolsApi';
import { AppDetail } from '../../../common/services/lazytools/lazytools';
import { LLMConfig } from '../../../common/services/apis/types';
import MySelect from '../../../common/components/MySelect';

type LazybonesToolboxProps = {
  appId?: string;
  config: LLMConfig;
  handleUpdateConfig: (newConfig: Partial<LLMConfig>) => Promise<void>;
};

const LazybonesToolbox = ({
  appId,
  config,
  handleUpdateConfig,
}: LazybonesToolboxProps) => {
  const { fetchUserInfo, token } = useUserStore(); // 获取 token
  const { appListQuery, openApiListQuery } = useLazyTools(token);

  useEffect(() => {
    fetchUserInfo();
  }, [fetchUserInfo]);

  const { data: appList } = appListQuery;

  const [apiLists, setApiLists] = useState<{ app: AppDetail }[]>([]);

  const { data: openApiList } = openApiListQuery(config.lazyUseAppId!);

  useEffect(() => {
    if (appList) {
      setApiLists(appList.map((app: AppDetail) => ({ app, apiList: [] })));
    }
  }, [appList]);

  if (!appId) {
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
              <Text mb={4}>全局的知识库选择，请前往首页进行设置。</Text>
            </Flex>
          </motion.div>
        </Flex>
      </Card>
    );
  }

  return (
    <Card p={5} borderRadius="md" w="100%" h={'70vh'}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Flex direction="column" mb={5}>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2, duration: 0.5 }}
          >
            <Flex direction="column" alignItems="center" textAlign="center">
              <ChatIcon boxSize={10} color="blue.500" mb={4} />
              <Heading size="md" mb={2}>
                信鸽知识库知识库
              </Heading>
              <Text mb={4}>
                请选择您在当前实例中使用的知识库和密钥（注意，这里会覆盖您全局的设置）。
              </Text>
            </Flex>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            <MySelect
              options={apiLists.map(({ app }) => ({
                value: app._id,
                label: app.name,
              }))}
              value={config.lazyUseAppId}
              onChange={(value) => {
                handleUpdateConfig({ lazyUseAppId: value, lazyUseOpenId: '' });
              }}
              placeholder="请选择应用"
              showError
            />
          </motion.div>
        </Flex>
        <AnimatePresence>
          {!config.lazyUseOpenId && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Box
                bg="red.100"
                borderRadius="md"
                p={3}
                display="flex"
                alignItems="center"
                mb={5}
              >
                <WarningIcon color="red.500" mr={2} />
                <Text fontWeight="bold" color="red.500">
                  必须选择使用的密钥，否则无法使用信鸽知识库
                </Text>
              </Box>
            </motion.div>
          )}
        </AnimatePresence>
        <Flex direction="column" mb={5}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.5 }}
          >
            <MySelect
              options={
                openApiList?.map((api) => ({
                  value: api.apiKey,
                  label: api.name,
                })) || []
              }
              value={config.lazyUseOpenId}
              onChange={(value) => handleUpdateConfig({ lazyUseOpenId: value })}
              placeholder="请选择使用的密钥"
              showError
            />
          </motion.div>
        </Flex>
      </motion.div>
    </Card>
  );
};

export default LazybonesToolbox;
