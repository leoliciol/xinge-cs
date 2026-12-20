import React, { useEffect } from 'react';
import {
  Button,
  Box,
  Flex,
  Link,
  Image,
  Heading,
  Text,
} from '@chakra-ui/react';
import useUserStore from '../../hooks/useUserStore';

const Login = () => {
  const { login } = useUserStore();
  const handleLogin = () => {
    window.electron.auth.login();
  };

  useEffect(() => {
    window.electron.ipcRenderer.on('update-login-state', async (tk: any) => {
      login(tk);
    });

    return () => {
      window.electron.ipcRenderer.remove('update-login-state');
    };
  }, [login]);

  return (
    <Box p={5} w={'100%'} bg={'gray.50'} h="100%">
      <Box as="section" position="relative">
        <Heading
          mb={6}
          fontSize={{ base: 'xl', md: '2xl', lg: '3xl' }} // 字体大小
          fontWeight="bold"
          lineHeight="shorter"
          letterSpacing={{ base: 'normal', md: 'tight' }}
          color="myText.500"
          textAlign="center" // 使标题居中
        >
          使用
          <Text
            display="inline"
            w="full"
            bgClip="text"
            bgGradient="linear(to-r, orange.400, purple.500)"
            fontWeight="extrabold"
          >
            {' '}
            信鸽知识库{' '}
          </Text>
          {'探索我们的独特问答体系，提升服务精准度与效率。'}
          <br />
          <Text
            fontSize={{ base: 'md', md: 'lg' }} // 二级标题的字体大小
            fontWeight="medium"
            color="gray.600"
            mt={4}
          >
            {'🚀 立即登录以开启您的智能体验！ 🎉'}
          </Text>
        </Heading>

        <Flex direction="column" px={{ base: 4, md: 8, lg: 20 }} py={3}>
          {/* 第一块 Hero 区域 */}
          <Flex
            mb={10}
            direction={{ base: 'column', md: 'row' }}
            alignItems="center"
            justifyContent="space-between"
          >
            <Box flex="1" mb={{ base: 4, md: 0 }} pr={{ base: 0, md: 8 }}>
              <Image
                src="https://image.quicktoolset.top/img202401101510979.png" // 替换为你的图像链接
                alt="信鸽知识库"
                borderRadius="md"
                boxSize={{ base: '100%', md: 'auto' }}
              />
            </Box>
            <Box flex="1">
              <Box
                fontSize="lg"
                textTransform="uppercase"
                fontWeight="extrabold"
              >
                {'探索信鸽知识库'}
              </Box>
              <Box
                mb={4}
                fontSize={{ base: '4xl', md: '4xl', lg: '5xl' }}
                fontWeight="bold"
                lineHeight="shorter"
                textShadow="2px 0 currentcolor"
              >
                {'满足您的 AI 需求'}
              </Box>
              <Box mb={4} fontSize="lg" letterSpacing="wider">
                {
                  '信鸽知识库引入了尖端人工智能技术，\n致力于优化您的工作流程，\n它提供了在数据处理方面无与伦比的准确性与效率。'
                }
                <Box>{'立即发现信鸽知识库的强大力量！'}</Box>
              </Box>
              <Box display="inline-flex" rounded="md" shadow="md">
                <Link
                  href="https://doc.lazaytools.top" // 更新链接指向有关 LazyGPT 的更多信息
                  isExternal
                  mt={2}
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  px={5}
                  py={3}
                  border="solid transparent"
                  fontWeight="bold"
                  w="full"
                  rounded="md"
                >
                  {'了解更多用法'}{' '}
                </Link>
              </Box>
            </Box>
          </Flex>

          {/* 第二块 Hero 区域 */}
          <Flex mb={3} alignItems="center" justifyContent="space-between">
            <Box flex="1">
              <Box
                fontSize="lg"
                textTransform="uppercase"
                fontWeight="extrabold"
              >
                {'欢迎使用信鸽知识库'}
              </Box>
              <Box
                mb={4}
                fontSize={{ base: '4xl', md: '4xl', lg: '5xl' }}
                fontWeight="bold"
                lineHeight="shorter"
                textShadow="2px 0 currentcolor"
              >
                {'开启全新体验'}
              </Box>
              <Box mb={4} fontSize="lg" letterSpacing="wider">
                {
                  '信鸽知识库为您提供智能化的工作方式，\n帮助您快速完成任务，\n从此告别繁琐的工作流程！'
                }
                <Box>{'赶快体验吧！'}</Box>
              </Box>
              <Box display="inline-flex" rounded="md" shadow="md">
                <Link
                  href="https://doc.lazaytools.top" // 更新链接指向有关 LazyGPT 的更多信息
                  isExternal
                  mt={2}
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  px={5}
                  py={3}
                  border="solid transparent"
                  fontWeight="bold"
                  w="full"
                  rounded="md"
                >
                  {'了解更多用法'}{' '}
                </Link>
              </Box>
            </Box>

            <Box flex="1" mb={{ base: 4, md: 0 }} pl={{ base: 0, md: 8 }}>
              <Image
                src="https://image.quicktoolset.top/img202401101510913.png" // 替换为你的图像链接
                alt="信鸽知识库"
                borderRadius="md"
                boxSize={{ base: '100%', md: 'auto' }}
              />
            </Box>
          </Flex>
        </Flex>
      </Box>
      <Flex justify="center" align="center" h="100%">
        <Button
          onClick={handleLogin}
          px={10}
          py={5}
          bgGradient="linear(to-r, orange.400, purple.500)"
          color="white"
          fontWeight="bold"
          fontSize="lg"
          shadow="lg"
          rounded="lg"
          _hover={{
            bgGradient: 'linear(to-r, orange.500, purple.600)',
            boxShadow: '2xl',
          }}
          _active={{
            bgGradient: 'linear(to-r, orange.600, purple.700)',
            transform: 'scale(0.95)',
            boxShadow: 'lg',
          }}
        >
          登录到信鸽知识库
        </Button>
      </Flex>
    </Box>
  );
};

export default Login;
