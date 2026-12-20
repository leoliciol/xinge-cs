import React from 'react';
import {
  Box,
  FormControl,
  FormLabel,
  Input,
  Text,
  VStack,
} from '@chakra-ui/react';
import { LLMConfig } from '../../../common/services/apis/types';

type CozeSettingsProps = {
  config: LLMConfig;
  handleUpdateConfig: (newConfig: Partial<LLMConfig>) => void;
};

const CozeSettings = ({ config, handleUpdateConfig }: CozeSettingsProps) => {
  return (
    <Box p={5} borderWidth="1px" borderRadius="md" w={'100%'}>
      <Text fontSize="xl" mb={4}>
        使用 Coze 的内容
      </Text>
      <VStack spacing={4} align="stretch">
        <FormControl>
          <FormLabel>Coze API Key</FormLabel>
          <Input
            value={config.cozeBotKey}
            onChange={(e) => {
              handleUpdateConfig({ cozeBotKey: e.target.value });
            }}
            placeholder="Enter the Coze API Key"
          />
        </FormControl>
        <FormControl>
          <FormLabel>Default Bot ID</FormLabel>
          <Input
            value={config.cozeBotId}
            onChange={(e) => {
              handleUpdateConfig({ cozeBotId: e.target.value });
            }}
            placeholder="Enter the Default Bot ID"
          />
        </FormControl>
      </VStack>
    </Box>
  );
};

export default CozeSettings;
