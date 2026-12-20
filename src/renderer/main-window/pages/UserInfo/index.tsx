import React, { useCallback } from 'react';
import {
  Text,
  VStack,
  Avatar,
  Box,
  Button,
  HStack,
  GridItem,
  Grid,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import useUserStore from '../../hooks/useUserStore';
import Login from '../../components/Login';
import MyLoading from '../../../common/components/MyLoading';
import MembershipCard from '../../components/MembershipCard';
import { getLazyConfig } from '../../../common/services/lazytools/controller';

const UserInfo: React.FC = () => {
  const {
    nickname,
    account,
    team,
    avatar,
    version,
    token,
    isLoading,
    membership,
    logout,
  } = useUserStore();

  const { data: resp } = useQuery(['lazyConfig'], getLazyConfig);

  const handleEditInfo = useCallback(() => {
    window.electron.ipcRenderer.sendMessage(
      'open-url',
      'https://chat.lazaytools.top/account',
    );
  }, []);

  const handleLogout = useCallback(() => {
    logout();
  }, [logout]);

  if (isLoading) {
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
        <MyLoading />
      </VStack>
    );
  }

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
      {!isLoading && token ? (
        <Box w="100%" position="relative">
          {/* 背景部分 */}
          <Box
            w="100%"
            h="200px"
            position="relative"
            bg="linear-gradient(to bottom, #c2e9fb 50%, #fff 50%)"
          >
            <Box
              w="100%"
              h="50%"
              bg="white"
              clipPath="polygon(0 0, 100% 0, 100% 100%, 0% 100%)"
              backgroundImage="repeating-linear-gradient(45deg, #c2e9fb, #c2e9fb 10px, #fdfbfb 10px, #fdfbfb 20px)"
            />

            {/* 头像 */}
            <Box
              position="absolute"
              top="50%"
              left="10%"
              transform="translateY(-50%)"
            >
              <Avatar
                name={nickname}
                src={avatar}
                size="2xl"
                borderColor="white"
                borderWidth="2px"
              />
            </Box>
          </Box>

          {/* 信息部分 */}
          <Box w="100%" h="auto" pl="10%" pr="10%" pb="20px">
            <Grid templateColumns="1fr 550px" gap={6}>
              <GridItem>
                <VStack align="start" spacing={4}>
                  <Text fontSize="2xl" fontWeight="bold">
                    昵称: {nickname}
                  </Text>
                  <Text fontSize="xl">邮箱: {account}</Text>
                  <Text fontSize="xl">所在团队: {team}</Text>
                  <Text fontSize="xl">权益版本: {version}</Text>

                  <HStack spacing={4}>
                    <Button
                      colorScheme="teal"
                      variant="outline"
                      alignSelf="flex-start"
                      onClick={handleEditInfo}
                    >
                      编辑信息
                    </Button>
                    <Button
                      colorScheme="red"
                      variant="outline"
                      alignSelf="flex-start"
                      onClick={handleLogout}
                    >
                      退出登录
                    </Button>
                  </HStack>
                </VStack>
              </GridItem>

              {resp?.vipPlans && resp.vipPlans?.enable && (
                <GridItem>
                  <MembershipCard membership={membership} />
                </GridItem>
              )}
            </Grid>
          </Box>
        </Box>
      ) : (
        <Login />
      )}
    </VStack>
  );
};

export default UserInfo;
