import React from 'react';
import {
  Button,
  FormControl,
  FormLabel,
  Input,
  Select,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
} from '@chakra-ui/react';
import {
  ContextKeys,
  ContextKeyMap,
} from '../../../../../common/utils/constants';

type ContextModalProps = {
  isOpen: boolean;
  onClose: () => void;
  selectedContextKey: string;
  setSelectedContextKey: (key: string) => void;
  contextValue: string;
  setContextValue: (value: string) => void;
  handleSetContext: () => void;
};

const ContextModal = ({
  isOpen,
  onClose,
  selectedContextKey,
  setSelectedContextKey,
  contextValue,
  setContextValue,
  handleSetContext,
}: ContextModalProps) => (
  <Modal isOpen={isOpen} onClose={onClose}>
    <ModalOverlay />
    <ModalContent>
      <ModalHeader>编辑上下文</ModalHeader>
      <ModalCloseButton />
      <ModalBody>
        <FormControl>
          <FormLabel>测试上下文</FormLabel>
          <Select
            value={selectedContextKey}
            onChange={(e) => setSelectedContextKey(e.target.value)}
          >
            {ContextKeys.map((key) => (
              <option key={key} value={key}>
                {`${ContextKeyMap[key as keyof typeof ContextKeyMap]} (${key})`}
              </option>
            ))}
          </Select>
        </FormControl>
        <FormControl mt={4}>
          <FormLabel>上下文的输入值</FormLabel>
          <Input
            value={contextValue}
            onChange={(e) => setContextValue(e.target.value)}
          />
        </FormControl>
        <Button mt={4} onClick={handleSetContext} colorScheme="blue" size="sm">
          设置上下文内容
        </Button>
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>关闭</Button>
      </ModalFooter>
    </ModalContent>
  </Modal>
);

export default ContextModal;
