import React, { useState, KeyboardEvent } from 'react';
import {
  Table,
  Thead,
  Tbody,
  Th,
  Tr,
  Td,
  Button,
  Input,
  Tooltip,
  Text,
  useToast,
} from '@chakra-ui/react';
import { ContextKeyMap } from '../../../../../common/utils/constants';

type ContextTableProps = {
  context: Record<string, string>;
  onDelete: (key: string) => void;
  onUpdate: (key: string, newValue: string) => void;
};

const MAX_KEY_LENGTH = 20; // 设置最大显示长度

const truncateText = (text: string, maxLength: number) => {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
};

const ContextTable = ({ context, onDelete, onUpdate }: ContextTableProps) => {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const toast = useToast();

  const handleEdit = (key: string) => {
    setEditingKey(key);
  };

  const handleChange = (key: string, newValue: string) => {
    onUpdate(key, newValue);
  };

  const handleBlur = () => {
    setEditingKey(null);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLSpanElement>, key: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleEdit(key);
    }
  };

  const handleDisabledKey = (key: string) => {
    if (
      key === 'CTX_APP_NAME' ||
      key === 'CTX_APP_ID' ||
      key === 'CTX_INSTANCE_ID'
    ) {
      return true;
    }

    return false;
  };

  const handleCopyKey = (key: string) => {
    navigator.clipboard
      .writeText(key)
      // eslint-disable-next-line promise/always-return
      .then(() => {
        toast({
          title: '已复制到剪贴板',
          description: `已复制 key: ${key}`,
          status: 'success',
          duration: 2000,
          position: 'top',
          isClosable: true,
        });
      })
      .catch((err) => {
        console.error('复制失败:', err);
        toast({
          title: '复制失败',
          description: '无法复制到剪贴板',
          status: 'error',
          duration: 2000,
          position: 'top',
          isClosable: true,
        });
      });
  };

  return (
    <Table variant="simple">
      <Thead>
        <Tr>
          <Th>上下文主键</Th>
          <Th>上下文的值</Th>
          <Th>操作</Th>
        </Tr>
      </Thead>
      <Tbody>
        {Object.entries(context).map(([key, value], index) => (
          <Tr key={index}>
            <Td
              maxWidth="160px"
              overflow="hidden"
              textOverflow="ellipsis"
              whiteSpace="nowrap"
            >
              <Tooltip label={`点击复制: ${key}`} placement="top-start">
                <div
                  onClick={() => handleCopyKey(key)}
                  onKeyDown={(e) => handleKeyDown(e, key)}
                  tabIndex={0}
                  role="button"
                  style={{ cursor: 'pointer' }}
                >
                  {ContextKeyMap[key as keyof typeof ContextKeyMap] ||
                    truncateText(key, MAX_KEY_LENGTH)}
                  <Text as="span" color="gray.500" fontSize="sm" ml={2}>
                    ({truncateText(key, MAX_KEY_LENGTH)})
                  </Text>
                </div>
              </Tooltip>
            </Td>
            <Td>
              {editingKey === key ? (
                <Input
                  defaultValue={value}
                  onChange={(e) => handleChange(key, e.target.value)}
                  onBlur={handleBlur}
                  autoFocus
                />
              ) : (
                <span
                  onClick={() => handleEdit(key)}
                  onKeyDown={(e) => handleKeyDown(e, key)}
                  tabIndex={0}
                  role="button"
                  style={{
                    cursor: 'pointer',
                    display: 'block',
                    minHeight: '24px',
                  }}
                >
                  {value || <em style={{ color: 'gray' }}>点击编辑</em>}
                </span>
              )}
            </Td>
            <Td>
              <Button
                colorScheme="red"
                size="sm"
                onClick={() => onDelete(key)}
                isDisabled={handleDisabledKey(key)}
              >
                删除
              </Button>
            </Td>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
};

export default ContextTable;
