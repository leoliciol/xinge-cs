import React from 'react';
import { VStack, Button, Link, Divider, Text } from '@chakra-ui/react';
import { PluginSnippetList } from '../../../common/utils/plugins/system';

type SnippetListProps = {
  insertCodeAtEnd: (code: string) => void;
};

const SnippetList = ({ insertCodeAtEnd }: SnippetListProps) => {
  return (
    <VStack align="stretch" spacing={1} alignItems="flex-start">
      <Text fontWeight="bold" mb={2}>
        库片段代码
      </Text>

      <Link
        href="https://doc.lazaytools.top/category/%E6%8F%92%E4%BB%B6%E7%BC%96%E5%86%99%E7%A4%BA%E4%BE%8B"
        isExternal
        color="blue.500"
        fontSize="xs"
        mb={2}
      >
        📚 打开插件编写文档
      </Link>
      <Divider />

      {PluginSnippetList.map((snippet, index) => (
        <Button
          key={index}
          size="xs"
          variant="link"
          onClick={() => insertCodeAtEnd(snippet.code)}
        >
          {snippet.name}
        </Button>
      ))}
    </VStack>
  );
};

export default SnippetList;
