import React, { useState, KeyboardEvent } from 'react';
import { Button, Box, HStack, Text, Input, Select } from '@chakra-ui/react';
import { Message, RoleType } from '../../../../../common/services/apis/types';

type MessageListProps = {
  messages: Message[];
  removeMessage: (index: number) => void;
  updateMessage: (index: number, updatedMessage: Partial<Message>) => void;
};

const MessageList = ({
  messages,
  removeMessage,
  updateMessage,
}: MessageListProps) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const handleEdit = (index: number) => {
    setEditingIndex(index);
  };

  const handleChange = (index: number, field: keyof Message, value: string) => {
    updateMessage(index, { [field]: value });
  };

  const handleBlur = () => {
    setEditingIndex(null);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLSpanElement>, index: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleEdit(index);
    }
  };

  const getRoleDisplay = (role: RoleType) => {
    switch (role) {
      case 'SELF':
        return '自己的消息';
      case 'OTHER':
        return '别人的消息';
      case 'SYSTEM':
        return '系统消息';
      default:
        return role;
    }
  };

  return (
    <>
      {messages.map((msg, index) => (
        <HStack
          key={index}
          justify="space-between"
          mb={2}
          bg={msg.role === 'SELF' ? 'blue.100' : 'gray.100'}
          p={2}
          borderRadius="md"
        >
          <Box flex={1}>
            {editingIndex === index ? (
              <>
                <Input
                  value={msg.sender}
                  onChange={(e) =>
                    handleChange(index, 'sender', e.target.value)
                  }
                  placeholder="发送者"
                  mb={2}
                />
                <Input
                  value={msg.content}
                  onChange={(e) =>
                    handleChange(index, 'content', e.target.value)
                  }
                  placeholder="消息内容"
                  mb={2}
                />
                <Select
                  value={msg.role}
                  onChange={(e) =>
                    handleChange(index, 'role', e.target.value as RoleType)
                  }
                  mb={2}
                >
                  <option value="SELF">自己的消息</option>
                  <option value="OTHER">别人的消息</option>
                  <option value="SYSTEM">系统消息</option>
                </Select>
              </>
            ) : (
              <>
                <Text fontSize="sm" fontWeight="bold">
                  {msg.sender}
                </Text>
                <Text
                  fontSize="sm"
                  onClick={() => handleEdit(index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  tabIndex={0}
                  role="button"
                  cursor="pointer"
                  minHeight="24px"
                >
                  {msg.content || <em style={{ color: 'gray' }}>点击编辑</em>}
                </Text>
                <Text fontSize="xs" color="gray.500">
                  ({getRoleDisplay(msg.role)} - {msg.type})
                </Text>
              </>
            )}
          </Box>
          <Button
            size="sm"
            colorScheme="red"
            onClick={() => removeMessage(index)}
          >
            删除
          </Button>
          {editingIndex === index && (
            <Button size="sm" colorScheme="blue" onClick={handleBlur}>
              保存
            </Button>
          )}
        </HStack>
      ))}
    </>
  );
};

export default MessageList;
