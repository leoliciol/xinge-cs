import React from 'react';
import {
  Box,
  Flex,
  Text,
  Badge,
  VStack,
  HStack,
  Icon,
  Button,
} from '@chakra-ui/react';
import {
  FaCrown,
  FaRocket,
  FaBuilding,
  FaCheckCircle,
  FaClock,
} from 'react-icons/fa';
import { IconType } from 'react-icons';

interface PlanDetail {
  name: string;
  icon: IconType;
  bgGradient: string;
  color: string;
  borderColor: string;
  features: string[];
}

interface PlanDetails {
  [key: string]: PlanDetail;
}

interface MembershipCardProps {
  membership: {
    vipLevel?: string;
    expirationDate?: string;
  };
}

const MembershipCard = ({ membership }: MembershipCardProps) => {
  // Define styles and features for different membership types
  const planDetails: PlanDetails = {
    Free: {
      name: '免费版',
      icon: FaBuilding,
      bgGradient: 'linear(to-r, myBackground.100, myBackground.200)',
      color: 'myText.400',
      borderColor: 'myBorder.200',
      features: [
        '轻松上手的客服平台，适合快速体验',
        '与主流 LLM 平台无缝对接，提升效率',
        '基础插件系统，助你扩展功能',
      ],
    },
    Pro: {
      name: '高级会员',
      icon: FaRocket,
      bgGradient: 'linear(to-r, myBackground.200, myBackground.300)',
      color: 'myPrimary.200',
      borderColor: 'myBorder.100',
      features: [
        '解锁全功能支持，打造更强大平台',
        '快速集成平台知识库，省时省力',
        '每月额外赠送知识库额度，满足更多需求',
      ],
    },
    Business: {
      name: '企业版',
      icon: FaCrown,
      bgGradient: 'myLgColor.primary',
      color: 'myLgColor.primary',
      borderColor: 'myPrimary.100',
      features: [
        '包含高级会员的所有功能，尽享无限可能',
        '数据本地安全存储，确保隐私与合规',
        '企业级 API 集成支持，满足高效业务需求',
      ],
    },
  };

  const currentPlan = membership.vipLevel || 'Free';
  const { expirationDate } = membership;

  const {
    icon: PlanIcon,
    bgGradient,
    color,
    borderColor,
    features,
    name: planName,
  } = planDetails[currentPlan];

  const getRemainingDays = (ed: number | Date | string | undefined): number => {
    if (!ed) return 0;

    const today = new Date();
    const expDate = new Date(ed);
    const diffTime = expDate.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const remainingDays = getRemainingDays(expirationDate);

  const getExpirationStatus = (
    days: number,
  ): { color: string; text: string } => {
    if (days <= 0) return { color: 'red.500', text: '已过期' };
    if (days <= 7) return { color: 'orange.500', text: '即将过期' };
    return { color: 'green.400', text: '权益使用中' };
  };

  const expirationStatus = getExpirationStatus(remainingDays);

  return (
    <Box
      borderWidth="2px"
      borderRadius="lg"
      borderColor={borderColor}
      bgGradient={bgGradient}
      p={6}
      boxShadow="lg"
      w={['100%']}
      mx="auto"
      position="relative"
      overflow="hidden"
    >
      <Box
        position="absolute"
        top="-40px"
        right="-40px"
        bg={color}
        w="120px"
        h="120px"
        clipPath="polygon(0 0, 100% 0, 100% 100%)"
        display="flex"
        alignItems="flex-end"
        justifyContent="flex-start"
        p={2}
      />
      <Flex direction="column" h="100%">
        <HStack justify="space-between" align="flex-start">
          <VStack spacing={4} align="stretch">
            <HStack justify="space-between">
              <Icon as={PlanIcon} w={8} h={8} color={color} />
            </HStack>
            <Text fontSize="2xl" fontWeight="bold" color={color}>
              {planName}
            </Text>
            <VStack align="start" spacing={2}>
              {features.map((feature, index) => (
                <HStack key={index}>
                  <Icon as={FaCheckCircle} color={color} />
                  <Text fontSize="sm">{feature}</Text>
                </HStack>
              ))}
            </VStack>
          </VStack>

          <Box textAlign="right">
            <Badge
              bg={
                // eslint-disable-next-line no-nested-ternary
                currentPlan === 'Free'
                  ? 'myBackground.300'
                  : currentPlan === 'Pro'
                    ? 'myPrimary.200'
                    : 'myPrimary.100'
              }
              fontSize="sm"
              fontWeight="bold"
              px={2}
              py={1}
              borderRadius="full"
              zIndex="2"
              mb={4}
            >
              {currentPlan}
            </Badge>
            {expirationDate && (
              <>
                <HStack spacing={2} justifyContent="flex-end">
                  <Icon
                    as={FaClock}
                    color={expirationStatus.color}
                    w={5}
                    h={5}
                  />
                  <Text
                    fontSize="lg"
                    color={expirationStatus.color}
                    fontWeight="bold"
                  >
                    {expirationStatus.text}
                  </Text>
                </HStack>
                <Text fontSize="md" mt={1}>
                  过期时间:{' '}
                  {new Date(expirationDate).toLocaleDateString('zh-CN', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Text>
                {remainingDays > 0 && (
                  <Text
                    fontSize="lg"
                    color={expirationStatus.color}
                    fontWeight="bold"
                    mt={1}
                  >
                    剩余 {remainingDays} 天
                  </Text>
                )}
              </>
            )}
          </Box>
        </HStack>
      </Flex>

      <Button
        position="absolute"
        bottom="4"
        right="4"
        colorScheme="blue"
        variant={'outline'}
        size="sm"
        onClick={() => {
          window.electron.ipcRenderer.sendMessage(
            'open-url',
            'https://chat.lazaytools.top/pricing',
          );
        }}
      >
        展示会员权益
      </Button>
    </Box>
  );
};

export default MembershipCard;
