import React, { useState } from 'react';
import { Box, Button, List, ListItem, Text } from '@chakra-ui/react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDownIcon } from '@chakra-ui/icons';

type MySelectProps<T, V> = {
  options: { value: T; label: V }[];
  value: T;
  onChange: (value: T) => void;
  placeholder: string;
  showError?: boolean;
  isDisabled?: boolean; // 新增的 isDisabled 属性
};

function MySelect<
  T extends React.Key | null | undefined,
  V extends string | number | undefined,
>({
  options,
  value,
  onChange,
  placeholder,
  showError = false,
  isDisabled = false, // 设置默认值为 false
}: MySelectProps<T, V>) {
  const [isOpen, setIsOpen] = useState(false);

  const toggleDropdown = () => {
    if (!isDisabled) {
      // 只有在未禁用时才允许切换下拉菜单
      setIsOpen(!isOpen);
    }
  };

  const handleSelect = (val: T) => {
    if (!isDisabled) {
      // 只有在未禁用时才允许选择
      onChange(val);
      setIsOpen(false);
    }
  };

  const placeholderColor = () => {
    if (isDisabled) {
      return 'gray.400'; // 禁用时的颜色
    }
    if (showError && !value) {
      return 'red.500';
    }
    if (value) {
      return 'black';
    }
    return 'gray.500';
  };

  return (
    <Box position="relative" width="100%">
      <Button
        onClick={toggleDropdown}
        width="100%"
        justifyContent="space-between"
        alignItems="center"
        bg={isDisabled ? 'gray.100' : 'white'} // 禁用时的背景色
        color={placeholderColor()}
        borderWidth={1}
        borderColor={showError && !value ? 'red.500' : 'gray.200'}
        _hover={{ bg: isDisabled ? 'gray.100' : 'gray.50' }} // 禁用时不改变背景色
        _focus={{ boxShadow: isDisabled ? 'none' : 'outline' }} // 禁用时移除焦点样式
        isDisabled={isDisabled} // 使用 isDisabled 属性
      >
        <Text>
          {value
            ? options.find((opt) => opt.value === value)?.label || placeholder
            : placeholder}
        </Text>
        {!isOpen ? <ChevronDownIcon /> : <></>}
      </Button>
      <AnimatePresence>
        {isOpen &&
          !isDisabled && ( // 只有在未禁用且打开时才显示下拉列表
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <List
                position="absolute"
                width="100%"
                bg="white"
                boxShadow="md"
                borderRadius="md"
                mt={2}
                zIndex={1000}
                maxH="200px"
                overflowY="auto"
                border="1px solid"
                borderColor="gray.200"
              >
                {options.map((option) => (
                  <ListItem
                    key={option.value}
                    onClick={() => handleSelect(option.value)}
                    px={4}
                    py={2}
                    _hover={{ bg: 'gray.100' }}
                    cursor="pointer"
                  >
                    {option.label}
                  </ListItem>
                ))}
              </List>
            </motion.div>
          )}
      </AnimatePresence>
    </Box>
  );
}

export default MySelect;
