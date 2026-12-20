import React from 'react';
import { HStack, Tooltip, Checkbox } from '@chakra-ui/react';

type OptionCheckboxesProps = {
  hasKeywordMatch: boolean;
  setHasKeywordMatch: (value: boolean) => void;
  hasUseGpt: boolean;
  setHasUseGpt: (value: boolean) => void;
  hasReplace: boolean;
  setHasReplace: (value: boolean) => void;
  hasOpenOcr: boolean;
  setHasOpenOcr: (value: boolean) => void;
  hasExtractQtCode: boolean;
  setHasExtractQtCode: (value: boolean) => void;
  hasUseGoodsAppend: boolean;
  setHasUseGoodsAppend: (value: boolean) => void;
};

const OptionCheckboxes = ({
  hasKeywordMatch,
  setHasKeywordMatch,
  hasUseGpt,
  setHasUseGpt,
  hasReplace,
  setHasReplace,
  hasOpenOcr,
  setHasOpenOcr,
  hasExtractQtCode,
  setHasExtractQtCode,
  hasUseGoodsAppend,
  setHasUseGoodsAppend,
}: OptionCheckboxesProps) => (
  <>
    {' '}
    <HStack spacing={4} alignItems="center" mt={5}>
      <Checkbox
        isChecked={hasKeywordMatch}
        onChange={(e) => setHasKeywordMatch(e.target.checked)}
      >
        <Tooltip label="将优先匹配关键词，未匹配的才去调用 GPT 接口">
          关键词匹配
        </Tooltip>
      </Checkbox>
      <Checkbox
        isChecked={hasUseGpt}
        onChange={(e) => setHasUseGpt(e.target.checked)}
      >
        <Tooltip label="是否开启 GPT 回复，关闭后只会使用关键词回复">
          GPT 回复
        </Tooltip>
      </Checkbox>
      <Checkbox
        isChecked={hasReplace}
        onChange={(e) => setHasReplace(e.target.checked)}
      >
        <Tooltip label="如果匹配到设定的关键词，将自动替换成自定义的关键词">
          关键词替换
        </Tooltip>
      </Checkbox>
      <Checkbox
        isChecked={hasOpenOcr}
        onChange={(e) => setHasOpenOcr(e.target.checked)}
      >
        <Tooltip label="打开后，会使用 OCR 识别图像中的文本，尽量别开，耗费性能">
          打开图像文本识别
        </Tooltip>
      </Checkbox>

      <Checkbox
        isChecked={hasExtractQtCode}
        onChange={(e) => setHasExtractQtCode(e.target.checked)}
      >
        <Tooltip label="打开后，会尝试提取图像中的二维码内容，尽量别开，耗费性能">
          打开图像二维码提取
        </Tooltip>
      </Checkbox>

      <Checkbox
        isChecked={hasUseGoodsAppend}
        onChange={(e) => setHasUseGoodsAppend(e.target.checked)}
      >
        <Tooltip label="打开后，会把上下文中的商品信息追加到回复中">
          打开商品追加
        </Tooltip>
      </Checkbox>
    </HStack>
  </>
);

export default OptionCheckboxes;
