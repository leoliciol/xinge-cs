import React, { useState, useRef } from 'react';
import {
  Button,
  useToast,
  HStack,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  Box,
  TabPanel,
  useDisclosure,
  AlertDialog,
  AlertDialogOverlay,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogBody,
  AlertDialogFooter,
} from '@chakra-ui/react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  FiChevronLeft,
  // FiShare2,
  FiTrash2,
  FiPlusCircle,
} from 'react-icons/fi';
import { NORMAL_PLUGIN } from '../../../common/utils/plugins/system/normal';
import {
  addCustomPlugin,
  updateCustomPlugin,
  deleteCustomPlugin,
  addThirdPartyPlugin,
} from '../../../common/services/apis/controller';
import { Plugin } from '../../../common/services/apis/types';
import ChatTestBox from '../../components/ChatTestBox';
import PluginBasicInfo from './PluginBasicInfo';
import PluginEditorCom from './PluginEditor';
import PluginVariables from './PluginVariables';
import useGlobalStore from '../../hooks/useGlobalStore';
import useUserStore from '../../hooks/useUserStore';

const MotionBox = motion(Box);

const PluginEdit = () => {
  const { token } = useUserStore(); // 获取 token
  const { isOpen, onOpen, onClose } = useDisclosure();
  const {
    isOpen: isOpenShare,
    onOpen: onOpenShare,
    onClose: onCloseShare,
  } = useDisclosure();
  const cancelRef = useRef<any>();
  const toast = useToast();
  const navigate = useNavigate();
  const { currentPlugin } = useGlobalStore();

  const [plugin, setPlugin] = useState<Plugin>(
    currentPlugin || {
      title: '新建插件',
      description: '这是一个自定义插件~',
      code: NORMAL_PLUGIN,
      icon: '😀',
      tags: [],
      type: 'plugin',
      source: 'custom',
    },
  );

  const handleAddNewPlugin = async () => {
    try {
      await addCustomPlugin({
        ...plugin,
        code: plugin.code || NORMAL_PLUGIN,
      });
      toast({
        title: '新增插件成功',
        position: 'top',
        description: '插件已添加',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      const errormsg =
        error instanceof Error ? error.message : JSON.stringify(error);
      toast({
        title: '新增插件失败',
        position: 'top',
        description: errormsg,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleDeletePlugin = async () => {
    if (!plugin || !plugin.id) return;
    try {
      await deleteCustomPlugin(plugin.id);
      toast({
        title: '删除插件成功',
        position: 'top',
        description: '插件已删除',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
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

  const handleSharePlugin = async () => {
    if (!plugin) return;
    try {
      await addThirdPartyPlugin(plugin, token);
      toast({
        title: '已提交成功',
        position: 'top',
        description: '插件已提交成功',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      const errormsg =
        error instanceof Error ? error.message : JSON.stringify(error);
      console.log('errormsg', errormsg);
      toast({
        title: '分享插件失败',
        position: 'top',
        description: errormsg,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleUpdateConfig = async (newConfig: Partial<Plugin>) => {
    if (!plugin) return;
    const updatedConfig = { ...plugin, ...newConfig };
    setPlugin(updatedConfig);
    try {
      await updateCustomPlugin(updatedConfig);
    } catch (error) {
      const errormsg =
        error instanceof Error ? error.message : JSON.stringify(error);
      toast({
        title: '更新插件失败',
        position: 'top',
        description: errormsg,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleSaveCode = async (inCode?: string) => {
    if (!plugin) return;
    try {
      await updateCustomPlugin({
        ...plugin,
        code: inCode || plugin.code || NORMAL_PLUGIN,
      });
      toast({
        title: '代码已保存',
        position: 'top',
        description: '插件已更新',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      const errormsg =
        error instanceof Error ? error.message : JSON.stringify(error);
      toast({
        title: '更新插件失败',
        position: 'top',
        description: errormsg,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  return (
    <MotionBox
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      width="100%"
      height="90vh"
      display="flex"
      flexDirection="column"
    >
      {plugin.source === 'custom' && (
        <MotionBox
          as={HStack}
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          spacing="4"
          width="100%"
          bg="white"
          p="4"
          boxShadow="md"
          zIndex="2"
        >
          <Button
            leftIcon={<FiChevronLeft />}
            colorScheme="teal"
            onClick={() => navigate('/plugins')}
          >
            返回列表
          </Button>
          {currentPlugin && currentPlugin.id ? (
            <>
              <Button
                leftIcon={<FiTrash2 />}
                colorScheme="red"
                onClick={onOpen}
              >
                删除插件
              </Button>

              {token && (
                <Button
                  leftIcon={<FiTrash2 />}
                  colorScheme="orange"
                  onClick={onOpenShare}
                >
                  分享插件到市场
                </Button>
              )}
            </>
          ) : (
            <Button
              leftIcon={<FiPlusCircle />}
              colorScheme="blue"
              onClick={handleAddNewPlugin}
            >
              新增插件
            </Button>
          )}
        </MotionBox>
      )}

      <MotionBox
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        flex="1"
        width="100%"
        overflowY="auto"
        p="4"
        boxShadow="md"
        bg="white"
      >
        <Tabs width="100%" height="100%" display="flex" flexDirection="column">
          <TabList>
            <Tab>插件基础信息</Tab>
            <Tab>插件参数</Tab>
            <Tab>插件编辑</Tab>
            <Tab>测试插件</Tab>
          </TabList>

          <TabPanels flex="1" overflowY="auto">
            <TabPanel height="100%">
              <PluginBasicInfo
                plugin={plugin}
                handleUpdateConfig={handleUpdateConfig}
              />
            </TabPanel>
            <TabPanel height="100%">
              <PluginVariables
                plugin={plugin}
                variables={plugin.variables || []}
                setVariables={async (variables) => {
                  await handleUpdateConfig({ variables });
                }}
              />
            </TabPanel>
            <TabPanel height="100%">
              <PluginEditorCom
                plugin={plugin}
                setPlugin={setPlugin}
                handleSaveCode={handleSaveCode}
              />
            </TabPanel>
            <TabPanel height="100%">
              <ChatTestBox code={plugin.code} variables={plugin.variables} />
            </TabPanel>
          </TabPanels>
        </Tabs>
      </MotionBox>

      <AlertDialog
        isOpen={isOpen}
        leastDestructiveRef={cancelRef}
        onClose={onClose}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              删除插件
            </AlertDialogHeader>
            <AlertDialogBody>
              你确定要删除插件吗？这个操作不可逆。
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={onClose}>
                取消
              </Button>
              <Button
                colorScheme="red"
                onClick={async () => {
                  await handleDeletePlugin();
                  onClose();
                  navigate('/plugins');
                }}
                ml={3}
              >
                删除
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>

      <AlertDialog
        isOpen={isOpenShare}
        leastDestructiveRef={cancelRef}
        onClose={onCloseShare}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              分享插件
            </AlertDialogHeader>
            <AlertDialogBody>
              你确定要分享插件吗？分享后通过在审核后将会在插件市场中展示。
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={onCloseShare}>
                取消
              </Button>
              <Button
                colorScheme="orange"
                onClick={async () => {
                  await handleSharePlugin();
                  onCloseShare();
                }}
                ml={3}
              >
                分享
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </MotionBox>
  );
};

export default PluginEdit;
