import React, { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Text,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  VStack,
  Heading,
  Link,
  Image,
  useToast,
  Divider,
  Center,
} from '@chakra-ui/react';
import { motion, useAnimation } from 'framer-motion';
import { ExternalLinkIcon } from '@chakra-ui/icons';
import PageContainer from '../../../common/components/PageContainer';
import { getVersionInfo } from '../../../common/services/system/controller';
import { trackPageView } from '../../../common/services/analytics';
import LogoIcon from '../../../../../assets/icon.png';

const AboutPage: React.FC = () => {
  const toast = useToast();
  const currentVersion = window.electron.ipcRenderer.get('get-version');
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [updates, setUpdates] = useState<
    {
      version: string;
      url: string;
      description: string;
    }[]
  >([]);

  const logoAnimation = useAnimation();

  const checkUpdate = async () => {
    const cv = window.electron.ipcRenderer.get('get-version');
    const versionUpdates = await getVersionInfo(cv);
    if (versionUpdates.length > 0) {
      setUpdates(versionUpdates);
      setIsUpdateModalOpen(true);
    } else {
      toast({
        title: '已经是最新版本',
        position: 'top',
        status: 'success',
        duration: 1000,
        isClosable: true,
      });
    }
  };

  const confirmUpdate = () => {
    const latestVersion = updates[0];
    if (latestVersion) {
      window.electron.ipcRenderer.sendMessage('open-url', latestVersion.url);
    }
  };

  useEffect(() => {
    trackPageView('AboutPage');
    logoAnimation.start({
      rotate: [0, 10, -10, 0],
      transition: {
        repeat: Infinity,
        duration: 2,
        ease: 'easeInOut',
      },
    });
  }, [logoAnimation]);

  return (
    <PageContainer>
      <Center>
        <VStack spacing={12} align="center" maxWidth="800px">
          <motion.div
            animate={logoAnimation}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
          >
            <Image src={LogoIcon} alt="Logo" width="150px" mb={2} />
          </motion.div>

          <Box textAlign="center">
            <Heading
              as="h1"
              size="2xl"
              mb={6}
              fontWeight="bold"
              color="gray.700"
              bgGradient="linear(to-l, #7928CA, #FF0080)"
              bgClip="text"
            >
              关于信鸽知识库
            </Heading>
            <Text fontSize="lg" mb={8} color="gray.600">
              本项目是基于大模型的智能对话客服工具，支持多个平台接入，可选择
              GPT3.5/GPT4.0，能处理文本、语音和图片，通过插件访问操作系统和互联网等外部资源，支持基于自有知识库定制企业
              AI 应用。
            </Text>
          </Box>

          <Box textAlign="center">
            <Heading as="h2" size="xl" mb={2} color="gray.700">
              使用说明
            </Heading>
            <Link
              href="https://doc.lazaytools.top/docs"
              isExternal
              fontSize="lg"
              color="blue.500"
              _hover={{ color: 'blue.600', textDecoration: 'none' }}
            >
              信鸽知识库使用说明 <ExternalLinkIcon mx="2px" />
            </Link>
          </Box>

          <Box textAlign="center">
            <Heading as="h2" size="xl" mb={2} color="gray.700">
              联系方式
            </Heading>
            <Text fontSize="lg" mb={2} color="gray.600">
              扫码添加微信小助手，备注信鸽即可。
            </Text>
            <Center>
              <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                <Image
                  src="https://image.quicktoolset.top/img202406172039969.png"
                  alt="WeChat QR Code"
                  maxWidth="200px"
                />
              </motion.div>
            </Center>
          </Box>

          <Divider my={2} />

          <Box textAlign="center">
            <Heading as="h2" size="xl" mb={2} color="gray.700">
              版本信息
            </Heading>
            <Text fontSize="lg" mb={2} color="gray.600">
              信鸽 {currentVersion}
            </Text>
            <Button
              size="lg"
              onClick={checkUpdate}
              colorScheme="blue"
              _hover={{ bg: 'blue.600' }}
            >
              检查更新
            </Button>
          </Box>
        </VStack>
      </Center>

      <Modal
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
      >
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>版本更新</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Text>当前版本是 {currentVersion}. 检查到以下更新：</Text>
            <VStack spacing={4} mt="20px">
              {updates.map((update, index) => (
                <Box key={index}>
                  <Text>{update.description}</Text>
                </Box>
              ))}
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button
              colorScheme="blue"
              mr={3}
              onClick={confirmUpdate}
              _hover={{ bg: 'blue.600' }}
            >
              立即更新到最新版本
            </Button>
            <Button
              variant="ghost"
              onClick={() => setIsUpdateModalOpen(false)}
              _hover={{ bg: 'gray.100' }}
            >
              关闭
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </PageContainer>
  );
};

export default AboutPage;
