import React from 'react';
import { FormLabel, Select, Box } from '@chakra-ui/react';
import { Plugin } from '../../../../../common/services/apis/types';

type PluginSelectorProps = {
  pluginId: number;
  setPluginId: (id: number) => void;
  localPluginData: Plugin[] | undefined;
};

const PluginSelector = ({
  pluginId,
  setPluginId,
  localPluginData,
}: PluginSelectorProps) => (
  <Box>
    <FormLabel htmlFor="plugin-select">选择插件</FormLabel>
    <Select
      id="plugin-select"
      placeholder="选择测试的插件"
      onChange={(e) => setPluginId(Number(e.target.value))}
      value={pluginId}
    >
      {localPluginData?.map((plugin: Plugin) => (
        <option key={plugin.id} value={plugin.id}>
          {plugin.title}
        </option>
      ))}
    </Select>
  </Box>
);

export default PluginSelector;
