import React, { useState } from 'react';
import {
  VStack,
  Text,
  Divider,
  Button,
  useToast,
  useDisclosure,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
} from '@chakra-ui/react';
import { Plugin } from '../../../common/services/apis/types';
import { PluginTemplateList } from '../../../common/utils/plugins/system';

type TemplateListProps = {
  plugin?: Plugin;
  setPlugin: (plugin: Plugin) => void;
};

type Template = {
  name: string;
  code: string;
};

const TemplateList = ({ plugin, setPlugin }: TemplateListProps) => {
  const toast = useToast();
  const { isOpen, onOpen, onClose } = useDisclosure();
  const cancelRef = React.useRef<any>();
  const [selectedTemplate, setSelectedTemplate] = useState<{
    name: string;
    code: string;
  } | null>(null);

  const handleTemplateClick = (template: Template) => {
    setSelectedTemplate(template);
    onOpen();
  };

  const handleConfirm = () => {
    if (!selectedTemplate) return;

    setPlugin({ ...plugin, code: selectedTemplate.code });
    onClose();
    toast({
      title: '模板已应用',
      description: `已选择 ${selectedTemplate.name}`,
      status: 'success',
      duration: 2000,
      isClosable: true,
    });
  };

  return (
    <>
      {/* 靠左边对齐 */}
      <VStack align="stretch" spacing={1} alignItems="flex-start">
        <Text fontWeight="bold" mb={2}>
          插件模板
        </Text>

        <Divider />

        {PluginTemplateList.map((template, index) => (
          <Button
            key={index}
            size="xs"
            variant="link"
            onClick={() => handleTemplateClick(template)}
          >
            {template.name}
          </Button>
        ))}
      </VStack>

      <AlertDialog
        isOpen={isOpen}
        leastDestructiveRef={cancelRef}
        onClose={onClose}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              应用模板
            </AlertDialogHeader>

            <AlertDialogBody>
              您确定要应用 {selectedTemplate?.name} 吗？这将覆盖当前的代码。
            </AlertDialogBody>

            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={onClose}>
                取消
              </Button>
              <Button colorScheme="blue" onClick={handleConfirm} ml={3}>
                确认
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </>
  );
};

export default TemplateList;
