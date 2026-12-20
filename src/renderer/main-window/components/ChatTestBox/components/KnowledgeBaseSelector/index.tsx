import React from 'react';
import { FormLabel, Select, Box } from '@chakra-ui/react';
import { AppDetail } from '../../../../../common/services/lazytools/lazytools';

type KnowledgeBaseSelectorProps = {
  appList: AppDetail[];
  selectedKnowledgeBase: string;
  setSelectedKnowledgeBase: (id: string) => void;
};

const KnowledgeBaseSelector = ({
  appList,
  selectedKnowledgeBase,
  setSelectedKnowledgeBase,
}: KnowledgeBaseSelectorProps) => (
  <Box>
    <FormLabel htmlFor="app-select">选择一个知识库</FormLabel>
    <Select
      id="app-select"
      placeholder="不选择则使用默认 GPT 配置"
      onChange={(e) => setSelectedKnowledgeBase(e.target.value)}
      value={selectedKnowledgeBase}
    >
      {appList.map((app: AppDetail) => (
        <option key={app._id} value={app._id}>
          {app.name}
        </option>
      ))}
    </Select>
  </Box>
);

export default KnowledgeBaseSelector;
