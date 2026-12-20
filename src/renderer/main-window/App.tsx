import React, { useState, useEffect } from 'react';
import {
  MemoryRouter as Router,
  Routes,
  Route,
  Link,
  useLocation,
} from 'react-router-dom';
import {
  ChakraProvider,
  Flex,
  Box,
  Text,
  Button,
  HStack,
} from '@chakra-ui/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FaKey } from 'react-icons/fa';

import ErrorBoundary from '../common/components/ErrorBoundary';
import FullScreenLoader from './pages/FullScreenLoader';
import Updater from './components/Updater';
import SystemCheck from './components/SystemCheck';
import { BroadcastProvider } from './hooks/useBroadcastContext';
import TokenProvider from './hooks/tokenProvider';
import '../common/App.css';
import theme from '../common/styles/theme';
import { trackPageView } from '../common/services/analytics';
import HomePage from './pages/Home';
import KnowledgeBase from './pages/KnowledgeBase';
import Wiki from './pages/Wiki';
import ApiKeySettings from './components/ApiKeySettings';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      keepPreviousData: true,
      refetchOnWindowFocus: false,
      retry: false,
      cacheTime: 10,
    },
  },
});

function HeaderNav() {
  const location = useLocation();
  const isKb = location.pathname.startsWith('/kb');
  const item = (active: boolean) => ({
    variant: 'ghost' as const,
    size: 'sm' as const,
    color: active ? 'xinge.primary' : 'xinge.textSecondary',
    borderBottom: '2px solid',
    borderColor: active ? 'xinge.primary' : 'transparent',
    borderRadius: '8px 8px 0 0',
    boxShadow: active ? '0 6px 16px -8px rgba(79,209,232,0.8)' : 'none',
    _hover: {
      color: 'xinge.text',
      bg: 'rgba(79,209,232,0.08)',
    },
  });
  return (
    <HStack spacing={2}>
      <Button as={Link} to="/" {...item(!isKb)}>
        首页
      </Button>
      <Button as={Link} to="/kb" {...item(isKb)}>
        Wiki 知识库
      </Button>
    </HStack>
  );
}

function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isKeyOpen, setKeyOpen] = useState(false);
  const currentVersion = window.electron.ipcRenderer.get('get-version');

  useEffect(() => {
    window.electron.ipcRenderer.on('check-health', (health) => {
      setIsLoaded(health as boolean);
    });

    return () => {
      window.electron.ipcRenderer.remove('check-health');
    };
  }, []);

  useEffect(() => {
    trackPageView(`XinGe-${currentVersion}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ChakraProvider theme={theme}>
        <BroadcastProvider>
          <ErrorBoundary>
            <TokenProvider />
            <Router>
              {isLoaded ? (
                <Flex direction="column" minH="100vh" bg="xinge.bg">
                  <Flex
                    as="header"
                    h="56px"
                    px={6}
                    align="center"
                    justify="space-between"
                    bg="rgba(11,16,32,0.72)"
                    backdropFilter="blur(14px)"
                    position="sticky"
                    top="0"
                    zIndex="1000"
                    flexShrink={0}
                    _after={{
                      content: '""',
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: '1px',
                      background:
                        'linear-gradient(90deg, rgba(79,209,232,0) 0%, #4FD1E8 35%, #D9B26A 100%)',
                      opacity: 0.85,
                    }}
                  >
                    <Text
                      fontSize="20px"
                      fontWeight={700}
                      letterSpacing="0.16em"
                      bgGradient="linear-gradient(90deg, #E8EEF9 0%, #4FD1E8 58%, #D9B26A 100%)"
                      bgClip="text"
                      color="transparent"
                    >
                      信鸽
                    </Text>
                    <HeaderNav />
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<FaKey />}
                      onClick={() => setKeyOpen(true)}
                    >
                      API Key 设置
                    </Button>
                  </Flex>

                  <Box flex="1" minH="0">
                    <Routes>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/kb" element={<Wiki />} />
                    </Routes>
                  </Box>
                </Flex>
              ) : (
                <FullScreenLoader />
              )}
              <ApiKeySettings
                isOpen={isKeyOpen}
                onClose={() => setKeyOpen(false)}
              />
              <SystemCheck />
              <Updater />
            </Router>
          </ErrorBoundary>
        </BroadcastProvider>
      </ChakraProvider>
    </QueryClientProvider>
  );
}

export default App;
