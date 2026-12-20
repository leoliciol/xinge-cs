import React, { useEffect, useState } from 'react';
import { FiHelpCircle, FiFolder } from 'react-icons/fi';
import {
  Box,
  Button,
  Icon,
  Checkbox,
  Flex,
  FormControl,
  FormLabel,
  Input,
  VStack,
  Slider,
  SliderFilledTrack,
  SliderThumb,
  SliderTrack,
  RangeSlider,
  RangeSliderTrack,
  RangeSliderFilledTrack,
  RangeSliderThumb,
  Text,
  Tooltip,
  useToast,
  useDisclosure,
} from '@chakra-ui/react';
import { useQuery } from '@tanstack/react-query';
import {
  getConfig,
  updateConfig,
  checkChromePath,
} from '../../../common/services/apis/controller';
import { GenericConfig } from '../../../common/services/apis/types';
import EditKeyword from '../EditKeyword';
import MyLoading from '../../../common/components/MyLoading';
import DividerWithText from '../../../common/components/DividerWithText';

const GeneralSettings = ({
  appId,
  instanceId,
  style,
}: {
  appId?: string;
  instanceId?: string;
  style?: React.CSSProperties;
}) => {
  const toast = useToast();
  const {
    isOpen: isOpenEditKeyword,
    onOpen: onOpenEditKeyword,
    onClose: onCloseEditKeyword,
  } = useDisclosure();

  const isGlobal = React.useMemo(() => {
    return !appId && !instanceId;
  }, [appId, instanceId]);

  const { data, isLoading } = useQuery(
    ['config', 'generic', appId, instanceId],
    async () => {
      try {
        const resp = await getConfig<GenericConfig>({
          appId,
          instanceId,
          type: 'generic',
        });
        return resp;
      } catch (error) {
        const errormsg =
          error instanceof Error ? error.message : JSON.stringify(error);
        toast({
          title: '获取配置失败',
          description: errormsg,
          status: 'error',
          duration: 5000,
          isClosable: true,
        });

        return null;
      }
    },
  );

  const checkChromePathLegal = async (): Promise<void> => {
    if (!data) return;
    const config = data.data;
    if (!config.chromePath) return;

    const showToast = (
      title: string,
      description: string,
      status: 'success' | 'error',
    ): void => {
      toast({
        title,
        description,
        status,
        position: 'top',
        duration: 5000,
        isClosable: true,
      });
    };

    try {
      const resp = await checkChromePath(config.chromePath);
      if (resp.data) {
        showToast('Chrome 路径合法', 'Chrome 路径正确', 'success');
      } else {
        showToast('Chrome 路径不合法', 'Chrome 路径不正确', 'error');
      }
    } catch (error) {
      const errormsg =
        error instanceof Error ? error.message : JSON.stringify(error);
      showToast('Chrome 路径不合法', errormsg, 'error');
    }
  };

  const [config, setConfig] = useState<GenericConfig | null>(null);

  useEffect(() => {
    if (data) {
      const obj = data.data;
      setConfig(obj);
    }
  }, [data]);

  const handleUpdateConfig = async (newConfig: Partial<GenericConfig>) => {
    if (!config) return;
    const updatedConfig = { ...config, ...newConfig };
    setConfig(updatedConfig);
    try {
      await updateConfig({
        appId,
        instanceId,
        type: 'generic',
        cfg: updatedConfig,
      });
    } catch (error) {
      const errormsg =
        error instanceof Error ? error.message : JSON.stringify(error);
      toast({
        title: '更新配置失败',
        description: errormsg,
        position: 'top',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const getReplySpeedStr = () => {
    if (!config) return '0 秒';
    if (config.replyRandomSpeed === 0) {
      // 保留两位小数
      return `${config.replySpeed.toFixed(2)} 秒`;
    }

    return `${config.replySpeed.toFixed(2)} 秒 ~ ${(config.replySpeed + config.replyRandomSpeed).toFixed(2)} 秒`;
  };

  const selectFolderPath = () => {
    window.electron.ipcRenderer.sendMessage('select-directory');
    window.electron.ipcRenderer.once('selected-directory', (path) => {
      const selectedPath = path as string[];
      handleUpdateConfig({ savePath: selectedPath[0] });
    });
  };

  const selectExePath = (cb: (xexPath: string) => Promise<void>) => {
    window.electron.ipcRenderer.sendMessage('select-exe');
    window.electron.ipcRenderer.once('selected-exe', (path) => {
      const selectedPath = path as string[];
      cb(selectedPath[0]);
    });
  };

  const openSelectedFolder = () => {
    if (!config) return;

    if (config.savePath) {
      window.electron.ipcRenderer.sendMessage(
        'open-directory',
        config.savePath,
      );
    } else {
      toast({
        position: 'top',
        title: '未选择文件夹',
        description: '请先选择一个文件夹路径。',
        status: 'warning',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  if (isLoading || !data || !config) {
    return <MyLoading />;
  }

  return (
    <VStack spacing="4" align="start" style={style}>
      {isGlobal && (
        <FormControl mt={3}>
          <FormLabel>设置 Chrome 浏览器路径</FormLabel>
          <Flex>
            <Input
              isReadOnly
              value={config.chromePath}
              placeholder="选择 chrome.exe 文件路径"
            />
            <Tooltip label="请确保选择的是 Chrome 浏览器的可执行文件，如果不填写则使用系统默认路径">
              <Button
                ml={2}
                onClick={() => {
                  selectExePath((chromePath) =>
                    handleUpdateConfig({ chromePath }),
                  );
                }}
              >
                选择
              </Button>
            </Tooltip>

            <Button
              ml={2}
              onClick={() => handleUpdateConfig({ chromePath: '' })}
            >
              清空
            </Button>

            <Button
              ml={2}
              onClick={checkChromePathLegal}
              isDisabled={!config.chromePath}
            >
              检查
            </Button>
          </Flex>
        </FormControl>
      )}

      <DividerWithText text="通用回复设置" w="100%" />

      <FormControl mt={3}>
        <FormLabel>
          <Flex>
            <Text mb="8px" mr={3}>
              默认回复
            </Text>
            <Tooltip label="接口报错，或者没有匹配到回复时的返回值">
              <Box color={'gray.500'}>
                <Icon as={FiHelpCircle} w={4} h={4} />
              </Box>
            </Tooltip>
          </Flex>
        </FormLabel>
        <Flex>
          <Input
            placeholder="输入默认回复内容"
            value={config.defaultReply}
            disabled
            onChange={(e) =>
              handleUpdateConfig({ defaultReply: e.target.value })
            }
          />
          <Button ml={2} onClick={onOpenEditKeyword}>
            编辑
          </Button>
        </Flex>
      </FormControl>

      {isGlobal && (
        <>
          <Flex>
            <Text mb="8px" mr={3}>
              回复等待时间（单位秒）: {` ${getReplySpeedStr()}`}
            </Text>
            <Tooltip label="回复等待时间，当设置了随机时间则，等待时间为 “固定等待时间” + “随机等待时间”">
              <Box color={'gray.500'}>
                <Icon as={FiHelpCircle} w={4} h={4} />
              </Box>
            </Tooltip>
          </Flex>
          <RangeSlider
            min={0}
            max={5}
            step={0.1}
            colorScheme="pink"
            defaultValue={[
              config.replySpeed !== undefined ? config.replySpeed : 0,
              config.replyRandomSpeed !== undefined
                ? config.replyRandomSpeed
                : 0,
            ]}
            onChangeEnd={([replySpeed, replyRandomSpeed]) =>
              handleUpdateConfig({ replySpeed, replyRandomSpeed })
            }
          >
            <RangeSliderTrack>
              <RangeSliderFilledTrack />
            </RangeSliderTrack>
            <Tooltip label="固定等待时间">
              <RangeSliderThumb index={0} />
            </Tooltip>
            <Tooltip label="随机等待时间">
              <RangeSliderThumb index={1} />
            </Tooltip>
          </RangeSlider>

          <Flex mt={3}>
            <Text mb="8px" mr={3}>
              上下文消息数: {config.contextCount}
            </Text>
            <Tooltip label="使用 GPT 回复会指定的消息数量传递给 GPT 去生成下一条回复，数量设置的越大回复的速度越慢">
              <Box color={'gray.500'}>
                <Icon as={FiHelpCircle} w={4} h={4} />
              </Box>
            </Tooltip>
          </Flex>
          <Slider
            min={1}
            max={20}
            step={1}
            value={config.contextCount}
            onChange={(contextCount) => handleUpdateConfig({ contextCount })}
          >
            <SliderTrack>
              <SliderFilledTrack />
            </SliderTrack>
            <SliderThumb />
          </Slider>

          <Flex mt={3}>
            <Text mb="8px" mr={3}>
              等待人工间隔: {config.waitHumansTime}秒
            </Text>
            <Tooltip label="多长时间没有回复则通知人工接入，单位秒">
              <Box color={'gray.500'}>
                <Icon as={FiHelpCircle} w={4} h={4} />
              </Box>
            </Tooltip>
          </Flex>
          <Slider
            min={10}
            max={180}
            step={10}
            value={config.waitHumansTime}
            onChange={(waitHumansTime) =>
              handleUpdateConfig({ waitHumansTime })
            }
          >
            <SliderTrack>
              <SliderFilledTrack />
            </SliderTrack>
            <SliderThumb />
          </Slider>

          <Flex mt={3}>
            <Text mb="8px" mr={3}>
              字数截断设置: {config.truncateWordCount}
            </Text>
            <Tooltip label="当回复的字数超过设置的字数时，将会截断回复内容，并转为新发一条回复">
              <Box color={'gray.500'}>
                <Icon as={FiHelpCircle} w={4} h={4} />
              </Box>
            </Tooltip>
          </Flex>
          <Slider
            min={50}
            max={4000}
            step={5}
            value={config.truncateWordCount}
            onChange={(truncateWordCount) =>
              handleUpdateConfig({ truncateWordCount })
            }
          >
            <SliderTrack>
              <SliderFilledTrack />
            </SliderTrack>
            <SliderThumb />
          </Slider>

          <FormControl mt={3}>
            <FormLabel>
              <Flex>
                <Text mb="8px" mr={3}>
                  截断关键词
                </Text>
                <Tooltip label="当匹配到这个关键词时，自动截断消息，转为新发一条回复，不写则不根据关键词截断">
                  <Box color={'gray.500'}>
                    <Icon as={FiHelpCircle} w={4} h={4} />
                  </Box>
                </Tooltip>
              </Flex>
            </FormLabel>
            <Flex>
              <Input
                placeholder="截断关键词"
                max={5}
                value={config.truncateWordKey}
                onChange={(e) =>
                  handleUpdateConfig({ truncateWordKey: e.target.value })
                }
              />
            </Flex>
          </FormControl>

          <FormControl mt={3}>
            <FormLabel>
              <Flex>
                <Text mb="8px" mr={3}>
                  是否使用 LLM 的 chatId
                </Text>
                <Tooltip label="是否使用 chatId 用户唯一标识，注意可能会导致部分上下文传递丢失">
                  <Box color={'gray.500'}>
                    <Icon as={FiHelpCircle} w={4} h={4} />
                  </Box>
                </Tooltip>
              </Flex>
            </FormLabel>
            <Checkbox
              isChecked={config.hasUseChatId}
              onChange={(e) =>
                handleUpdateConfig({ hasUseChatId: e.target.checked })
              }
            >
              是否使用 chatId
            </Checkbox>
          </FormControl>
        </>
      )}

      <DividerWithText text="转人工设置" w="100%" />

      <Checkbox
        mr={4}
        isChecked={config.hasTransferReply}
        onChange={(e) =>
          handleUpdateConfig({ hasTransferReply: e.target.checked })
        }
      >
        转人工时是否回复
      </Checkbox>

      <FormControl mt={3}>
        <FormLabel>
          <Flex>
            <Text mb="8px" mr={3}>
              转交的客服名称
            </Text>
            <Tooltip label="如果设置了这个客服名称，在转交客服时，会先去搜索该客服，如果找到则转交给该客服，否则转交给第一个客服">
              <Box color={'gray.500'}>
                <Icon as={FiHelpCircle} w={4} h={4} />
              </Box>
            </Tooltip>
          </Flex>
        </FormLabel>
        <Flex>
          <Input
            placeholder="请输入转交的客服名称"
            max={5}
            value={config.transferReplyMatch}
            onChange={(e) =>
              handleUpdateConfig({ transferReplyMatch: e.target.value })
            }
          />
        </Flex>
      </FormControl>

      <FormControl mt={3}>
        <FormLabel>
          <Flex>
            <Text mb="8px" mr={3}>
              转人工的默认回复
            </Text>
            <Tooltip label="填写这个回复内容，当转人工时，如果没有携带回复内容，会自动回复这个默认回复">
              <Box color={'gray.500'}>
                <Icon as={FiHelpCircle} w={4} h={4} />
              </Box>
            </Tooltip>
          </Flex>
        </FormLabel>
        <Flex>
          <Input
            placeholder="请输入转人工的默认回复"
            max={5}
            value={config.defaultTransferReply}
            onChange={(e) =>
              handleUpdateConfig({ defaultTransferReply: e.target.value })
            }
          />
        </Flex>
      </FormControl>

      <DividerWithText text="内容提取设置" w="100%" />

      <Checkbox
        mr={4}
        isChecked={config.extractPhone}
        onChange={(e) => handleUpdateConfig({ extractPhone: e.target.checked })}
      >
        提取手机号
      </Checkbox>
      <Checkbox
        mr={4}
        isChecked={config.extractProduct}
        onChange={(e) =>
          handleUpdateConfig({ extractProduct: e.target.checked })
        }
      >
        提取咨询商品名
      </Checkbox>

      <FormControl mt={3}>
        <FormLabel>提取内容存储路径</FormLabel>
        <Flex>
          <Input
            isReadOnly
            value={config.savePath}
            placeholder="选择文件夹路径"
          />
          <Button ml={2} onClick={selectFolderPath}>
            选择
          </Button>
        </Flex>
      </FormControl>

      <Button
        leftIcon={<FiFolder />}
        my={3}
        w={'100%'}
        onClick={openSelectedFolder}
      >
        打开本地文件夹
      </Button>

      <DividerWithText text="小红书相关设置" w="100%" />

      {isGlobal && (
        <FormControl mt={3}>
          <FormLabel>设置千帆客户端的路径</FormLabel>
          <Flex>
            <Input
              isReadOnly
              value={config.xiaohongshuEvaPath}
              placeholder="选择 '小红书客服工作台.exe ' 文件路径"
            />
            <Tooltip label="请确保选择的是小红书客服工作台的可执行文件">
              <Button
                ml={2}
                onClick={() => {
                  selectExePath((xiaohongshuEvaPath) =>
                    handleUpdateConfig({ xiaohongshuEvaPath }),
                  );
                }}
              >
                选择
              </Button>
            </Tooltip>

            <Button
              ml={2}
              onClick={() => handleUpdateConfig({ xiaohongshuEvaPath: '' })}
            >
              清空
            </Button>
          </Flex>
        </FormControl>
      )}

      <Checkbox
        mr={4}
        isChecked={config.autoFollow}
        onChange={(e) => handleUpdateConfig({ autoFollow: e.target.checked })}
      >
        小红书开启自动回关
      </Checkbox>

      <DividerWithText text="抖音相关设置" w="100%" />

      <FormControl mt={3}>
        <FormLabel>
          <Flex>
            <Text mb="8px" mr={3}>
              抖店默认首条回复
            </Text>
            <Tooltip label="因为抖店默认有个不可关闭的首条自动回复，所以如果要自动回复后还能继续回复，这里需要设置的和抖店那个回复内容一致">
              <Box color={'gray.500'}>
                <Icon as={FiHelpCircle} w={4} h={4} />
              </Box>
            </Tooltip>
          </Flex>
        </FormLabel>
        <Flex>
          <Input
            placeholder="抖店默认首条回复"
            max={5}
            value={config.jinritemaiDefaultReplyMatch}
            onChange={(e) =>
              handleUpdateConfig({
                jinritemaiDefaultReplyMatch: e.target.value,
              })
            }
          />
        </Flex>
      </FormControl>

      <EditKeyword
        isOpen={isOpenEditKeyword}
        onClose={onCloseEditKeyword}
        reply={config.defaultReply}
        handleEdit={(reply) => handleUpdateConfig({ defaultReply: reply })}
      />
    </VStack>
  );
};

export default GeneralSettings;
