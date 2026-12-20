import React from 'react';
import {
  Button,
  FormControl,
  FormLabel,
  Input,
  Select,
  HStack,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
} from '@chakra-ui/react';
import {
  Message,
  RoleType,
  MessageType,
} from '../../../../../common/services/apis/types';

type MessageModalProps = {
  isOpen: boolean;
  onClose: () => void;
  newMessage: Message;
  setNewMessage: (msg: Message) => void;
  handleAddMessage: () => void;
};

const MessageModal = ({
  isOpen,
  onClose,
  newMessage,
  setNewMessage,
  handleAddMessage,
}: MessageModalProps) => (
  <Modal isOpen={isOpen} onClose={onClose}>
    <ModalOverlay />
    <ModalContent>
      <ModalHeader>添加消息</ModalHeader>
      <ModalCloseButton />
      <ModalBody>
        <FormControl>
          <FormLabel>发送者</FormLabel>
          <Input
            value={newMessage.sender}
            onChange={(e) =>
              setNewMessage({ ...newMessage, sender: e.target.value })
            }
          />
        </FormControl>
        <FormControl mt={4}>
          <FormLabel>消息内容</FormLabel>
          <Input
            value={newMessage.content}
            onChange={(e) =>
              setNewMessage({ ...newMessage, content: e.target.value })
            }
          />
        </FormControl>
        <HStack mt={4}>
          <FormControl>
            <FormLabel>Role</FormLabel>
            <Select
              value={newMessage.role}
              onChange={(e) =>
                setNewMessage({
                  ...newMessage,
                  role: e.target.value as RoleType,
                })
              }
            >
              <option value="SELF">自己的消息</option>
              <option value="OTHER">别人的消息</option>
              <option value="SYSTEM">系统消息</option>
            </Select>
          </FormControl>
          <FormControl>
            <FormLabel>消息类型</FormLabel>
            <Select
              value={newMessage.type}
              onChange={(e) =>
                setNewMessage({
                  ...newMessage,
                  type: e.target.value as MessageType,
                })
              }
            >
              <option value="TEXT">文本</option>
              <option value="IMAGE">图片</option>
              <option value="VIDEO">视频</option>
              <option value="FILE">文件</option>
            </Select>
          </FormControl>
        </HStack>
        <Button mt={4} onClick={handleAddMessage} colorScheme="blue" size="sm">
          添加消息
        </Button>
      </ModalBody>
      <ModalFooter>
        <Button onClick={onClose}>关闭</Button>
      </ModalFooter>
    </ModalContent>
  </Modal>
);

export default MessageModal;
