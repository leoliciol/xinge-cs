import React, { useState } from 'react';
import {
  Box,
  Flex,
  Image,
  IconButton,
  Tooltip,
  Text,
  Avatar,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { FiSettings, FiHelpCircle } from 'react-icons/fi';
import defaultPlatformIcon from '../../../../../assets/base/default-platform-icon.png';
import windowsIcon from '../../../../../assets/base/windows.png';
import { App } from '../../../common/services/apis/types';
import Markdown from '../../../common/components/Markdown';
import { AppHelpInfo } from '../../../common/utils/constants';
import { selectedBar } from '../../../common/styles/xinge';

type AppCardComponentProps = {
  app: App;
  selectedAppId: string | null;
  setSelectedAppId: React.Dispatch<React.SetStateAction<string>>;
  openSettings: (e: boolean) => void;
};

const AppCardComponent = ({
  app,
  selectedAppId,
  setSelectedAppId,
  openSettings,
}: AppCardComponentProps) => {
  const navigate = useNavigate();
  const isDisabled = app.impl !== true;

  const [isModalOpen, setModalOpen] = useState(false);

  const handleHelpClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
  };

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  return (
    <>
      {' '}
      <Tooltip
        label={isDisabled ? '升级会员立即使用' : ''}
        isDisabled={!isDisabled}
        placement="top"
      >
        <Flex
          p={2}
          pl={4}
          align="center"
          position="relative"
          cursor={isDisabled ? 'not-allowed' : 'pointer'}
          transition="background 0.2s ease-out"
          onClick={() => {
            if (!isDisabled) {
              setSelectedAppId(app.id);
            } else {
              // 跳转到 UserInfo 页面
              handleNavigation('/user-info');
            }
          }}
          opacity={isDisabled ? 0.5 : 1}
          _hover={{
            bg: isDisabled ? 'transparent' : 'rgba(79,209,232,0.06)',
          }}
          borderRadius="10px"
        >
          {selectedAppId === app.id && !isDisabled && (
            <Box
              position="absolute"
              left="0"
              top="18%"
              height="64%"
              width="3px"
              borderRadius="full"
              {...selectedBar}
            />
          )}
          {app.taskCount > 0 && !isDisabled && (
            <Box
              position="absolute"
              top="-5px"
              right="-5px"
              bg="xinge.accent"
              color="#0B1020"
              borderRadius="full"
              width="20px"
              height="20px"
              display="flex"
              alignItems="center"
              justifyContent="center"
              fontSize="12px"
              fontWeight={700}
              boxShadow="0 0 12px rgba(217,178,106,0.45)"
            >
              {app.taskCount}
            </Box>
          )}

          <Box
            position="relative"
            marginRight="14px"
            height="52px"
            width="52px"
            borderRadius="full"
            border="1px solid"
            borderColor={
              selectedAppId === app.id
                ? 'xinge.primary'
                : 'xinge.border'
            }
            boxShadow={
              selectedAppId === app.id
                ? '0 0 16px rgba(79,209,232,0.35)'
                : 'none'
            }
            overflow="hidden"
            bg="xinge.bg"
            flexShrink={0}
          >
            <Avatar
              src={app.avatar || defaultPlatformIcon}
              boxSize="100%"
              objectFit="contain"
              bg="xinge.bg"
              opacity={isDisabled ? 0.5 : 1}
            />
            {app.env === 'desktop' && !isDisabled && (
              <Tooltip label="客户端应用，需要先手动打开该应用">
                <Image
                  src={windowsIcon}
                  boxSize="15px"
                  position="absolute"
                  top="-5px"
                  right="-5px"
                  alt="windows"
                />
              </Tooltip>
            )}
          </Box>
          <Box flex="1" display="flex" flexDirection="column">
            <Text
              fontSize="15px"
              fontWeight={600}
              color={isDisabled ? 'xinge.textMuted' : 'xinge.text'}
            >
              {app.name}
            </Text>
            <Text
              fontSize="12px"
              color={isDisabled ? 'xinge.textMuted' : 'xinge.textSecondary'}
              mt={1}
            >
              {app.desc}
            </Text>
          </Box>
          <Box>
            <Flex align="center">
              <Tooltip label="帮助">
                <IconButton
                  variant="borderless"
                  aria-label="帮助"
                  fontSize="15px"
                  icon={<FiHelpCircle />}
                  minW={2}
                  px={2}
                  onClick={handleHelpClick}
                  opacity={isDisabled ? 0.5 : 1}
                  cursor={isDisabled ? 'not-allowed' : 'pointer'}
                  _hover={{
                    bg: isDisabled ? 'transparent' : 'gray.200',
                  }}
                />
              </Tooltip>
              <Tooltip
                label={
                  isDisabled ? '该应用当前不可用' : `设置 ${app.name} 平台`
                }
              >
                <IconButton
                  variant="borderless"
                  aria-label={`设置 ${app.name} 平台`}
                  fontSize="15px"
                  minW={2}
                  px={2}
                  icon={<FiSettings />}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isDisabled) {
                      openSettings(true);
                    }
                  }}
                  opacity={isDisabled ? 0.5 : 1}
                  cursor={isDisabled ? 'not-allowed' : 'pointer'}
                  _hover={{
                    bg: isDisabled ? 'transparent' : 'gray.200',
                  }}
                  ml={2} // 调整按钮之间的间距
                />
              </Tooltip>
            </Flex>
          </Box>
        </Flex>
      </Tooltip>
      {/* Modal for Help */}
      <Modal isOpen={isModalOpen} onClose={handleModalClose} size="2xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>帮助</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Markdown content={app.help || AppHelpInfo} />
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
};

export default AppCardComponent;
