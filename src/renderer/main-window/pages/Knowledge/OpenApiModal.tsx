import {
  Text,
  Button,
  Box,
  Flex,
  Tooltip,
  IconButton,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  List,
  ListItem,
  ModalFooter,
} from '@chakra-ui/react';
import { FaCheck } from 'react-icons/fa';
import { AddIcon } from '@chakra-ui/icons';
import { LLMConfig } from '../../../common/services/apis/types';
import MyLoading from '../../../common/components/MyLoading';
import { AppOpenApi } from '../../../common/services/lazytools/lazytools';

type OpenApiModalProps = {
  appId: string;
  isOpen: boolean;
  isLoading: boolean;
  activeApiId: string;
  openApiList: AppOpenApi[];
  onClose: () => void;
  handleAddApi: () => void;
  handleUpdateConfig: (newConfig: Partial<LLMConfig>) => void;
};

const OpenApiModal = ({
  appId,
  isOpen,
  isLoading,
  openApiList,
  activeApiId,
  onClose,
  handleAddApi,
  handleUpdateConfig,
}: OpenApiModalProps) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>接口列表</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          {isLoading ? (
            <MyLoading />
          ) : (
            <List spacing={4}>
              {openApiList?.map((api) => (
                <ListItem key={api.id} position="relative">
                  <Box p={4} borderWidth="1px" borderRadius="md" boxShadow="sm">
                    <Flex justifyContent="space-between" alignItems="center">
                      <Box>
                        <Text fontWeight="bold">{api.name}</Text>
                        <Text fontSize="sm" color="gray.500">
                          API Key:{' '}
                          {`******${api.apiKey.substring(api.apiKey.length - 6)}`}
                        </Text>
                        <Text fontSize="sm" color="gray.500">
                          使用量: {api.usage}
                        </Text>
                        <Text fontSize="sm" color="gray.500">
                          使用量限制:{' '}
                          {api.limit.credit === -1
                            ? '无限制'
                            : api.limit.credit}
                        </Text>
                        <Text fontSize="sm" color="gray.500">
                          创建: {api.createTime}
                        </Text>
                      </Box>
                      {api.apiKey === activeApiId ? (
                        <Box
                          position="absolute"
                          top={0}
                          right={0}
                          bg="green.500"
                          color="white"
                          px={2}
                          py={2}
                          borderBottomLeftRadius="md"
                        >
                          已激活
                        </Box>
                      ) : (
                        <Flex position="absolute" top={2} right={2}>
                          <Tooltip
                            label="激活密钥"
                            aria-label="Activate Plugin"
                          >
                            <IconButton
                              icon={<FaCheck />}
                              aria-label="Activate Key"
                              isRound
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateConfig({
                                  lazyUseAppId: appId,
                                  lazyUseOpenId: api.apiKey,
                                });
                              }}
                            />
                          </Tooltip>
                        </Flex>
                      )}
                    </Flex>
                  </Box>
                </ListItem>
              ))}
            </List>
          )}
        </ModalBody>
        <ModalFooter>
          <Button
            leftIcon={<AddIcon />}
            onClick={handleAddApi}
            colorScheme="blue"
            mr={3}
          >
            新增 API
          </Button>
          <Button
            leftIcon={<AddIcon />}
            onClick={() => {
              window.open(
                `https://chat.lazaytools.top/app/detail?appId=${appId}&currentTab=publish`,
                '_blank',
              );
            }}
          >
            高级编辑
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default OpenApiModal;
