import React from 'react';
import {
  Box,
  Text,
  Divider,
  Tag,
  Flex,
  Button,
  Tooltip,
  Link,
  useColorModeValue,
  Badge,
  HStack,
} from '@chakra-ui/react';
import { FaBook, FaPlus, FaCopy, FaTrash, FaPlay } from 'react-icons/fa';
import { Plugin } from '../../../common/services/apis/types';

interface PluginCardProps {
  plugin: Plugin;
  isActive: boolean;
  onActivate: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCopy: (plugin: Plugin) => void;
}

const PluginCard: React.FC<PluginCardProps> = ({
  plugin,
  isActive,
  onActivate,
  onEdit,
  onDelete,
  onCopy,
}) => {
  const bgColor = useColorModeValue('white', 'gray.700');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const hoverBorderColor = useColorModeValue('blue.500', 'blue.300');

  const renderPluginContent = () => {
    switch (plugin.type) {
      case 'guide':
        return <GuideContent plugin={plugin} />;
      case 'custom':
        return <CustomContent onEdit={onEdit} />;
      case 'plugin':
        return (
          <PluginContent
            plugin={plugin}
            isActive={isActive}
            onCopy={() => onCopy(plugin)}
            onActivate={onActivate}
            onDelete={onDelete}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Box
      position="relative"
      borderWidth="1px"
      borderRadius="lg"
      overflow="hidden"
      p={6}
      bg={bgColor}
      boxShadow="md"
      borderColor={borderColor}
      _hover={{
        boxShadow: 'lg',
        borderColor: hoverBorderColor,
      }}
      transition="all 0.3s"
      onClick={() => {
        if (plugin.source === 'custom') {
          onEdit();
        }
      }}
    >
      {renderPluginContent()}
    </Box>
  );
};

const GuideContent: React.FC<{ plugin: Plugin }> = ({ plugin }) => (
  <Flex direction="column" align="center" justify="center" height="100%">
    <HStack flex={1} align="center" justify="flex-start" width="100%">
      <Text fontSize="6xl" mb={4}>
        {plugin.icon}
      </Text>
      <Text
        fontWeight="bold"
        fontSize="xl"
        textAlign="left"
        whiteSpace="pre-line"
        mb={6}
        ml={4}
      >
        {plugin.title}
      </Text>
    </HStack>
    <Divider my={6} />
    <Link
      href="https://doc.lazaytools.top/tutorial-extras/plugin-docs/plugin"
      isExternal
    >
      <Button leftIcon={<FaBook />} colorScheme="blue" variant="outline">
        查看指南
      </Button>
    </Link>
  </Flex>
);

const CustomContent: React.FC<{ onEdit?: () => void }> = ({ onEdit }) => (
  <Flex direction="column" align="center" justify="center" height="100%">
    <Button
      leftIcon={<FaPlus />}
      colorScheme="blue"
      size="lg"
      mb={6}
      onClick={onEdit}
    >
      创建自定义工具
    </Button>
    <Divider my={6} />
    <Link
      href="https://doc.lazaytools.top/tutorial-extras/plugin-docs/plugin"
      isExternal
    >
      <Button leftIcon={<FaBook />} variant="outline">
        查看指南
      </Button>
    </Link>
  </Flex>
);

const PluginContent: React.FC<{
  plugin: Plugin;
  isActive: boolean;
  onCopy: () => void;
  onActivate: () => void;
  onDelete?: () => void;
}> = ({ plugin, isActive, onActivate, onDelete, onCopy }) => {
  return (
    <>
      {isActive && (
        <Badge colorScheme="green" position="absolute" top={2} right={2} p={1}>
          当前使用中
        </Badge>
      )}
      <Flex align="center" mb={4}>
        <Text fontSize="4xl" mr={4}>
          {plugin.icon}
        </Text>
        <Box>
          <Text fontWeight="bold" fontSize="xl">
            {plugin.title}
          </Text>
          <Text color="gray.500">{plugin.author}</Text>
        </Box>
      </Flex>
      <Text mb={4}>{plugin.description}</Text>
      <Flex wrap="wrap" mb={4}>
        {plugin.tags?.map((tag, idx) => (
          <Tag key={idx} mr={2} mt={2} colorScheme="blue">
            {tag}
          </Tag>
        ))}
      </Flex>
      <Flex position="absolute" bottom={4} right={4}>
        {!isActive && (
          <Tooltip label={plugin.source === 'custom' ? '激活插件' : '复制插件'}>
            <Button
              leftIcon={plugin.source === 'custom' ? <FaPlay /> : <FaCopy />}
              colorScheme={'blue'}
              variant="outline"
              size="sm"
              mr={2}
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                if (plugin.source === 'custom') {
                  onActivate();
                } else {
                  onCopy();
                }
              }}
            >
              {plugin.source === 'custom' ? '使用' : '复制'}
            </Button>
          </Tooltip>
        )}

        {plugin.source === 'custom' && (
          <Tooltip label="删除插件">
            <Button
              leftIcon={<FaTrash />}
              colorScheme="red"
              variant="outline"
              size="sm"
              onClick={(e: React.MouseEvent) => {
                e.stopPropagation();
                if (onDelete) {
                  onDelete();
                }
              }}
            >
              删除
            </Button>
          </Tooltip>
        )}
      </Flex>
    </>
  );
};

export default PluginCard;
