import React from 'react';
import { Grid, GridItem } from '@chakra-ui/react';
import { Plugin } from '../../../common/services/apis/types';
import TemplateList from './TemplateList';
import CodeEditor from './CodeEditor';
import SnippetList from './SnippetList';

type PluginEditorProps = {
  plugin?: Plugin;
  setPlugin: (plugin: Plugin) => void;
  handleSaveCode: (code?: string) => void;
};

const PluginEditor = ({
  plugin,
  setPlugin,
  handleSaveCode,
}: PluginEditorProps) => {
  const insertCodeAtEnd = (code: string) => {
    if (!plugin) {
      setPlugin({ code });
      return;
    }

    setPlugin({ ...plugin, code: `${plugin.code}\n${code}` });
  };

  return (
    <Grid templateColumns="80px 1fr 150px" gap={2} width="100%">
      <GridItem>
        <TemplateList plugin={plugin} setPlugin={setPlugin} />
      </GridItem>
      <GridItem>
        <CodeEditor
          plugin={plugin}
          setPlugin={setPlugin}
          handleSaveCode={handleSaveCode}
        />
      </GridItem>
      <GridItem>
        <SnippetList insertCodeAtEnd={insertCodeAtEnd} />
      </GridItem>
    </Grid>
  );
};

export default PluginEditor;
