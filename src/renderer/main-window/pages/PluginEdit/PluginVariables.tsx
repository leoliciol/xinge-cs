import React, { useState, ChangeEvent } from 'react';
import {
  Box,
  Text,
  FormControl,
  FormLabel,
  Input,
  Spacer,
  Button,
  IconButton,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  HStack,
  Switch,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Flex,
  Alert,
  Code,
  Textarea,
  Stack,
  Select,
  Divider,
  Tabs,
  TabList,
  Tab,
  TabPanels,
  TabPanel,
  Checkbox,
} from '@chakra-ui/react';
import { DeleteIcon, CheckIcon, SmallCloseIcon } from '@chakra-ui/icons';
import { AiOutlinePlus } from 'react-icons/ai';
import { FiList, FiToggleLeft, FiType, FiSettings } from 'react-icons/fi';
import { Variable, Plugin } from '../../../common/services/apis/types';

type PluginVariablesProps = {
  plugin: Plugin;
  variables: Variable[];
  setVariables: (variables: Variable[]) => Promise<void>;
};

const PluginVariables = ({
  plugin,
  variables,
  setVariables,
}: PluginVariablesProps) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [newVariable, setNewVariable] = useState<Variable>({
    name: '',
    key: '',
    type: 'text',
    required: false,
    value: '',
    options: [],
  });
  const [isEditing, setIsEditing] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [newOption, setNewOption] = useState('');

  const handleAddOrEditVariable = async () => {
    if (isEditing && editingIndex !== null) {
      const updatedVariables = variables.map((variable, index) =>
        index === editingIndex ? newVariable : variable,
      );
      await setVariables(updatedVariables);
      setIsEditing(false);
      setEditingIndex(null);
    } else {
      await setVariables([...variables, newVariable]);
    }

    setNewVariable({
      name: '',
      key: '',
      type: 'text',
      required: false,
      value: '',
      options: [],
    });
    onClose();
  };

  const handleEditVariable = (index: number) => {
    setNewVariable(variables[index]);
    setIsEditing(true);
    setEditingIndex(index);
    onOpen();
  };

  const handleDeleteVariable = async (index: number) => {
    await setVariables(variables.filter((_, i) => i !== index));
  };

  const handleInputChange = (
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setNewVariable({ ...newVariable, [name]: value });
  };

  const handleSwitchChange = (e: ChangeEvent<HTMLInputElement>) => {
    setNewVariable({ ...newVariable, required: e.target.checked });
  };

  const handleAddOption = () => {
    setNewVariable({
      ...newVariable,
      options: [...(newVariable.options || []), newOption],
    });
    setNewOption('');
  };

  const handleRemoveOption = (index: number) => {
    setNewVariable({
      ...newVariable,
      options: newVariable.options?.filter((_, i) => i !== index),
    });
  };

  const handleValueShow = (variable: Variable) => {
    if (variable.type === 'text') {
      return variable.value.length > 10
        ? `${variable.value.slice(0, 10)}...`
        : variable.value;
    }
    if (variable.type === 'checkbox') {
      return variable.value === 'true' ? '开启' : '关闭';
    }
    if (variable.type === 'dropdown') {
      return variable.value;
    }
    return '';
  };

  return (
    <Box mx="auto" position="relative" width="100%">
      {plugin.source !== 'custom' && (
        <Flex
          position="absolute"
          top="0"
          left="0"
          right="0"
          bottom="0"
          backgroundColor="rgba(0, 0, 0, 0.5)"
          justifyContent="center"
          alignItems="center"
          zIndex="1"
        >
          <Text color="white" fontSize="lg">
            系统插件无法编辑
          </Text>
        </Flex>
      )}

      <Tabs variant="soft-rounded">
        <TabList>
          <Tab>修改变量</Tab>
          <Tab>自定义变量</Tab>
        </TabList>
        <TabPanels>
          <TabPanel>
            <Table variant="simple">
              <Thead>
                <Tr>
                  <Th>变量名</Th>
                  <Th>填写值</Th>
                </Tr>
              </Thead>
              <Tbody>
                {variables &&
                  variables.map((variable, index) => (
                    <Tr key={index}>
                      <Td>{variable.name}</Td>
                      <Td>
                        {variable.type === 'text' && (
                          <Input
                            name={variable.key}
                            value={variable.value}
                            onChange={(e) =>
                              setVariables(
                                variables.map((v, i) =>
                                  i === index
                                    ? { ...v, value: e.target.value }
                                    : v,
                                ),
                              )
                            }
                          />
                        )}
                        {variable.type === 'checkbox' && (
                          <Checkbox
                            isChecked={variable.value === 'true'}
                            onChange={(e) =>
                              setVariables(
                                variables.map((v, i) =>
                                  i === index
                                    ? {
                                        ...v,
                                        value: e.target.checked
                                          ? 'true'
                                          : 'false',
                                      }
                                    : v,
                                ),
                              )
                            }
                          >
                            {variable.value === 'true' ? '开启' : '关闭'}
                          </Checkbox>
                        )}
                        {variable.type === 'dropdown' && (
                          <Select
                            name={variable.key}
                            value={variable.value}
                            onChange={(e) =>
                              setVariables(
                                variables.map((v, i) =>
                                  i === index
                                    ? { ...v, value: e.target.value }
                                    : v,
                                ),
                              )
                            }
                          >
                            {variable.options &&
                              variable.options.map((option, i) => (
                                <option key={i} value={option}>
                                  {option}
                                </option>
                              ))}
                          </Select>
                        )}
                      </Td>
                    </Tr>
                  ))}
              </Tbody>
            </Table>
          </TabPanel>
          <TabPanel>
            <>
              <Alert status="warning" mr={'20px'} mb={3}>
                在插件中使用这个变量时，需要在 key 的名字前面加上{' '}
                <Code>{'$'}</Code> 例如 <Code>{'$test'}</Code>
              </Alert>
              <Flex mb={4} alignItems="center">
                <Box fontSize="sm" fontWeight="bold">
                  参数列表展示
                </Box>
                <Spacer />
                <Button
                  onClick={onOpen}
                  leftIcon={<AiOutlinePlus />}
                  variant="link"
                  colorScheme="blue"
                >
                  新增
                </Button>
              </Flex>

              <Table variant="simple">
                <Thead>
                  <Tr>
                    <Th> </Th>
                    <Th>变量名</Th>
                    <Th>变量 KEY</Th>
                    <Th>必填</Th>
                    <Th>当前值</Th>
                    <Th> </Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {variables &&
                    variables?.map((variable, index) => (
                      <Tr key={index}>
                        <Td>
                          {variable.type === 'text' && <FiType />}
                          {variable.type === 'checkbox' && <FiToggleLeft />}
                          {variable.type === 'dropdown' && <FiList />}
                        </Td>
                        <Td>{variable.name}</Td>
                        <Td>{variable.key}</Td>
                        <Td>
                          {(variable.required && (
                            <CheckIcon color="purple.500" />
                          )) || <SmallCloseIcon />}
                        </Td>
                        <Td>{handleValueShow(variable)}</Td>
                        <Td>
                          <HStack spacing={1}>
                            <IconButton
                              icon={<FiSettings />}
                              onClick={() => handleEditVariable(index)}
                              aria-label="Edit"
                              variant="ghost"
                            />
                            <IconButton
                              icon={<DeleteIcon />}
                              onClick={() => handleDeleteVariable(index)}
                              aria-label="Delete"
                              variant="ghost"
                            />
                          </HStack>
                        </Td>
                      </Tr>
                    ))}
                </Tbody>
              </Table>
            </>
          </TabPanel>
        </TabPanels>
      </Tabs>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>变量设置</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <Stack spacing={4}>
              <Flex alignItems="center">
                <FormLabel htmlFor="required" mb="0">
                  必填
                </FormLabel>
                <Switch
                  id="required"
                  isChecked={newVariable.required}
                  onChange={handleSwitchChange}
                />
              </Flex>

              <FormControl id="name">
                <Flex alignItems="center">
                  <FormLabel mb="0" minW={'70px'}>
                    变量名
                  </FormLabel>
                  <Input
                    name="name"
                    value={newVariable.name}
                    onChange={handleInputChange}
                    placeholder="Enter variable name"
                  />
                </Flex>
              </FormControl>

              <FormControl id="key">
                <Flex alignItems="center">
                  <FormLabel mb="0" minW={'70px'}>
                    变量 key
                  </FormLabel>
                  <Input
                    name="key"
                    value={newVariable.key}
                    onChange={handleInputChange}
                    placeholder="Enter variable key"
                  />
                </Flex>
              </FormControl>

              <FormControl id="type">
                <FormLabel>变量类型</FormLabel>
                <Flex>
                  <Button
                    leftIcon={<FiType />}
                    onClick={() =>
                      setNewVariable({ ...newVariable, type: 'text' })
                    }
                    variant={newVariable.type === 'text' ? 'solid' : 'outline'}
                    colorScheme="blue"
                    flex="1"
                  >
                    文本
                  </Button>
                  <Button
                    leftIcon={<FiToggleLeft />}
                    onClick={() =>
                      setNewVariable({ ...newVariable, type: 'checkbox' })
                    }
                    variant={
                      newVariable.type === 'checkbox' ? 'solid' : 'outline'
                    }
                    colorScheme="blue"
                    flex="1"
                    ml={2}
                  >
                    勾选
                  </Button>
                  <Button
                    leftIcon={<FiList />}
                    onClick={() =>
                      setNewVariable({ ...newVariable, type: 'dropdown' })
                    }
                    variant={
                      newVariable.type === 'dropdown' ? 'solid' : 'outline'
                    }
                    colorScheme="blue"
                    flex="1"
                    ml={2}
                  >
                    下拉单选
                  </Button>
                </Flex>
              </FormControl>

              {newVariable.type === 'text' && (
                <FormControl id="value">
                  <FormLabel>输入值</FormLabel>
                  <Textarea
                    name="value"
                    value={newVariable.value}
                    onChange={handleInputChange}
                    placeholder="Enter value"
                  />
                </FormControl>
              )}

              {newVariable.type === 'checkbox' && (
                <FormControl id="value">
                  <Flex alignItems="center">
                    <FormLabel mb="0" flex="1">
                      默认勾选
                    </FormLabel>
                    <Checkbox
                      name="value"
                      isChecked={newVariable.value === 'true'}
                      onChange={(e) =>
                        setNewVariable({
                          ...newVariable,
                          value: e.target.checked ? 'true' : 'false',
                        })
                      }
                    >
                      开启
                    </Checkbox>
                  </Flex>
                </FormControl>
              )}

              {newVariable.type === 'dropdown' && (
                <Box>
                  <FormLabel>选项</FormLabel>
                  {newVariable.options?.map((option, index) => (
                    <Flex key={index} alignItems="center" mb={2}>
                      <Input value={option} isReadOnly />
                      <IconButton
                        icon={<DeleteIcon />}
                        onClick={() => handleRemoveOption(index)}
                        aria-label="Remove option"
                        ml={2}
                        variant="ghost"
                      />
                    </Flex>
                  ))}
                  <Flex alignItems="center">
                    <Input
                      value={newOption}
                      onChange={(e) => setNewOption(e.target.value)}
                      placeholder="输入选项名称"
                    />
                    <IconButton
                      icon={<AiOutlinePlus />}
                      onClick={handleAddOption}
                      aria-label="Add option"
                      ml={2}
                    />
                  </Flex>

                  <Divider my={4} />

                  <FormControl id="value">
                    <FormLabel>默认选项</FormLabel>
                    <Select
                      name="value"
                      value={newVariable.value}
                      onChange={handleInputChange}
                      placeholder="选择你的选项"
                    >
                      {newVariable.options?.map((option, index) => (
                        <option key={index} value={option}>
                          {option}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
              )}
            </Stack>
          </ModalBody>

          <ModalFooter>
            <Button colorScheme="blue" mr={3} onClick={handleAddOrEditVariable}>
              {isEditing ? '确认更新' : '新增'}
            </Button>
            <Button variant="ghost" onClick={onClose}>
              关闭
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
};

export default PluginVariables;
