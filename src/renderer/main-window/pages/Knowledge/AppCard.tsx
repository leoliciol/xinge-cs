import React, { useState } from 'react';
import {
  Text,
  Box,
  Image,
  Flex,
  Divider,
  Tooltip,
  IconButton,
  HStack,
} from '@chakra-ui/react';
import { FaRegEye } from 'react-icons/fa';
import { ExternalLinkIcon } from '@chakra-ui/icons';
import { LLMConfig } from '../../../common/services/apis/types';
import { AppDetail } from '../../../common/services/lazytools/lazytools';

const AppCard = ({
  app,
  config,
  handleUseApp,
}: {
  config: LLMConfig;
  app: AppDetail;
  handleUseApp: (appId: string) => void;
}) => {
  const [selected, setSelected] = useState(false);
  const handleMouseEnter = () => setSelected(true);
  const handleMouseLeave = () => setSelected(false);

  const handleViewApp = (url: string) => {
    window.open(url, '_blank');
  };

  return (
    <Box
      key={app._id}
      position="relative"
      borderWidth="1px"
      borderRadius="lg"
      overflow="hidden"
      borderStyle="solid"
      p={4}
      bg={selected ? 'white' : 'gray.50'}
      boxShadow={selected ? 'lg' : 'none'}
      borderColor={selected ? 'blue.500' : 'gray.200'}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {config.lazyUseAppId === app._id && (
        <Box
          position="absolute"
          top={0}
          right={0}
          bg="green.500"
          color="white"
          px={2}
          py={2}
          borderBottomLeftRadius="md"
        >
          已激活
        </Box>
      )}

      <Flex>
        <Image
          src={app.avatar}
          alt={`${app.name} avatar`}
          w={'50px'}
          h={'50px'}
        />
        <Box ml={2}>
          <Text textAlign="left">{app.name}</Text>
          <Text mt={1} textAlign="left" fontSize={'sm'} color="gray.500">
            {app.intro || '暂无介绍'}
          </Text>
        </Box>
      </Flex>
      <Divider my={3} />
      <HStack spacing="2">
        <Tooltip label="查看应用" aria-label="View App">
          <IconButton
            aria-label="查看应用"
            icon={<ExternalLinkIcon />}
            onClick={() =>
              handleViewApp(
                `https://chat.lazaytools.top/app/detail?appId=${app._id}`,
              )
            }
          />
        </Tooltip>
        <Tooltip label="使用" aria-label="Use App">
          <IconButton
            aria-label="使用"
            icon={<FaRegEye />}
            onClick={() => handleUseApp(app._id)}
          >
            使用
          </IconButton>
        </Tooltip>
      </HStack>
    </Box>
  );
};

export default AppCard;
