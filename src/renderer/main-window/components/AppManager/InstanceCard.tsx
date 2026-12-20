import React from 'react';
import {
  Box,
  Flex,
  HStack,
  IconButton,
  Text,
  Switch,
  Avatar,
} from '@chakra-ui/react';
import { SettingsIcon, DeleteIcon } from '@chakra-ui/icons';
import defaultPlatformIcon from '../../../../../assets/base/default-platform-icon.png';
import { Instance } from '../../../common/services/apis/types';

type InstanceCardComponentProps = {
  instance: Instance;
  handleDelete: (taskId: string) => void;
  handlePause: (taskId: string, isPaused: boolean) => void;
  openSettings: () => void;
};

const InstanceCardComponent = ({
  instance,
  handleDelete,
  openSettings,
  handlePause,
}: InstanceCardComponentProps) => {
  const formatTime = (time: string) => {
    return time.split('T')[0];
  };

  return (
    <Flex
      w="100%"
      h="60px"
      align="center"
      px={4}
      py={2}
      justify="space-between"
      borderRadius="10px"
      transition="background 0.2s ease-out"
      _hover={{ bg: 'rgba(79,209,232,0.04)' }}
    >
      <Flex align="center" direction="row">
        <HStack spacing={3}>
          <Box
            borderRadius="full"
            border="1px solid"
            borderColor={instance.is_paused ? 'xinge.border' : 'xinge.borderStrong'}
            boxShadow={
              instance.is_paused
                ? 'none'
                : '0 0 14px rgba(79,209,232,0.25)'
            }
            overflow="hidden"
            bg="xinge.bg"
            flexShrink={0}
          >
            <Avatar
              src={instance.avatar || defaultPlatformIcon}
              size="sm"
              objectFit="contain"
              bg="xinge.bg"
            />
          </Box>
          <Flex direction="column" ml={2}>
            <HStack spacing={2}>
              <Box
                w="7px"
                h="7px"
                borderRadius="full"
                bg={instance.is_paused ? 'xinge.textMuted' : 'xinge.primary'}
                boxShadow={
                  instance.is_paused
                    ? 'none'
                    : '0 0 10px rgba(79,209,232,0.75)'
                }
              />
              <Text fontSize="13px" color="xinge.text">
                任务ID：{instance.task_id}
              </Text>
            </HStack>
            <Text fontSize="12px" color="xinge.textMuted">
              创建时间：{formatTime(instance.created_at)}
            </Text>
          </Flex>
        </HStack>
      </Flex>

      <Text fontSize="12px" color="xinge.textMuted">
        触发回复：
        <Text as="span" color="xinge.accent" fontWeight={700} mx={1}>
          {instance.trigger_count || 0}
        </Text>
        次
      </Text>
      <HStack spacing={3}>
        <Text fontSize="12px" color="xinge.textSecondary" whiteSpace="nowrap">
          自动回复
        </Text>
        <Switch
          isChecked={!instance.is_paused}
          size="lg"
          colorScheme="cyan"
          sx={{
            '& .chakra-switch__track': {
              bg: 'whiteAlpha.300',
              transition: 'all 0.2s ease-out',
            },
            '& .chakra-switch__track[data-checked]': {
              bg: 'xinge.primary',
              boxShadow: '0 0 14px rgba(79,209,232,0.55)',
            },
          }}
          onChange={() => handlePause(instance.task_id, !instance.is_paused)}
        />
        <IconButton
          fontSize="15px"
          aria-label="Settings"
          variant="ghost"
          color="xinge.textMuted"
          _hover={{ color: 'xinge.primary', bg: 'rgba(79,209,232,0.1)' }}
          icon={<SettingsIcon />}
          onClick={(e) => {
            e.stopPropagation(); // 阻止点击事件冒泡
            openSettings();
          }}
        />
        <IconButton
          aria-label="Delete instance"
          variant="ghost"
          color="xinge.textMuted"
          _hover={{ color: 'xinge.danger', bg: 'rgba(255,107,122,0.1)' }}
          icon={<DeleteIcon />}
          onClick={(e) => {
            e.stopPropagation(); // 阻止点击事件冒泡
            handleDelete(instance.task_id);
          }}
        />
      </HStack>
    </Flex>
  );
};

export default InstanceCardComponent;
