import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useToast } from '@chakra-ui/react';
import useUserStore from './useUserStore';
import { getConfig } from '../../common/services/apis/controller';
import { LLMConfig } from '../../common/services/apis/types';

const TokenProvider: React.FC = () => {
  const setUserInfo = useUserStore((state) => state.setUserInfo);
  const fetchUserInfo = useUserStore((state) => state.fetchUserInfo);
  const toast = useToast();
  // 使用 react-query 获取 token
  const {
    data: token,
    isLoading,
    error,
  } = useQuery(['config', 'llm', 'token'], async () => {
    const resp = await getConfig<LLMConfig>({ type: 'llm' });
    return resp?.data?.lazyToken || '';
  });

  useEffect(() => {
    if (error) {
      toast({
        position: 'top',
        title: '获取用户信息失败',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  }, [error, toast]);

  useEffect(() => {
    if (!isLoading && token) {
      setUserInfo({ token });
      fetchUserInfo().catch((err) =>
        console.error('Failed to fetch user info:', err),
      );
    }
  }, [token, isLoading, setUserInfo, fetchUserInfo]);

  return null; // 这个组件不需要渲染任何内容
};

export default TokenProvider;
