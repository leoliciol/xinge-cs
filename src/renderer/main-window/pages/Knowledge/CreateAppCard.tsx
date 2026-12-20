import React, { useState } from 'react';
import {
  Text,
  Flex,
  Divider,
  IconButton,
  HStack,
  Link,
} from '@chakra-ui/react';
import { FaBook, FaPlus } from 'react-icons/fa';

const CreateAppCard = () => {
  const [selected, setSelected] = useState(false);
  const handleMouseEnter = () => setSelected(true);
  const handleMouseLeave = () => setSelected(false);

  return (
    <Flex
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
      <Flex
        direction="column"
        align="flex-start"
        justify="center"
        height="100%"
        onClick={() => {
          window.open('https://chat.lazaytools.top/app/list', '_blank');
        }}
      >
        <Flex align="center" justify="center" flex="0 0 75%" direction="column">
          <HStack>
            <IconButton
              icon={<FaPlus />}
              aria-label="Add Custom Tool"
              variant="outline"
              mr={2}
            />
            <Text fontWeight="bold">创建自定义应用</Text>
          </HStack>
        </Flex>
        <Divider my={4} />
        <Flex align="center" flex="0 0 25%" mb={2}>
          <FaBook />
          <Link
            href="https://doc.lazaytools.top/tutorial-extras/databases"
            isExternal
          >
            <Text ml={2}>查看指南</Text>
          </Link>
        </Flex>
      </Flex>
    </Flex>
  );
};

export default CreateAppCard;
