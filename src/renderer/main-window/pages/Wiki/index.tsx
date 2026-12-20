import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Input,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
  Text,
  Textarea,
  VStack,
  useToast,
} from '@chakra-ui/react';
import { FaFolderPlus, FaPlus, FaSyncAlt, FaTrash } from 'react-icons/fa';
import { glassCard } from '../../../common/styles/xinge';
import {
  compileWiki,
  deleteWikiDoc,
  deleteWikiItem,
  enableWikiItem,
  getWikiDoc,
  getWikiState,
  saveWikiDoc,
  selftestWiki,
  getWikiPending,
  createWikiFolder,
} from '../../../common/services/apis/wiki';

type TreeNode = {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: TreeNode[];
};

type EditorHandle = { getValue: () => string };

const CARRIER_LIST = ['顺丰', '圆通', '中通', '申通', '韵达', '极兔', '京东', '德邦', '邮政', 'EMS', '天天', '菜鸟'];

const fieldKey = (item: any): string => {
  if (item.type === 'rule') {
    if (
      item.topic === 'shipping_carrier' ||
      CARRIER_LIST.some((c) => String(item.statement || '').includes(c)) ||
      /快递|物流|承运|发货公司/.test(String(item.statement || ''))
    ) {
      return 'carrier';
    }
    return item.topic || 'general';
  }
  return item.slot_key || 'general';
};

const fieldLabel = (key: string): string => {
  const map: Record<string, string> = {
    carrier: '快递公司',
    ship_address: '发货地',
    ship_time: '发货时间',
    arrival_time: '到货时间',
    return_policy: '退换货政策',
    general: '其它',
  };
  return map[key] || key;
};

const Tree = memo(function Tree({
  nodes,
  activePath,
  onOpen,
  onDelete,
}: {
  nodes: TreeNode[];
  activePath: string;
  onOpen: (path: string) => void;
  onDelete: (path: string) => void;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return (
    <VStack align="stretch" spacing={1}>
      {nodes.map((node) =>
        node.type === 'folder' ? (
          <Box key={node.path}>
            <Button
              size="xs"
              variant="ghost"
              w="100%"
              justifyContent="flex-start"
              color="xinge.textSecondary"
              onClick={() => setOpen((prev) => ({ ...prev, [node.path]: !prev[node.path] }))}
            >
              {open[node.path] ? '▾' : '▸'} {node.name}
            </Button>
            {open[node.path] && node.children && (
              <Box pl={3}>
                <Tree nodes={node.children} activePath={activePath} onOpen={onOpen} onDelete={onDelete} />
              </Box>
            )}
          </Box>
        ) : (
          <HStack key={node.path} spacing={1} borderRadius="8px" bg={activePath === node.path ? 'rgba(79,209,232,0.1)' : 'transparent'}>
            <Button
              size="xs"
              variant="ghost"
              flex="1"
              justifyContent="flex-start"
              color={activePath === node.path ? 'xinge.primary' : 'xinge.textSecondary'}
              onClick={() => onOpen(node.path)}
            >
              {node.name}
            </Button>
            <IconButton
              aria-label="删除文档"
              size="xs"
              variant="ghost"
              color="xinge.textMuted"
              _hover={{ color: 'xinge.danger' }}
              icon={<FaTrash />}
              onClick={() => onDelete(node.path)}
            />
          </HStack>
        ),
      )}
    </VStack>
  );
});

const MemoEditor = memo(
  forwardRef<EditorHandle, {
    path: string;
    initialContent: string;
    saving?: boolean;
    onSave: (path: string, content: string) => void | Promise<void>;
    onChange: (content: string) => void;
    onOpenLink: (name: string) => void;
  }>(function MemoEditor({ path, initialContent, saving, onSave, onChange, onOpenLink }, ref) {
    const [value, setValue] = useState(initialContent);
    const [dirty, setDirty] = useState(false);
    const timerRef = useRef<any>(null);

    useEffect(() => {
      setValue(initialContent);
      setDirty(false);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [path]);

    useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

    useImperativeHandle(ref, () => ({ getValue: () => value }), [value]);

    const links = useMemo(() => {
      const re = /\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g;
      const out: string[] = [];
      let m = re.exec(value);
      while (m) {
        out.push(m[1].trim());
        m = re.exec(value);
      }
      return [...new Set(out)];
    }, [value]);

    const handleChange = (next: string) => {
      setValue(next);
      setDirty(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => onChange(next), 400);
    };

    const handleSave = async () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      await onSave(path, value);
      setDirty(false);
      onChange(value);
    };

    return (
      <Box {...glassCard} flex="1" minW={{ base: '0', xl: '360px' }} minH="0" p={3} display="flex" flexDirection="column">
        <Flex justify="space-between" align="center" mb={2} minW="0">
          <Text fontWeight={600} color="xinge.text" noOfLines={1} title={path}>
            {path || '未选择文档'}{dirty ? ' · 未保存' : ''}
          </Text>
          <Button size="xs" colorScheme="blue" isLoading={saving} isDisabled={saving} onClick={handleSave} flexShrink={0}>
            保存
          </Button>
        </Flex>
        <Textarea
          flex="1"
          minH="0"
          resize="none"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="用自然语言写业务规则与事实，例如：所有涉及发货公司的问题都回答用顺丰。支持 [[双链]]。"
          fontFamily="'JetBrains Mono', Consolas, monospace"
          fontSize="13px"
          lineHeight="1.7"
          bg="#070B14"
          borderColor="xinge.border"
          overflowY="auto"
        />
        {links.length > 0 && (
          <HStack mt={2} spacing={2} flexWrap="wrap">
            <Text fontSize="11px" color="xinge.textMuted">双链：</Text>
            {links.map((name) => (
              <Button key={name} size="xs" variant="ghost" color="xinge.primary" onClick={() => onOpenLink(name)}>
                [[{name}]]
              </Button>
            ))}
          </HStack>
        )}
      </Box>
    );
  }),
);

const Wiki = () => {
  const toast = useToast();
  const [root, setRoot] = useState('');
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  const [activePath, setActivePath] = useState('');
  const [content, setContent] = useState('');
  const [newName, setNewName] = useState('新文档');
  const [folderName, setFolderName] = useState('新文件夹');
  const [compiling, setCompiling] = useState(false);
  const [saving, setSaving] = useState(false);
  const [compileResult, setCompileResult] = useState<any>(null);
  const [pending, setPending] = useState<any[]>([]);
  const [question, setQuestion] = useState('能发圆通吗');
  const [testResult, setTestResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const [editorKey, setEditorKey] = useState(0);
  const [actingKey, setActingKey] = useState<string | null>(null);
  const editorRef = useRef<EditorHandle>(null);

  const reloadState = useCallback(async () => {
    const resp: any = await getWikiState();
    const data = resp?.data || {};
    setRoot(data.root || '');
    setTree(data.tree || []);
    setRules(data.rules || []);
    setSlots(data.slots || []);
    return data;
  }, []);

  const reloadPending = useCallback(async () => {
    const resp: any = await getWikiPending();
    const data = resp?.data || [];
    setPending(data);
    return data;
  }, []);

  const openDoc = useCallback(async (path: string) => {
    try {
      const resp: any = await getWikiDoc(path);
      setActivePath(path);
      setContent(resp?.data?.content || '');
      setEditorKey((k) => k + 1);
    } catch (error: any) {
      toast({ title: '打开失败', description: error?.message, status: 'error' });
    }
  }, [toast]);

  const findDocPathByName = useCallback(
    (name: string): string => {
      const target = name.trim().toLowerCase();
      let found = '';
      const walk = (nodes: TreeNode[]) => {
        for (const n of nodes) {
          if (n.type === 'file' && n.name.toLowerCase() === target) found = n.path;
          else if (n.children) walk(n.children);
        }
      };
      walk(tree);
      return found;
    },
    [tree],
  );

  useEffect(() => {
    Promise.all([reloadState(), reloadPending()]).catch((error) =>
      toast({ title: '加载 Wiki 失败', description: String(error?.message || error), status: 'error', duration: 3000 }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEditorChange = useCallback((text: string) => {
    setContent(text);
  }, []);

  const saveDoc = useCallback(
    async (pathArg?: string, contentArg?: string) => {
      if (saving || compiling) return;
      const path = pathArg || activePath || `${newName || '未命名'}.md`;
      const text = contentArg !== undefined ? contentArg : content;
      setSaving(true);
      try {
        const resp: any = await saveWikiDoc(path, text);
        setActivePath(resp?.data?.path || path);
        setContent(text);
        const cr: any = await compileWiki(resp?.data?.path || path);
        setCompileResult(cr?.data || null);
        const pendingData: any[] = await reloadPending();
        await reloadState();
        setTabIndex(1);
        const keys = new Set<string>();
        for (const page of pendingData) {
          for (const item of page.items || []) {
            if (item.pending) keys.add(item.key);
          }
        }
        toast({ title: `已保存并编译，${keys.size} 条待处理`, status: 'success', duration: 2500 });
      } catch (error: any) {
        toast({ title: '保存或编译失败', description: error?.message || String(error), status: 'error', duration: 4000 });
      } finally {
        setSaving(false);
      }
    },
    [activePath, content, newName, saving, compiling, reloadPending, reloadState, toast],
  );

  const compileAll = useCallback(async () => {
    if (compiling || saving) return;
    setCompiling(true);
    try {
      const cr: any = await compileWiki();
      setCompileResult(cr?.data || null);
      await Promise.all([reloadPending(), reloadState()]);
      toast({ title: '已重新编译全部文档', status: 'success', duration: 2000 });
    } catch (error: any) {
      toast({ title: '编译失败', description: String(error?.message || error), status: 'error', duration: 4000 });
    } finally {
      setCompiling(false);
    }
  }, [compiling, saving, reloadPending, reloadState, toast]);

  const handleOpenLink = useCallback(
    (name: string) => {
      const path = findDocPathByName(name);
      if (path) openDoc(path);
      else toast({ title: `未找到文档：${name}`, status: 'warning', duration: 1500 });
    },
    [findDocPathByName, openDoc, toast],
  );

  const createDoc = useCallback(async () => {
    const name = (newName || '').trim() || '未命名';
    const path = `${name}.md`;
    await saveWikiDoc(path, `# ${name}\n\n在这里写业务规则、事实或商品说明。\n`);
    await reloadState();
    await openDoc(path);
  }, [newName, reloadState, openDoc]);

  const createFolder = useCallback(async () => {
    const name = (folderName || '').trim();
    if (!name) return;
    await createWikiFolder(name);
    await reloadState();
  }, [folderName, reloadState]);

  const deleteDoc = useCallback(async (path: string) => {
    await deleteWikiDoc(path);
    if (activePath === path) {
      setActivePath('');
      setContent('');
      setEditorKey((k) => k + 1);
    }
    await reloadState();
  }, [activePath, reloadState]);

  const runTest = useCallback(async () => {
    if (!question.trim()) return;
    setTesting(true);
    setTestResult(null);
    try {
      const resp: any = await selftestWiki(question.trim());
      setTestResult(resp?.data || null);
    } catch (error: any) {
      toast({ title: '自测失败', description: String(error?.message || error), status: 'error', duration: 4000 });
    } finally {
      setTesting(false);
    }
  }, [question, toast]);

  const items = useMemo(() => {
    const map = new Map<string, any>();
    for (const page of pending) {
      for (const item of page.items || []) {
        if (item.type !== 'rule' && item.type !== 'fact') continue;
        if (!map.has(item.key)) map.set(item.key, item);
      }
    }
    return [...map.values()];
  }, [pending]);

  const groupedItems = useMemo(() => {
    const groups = new Map<string, any[]>();
    for (const item of items) {
      const key = fieldKey(item);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(item);
    }
    return [...groups.entries()].map(([key, list]) => ({ key, items: list }));
  }, [items]);

  const itemCounts = useMemo(() => {
    let enabled = 0;
    let empty = 0;
    let pendingCount = 0;
    for (const item of items) {
      if (!item.published) pendingCount += 1;
      else if (item.enabled === 1) enabled += 1;
      else empty += 1;
    }
    return { enabled, empty, pendingCount };
  }, [items]);

  const enableItem = useCallback(
    async (item: any) => {
      const type = item.type === 'fact' ? 'fact' : 'rule';
      setActingKey(item.key);
      try {
        await enableWikiItem(
          item.id
            ? { type, id: item.id }
            : { type, item, sourceDoc: item.source_doc },
        );
        await Promise.all([reloadPending(), reloadState()]);
      } catch (error: any) {
        toast({ title: '启用失败', description: String(error?.message || error), status: 'error', duration: 3000 });
      } finally {
        setActingKey(null);
      }
    },
    [reloadPending, reloadState, toast],
  );

  const deleteItem = useCallback(
    async (item: any) => {
      const type = item.type === 'fact' ? 'fact' : 'rule';
      setActingKey(item.key);
      try {
        await deleteWikiItem(
          item.id
            ? { type, id: item.id }
            : { type, item, sourceDoc: item.source_doc },
        );
        await Promise.all([reloadPending(), reloadState()]);
      } catch (error: any) {
        toast({ title: '删除失败', description: String(error?.message || error), status: 'error', duration: 3000 });
      } finally {
        setActingKey(null);
      }
    },
    [reloadPending, reloadState, toast],
  );

  return (
    <Box height="calc(100vh - 56px)" p={4} bg="xinge.bg" overflow="hidden">
      <Flex gap="12px" height="100%" minH="0" overflowX="hidden">
        <Box {...glassCard} w="200px" flexShrink={0} p={3} overflowY="auto" overflowX="hidden">
          <Text fontWeight={600} fontSize="15px" mb={2}>文档</Text>
          <Text fontSize="11px" color="xinge.textMuted" mb={2} noOfLines={2} title={root}>{root}</Text>
          <HStack mb={2} spacing={1}>
            <Input size="xs" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="新文档" />
            <IconButton aria-label="新建文档" size="xs" variant="ghost" icon={<FaPlus />} onClick={createDoc} />
          </HStack>
          <HStack mb={3} spacing={1}>
            <Input size="xs" value={folderName} onChange={(e) => setFolderName(e.target.value)} placeholder="新文件夹" />
            <IconButton aria-label="新建文件夹" size="xs" variant="ghost" icon={<FaFolderPlus />} onClick={createFolder} />
          </HStack>
          <Tree nodes={tree} activePath={activePath} onOpen={openDoc} onDelete={deleteDoc} />
          {!tree.length && <Text fontSize="12px" color="xinge.textMuted" mt={2}>还没有文档，先新建一篇写下店铺规则。</Text>}
        </Box>

        <MemoEditor
          key={editorKey}
          ref={editorRef}
          path={activePath || '未选择文档'}
          initialContent={content}
          saving={saving || compiling}
          onSave={saveDoc}
          onChange={handleEditorChange}
          onOpenLink={handleOpenLink}
        />

        <Box
          {...glassCard}
          flex="2"
          minW={{ base: '0', xl: '480px' }}
          minH="0"
          p={3}
          overflowY="auto"
          overflowX="hidden"
          wordBreak="break-all"
        >
          <HStack spacing={2} mb={2} flexWrap="wrap">
            <Badge colorScheme="yellow">待处理 {itemCounts.pendingCount}</Badge>
            <Badge colorScheme="green">启用中 {Math.max(itemCounts.enabled, rules.length + slots.length)}</Badge>
            <Badge colorScheme="gray">空状态 {itemCounts.empty}</Badge>
            <Badge colorScheme="blue">规则 {rules.length}</Badge>
            <Badge colorScheme="cyan">槽位 {slots.length}</Badge>
          </HStack>

          <Tabs size="sm" variant="line" colorScheme="cyan" index={tabIndex} onChange={setTabIndex}>
            <TabList>
              <Tab>编译</Tab>
              <Tab>
                确认
                {items.length > 0 && <Badge ml={1} colorScheme="orange">{items.length}</Badge>}
              </Tab>
              <Tab>自测</Tab>
            </TabList>
            <TabPanels>
              <TabPanel px={0} overflowX="hidden">
                <Button
                  size="sm"
                  colorScheme="teal"
                  leftIcon={<FaSyncAlt />}
                  isLoading={compiling}
                  isDisabled={compiling || saving}
                  onClick={compileAll}
                  mb={3}
                >
                  重新编译全部
                </Button>
                <Text fontSize="12px" color="xinge.textMuted" mb={2}>
                  保存文档时会自动编译当前文档；此按钮用于全量重编译兜底。
                </Text>
                {compileResult && (
                  <VStack align="stretch" spacing={2}>
                    <Text fontSize="12px" color="xinge.textSecondary">
                      已编译 {compileResult.compiledDocs} 篇文档；规则 {rules.length} 条，槽位 {slots.length} 个
                    </Text>
                    {compileResult.errors?.length > 0 && (
                      <Text fontSize="12px" color="xinge.danger">错误：{compileResult.errors.join(' | ')}</Text>
                    )}
                  </VStack>
                )}
              </TabPanel>

              <TabPanel px={0} overflowX="hidden">
                <HStack spacing={2} mb={2} flexWrap="wrap">
                  <Button size="xs" variant="ghost" onClick={reloadPending}>刷新列表</Button>
                  <Text fontSize="11px" color="xinge.textMuted">
                    每条内容均可独立【启用】或【删除】；启用一个值会自动把同字段其它启用值转为空状态。
                  </Text>
                </HStack>
                {items.length === 0 && (
                  <Text fontSize="12px" color="xinge.textMuted">暂无知识条目，保存文档后会自动编译并出现在这里。</Text>
                )}
                {groupedItems.map((group) => (
                  <Box key={group.key} mb={3} borderTop="1px solid" borderColor="xinge.border" pt={2} minW="0">
                    <Text fontSize="12px" color="xinge.textMuted" mb={1}>
                      字段：{fieldLabel(group.key)}（{group.key}）
                    </Text>
                    {group.items.map((item: any) => {
                      const isEnabled = item.published && item.enabled === 1;
                      const isEmpty = item.published && item.enabled !== 1;
                      const isPending = !item.published;
                      const busy = actingKey === item.key;
                      return (
                        <Box
                          key={item.key}
                          mt={2}
                          p={2}
                          minW="0"
                          border="1px solid"
                          borderColor={
                            isEnabled
                              ? 'xinge.primary'
                              : isPending
                                ? 'xinge.warn'
                                : 'xinge.border'
                          }
                          borderRadius="8px"
                        >
                          <HStack spacing={2} mb={1} flexWrap="wrap">
                            <Badge colorScheme={item.type === 'rule' ? 'red' : 'green'}>
                              {item.type === 'rule' ? '规则' : '事实'}
                            </Badge>
                            <Badge colorScheme={isEnabled ? 'green' : isEmpty ? 'gray' : 'yellow'}>
                              {isEnabled ? '启用中' : isEmpty ? '空状态' : '待处理'}
                            </Badge>
                          </HStack>
                          <Text
                            fontSize="12px"
                            color="xinge.text"
                            noOfLines={3}
                            title={item.statement || item.current_value || ''}
                          >
                            {item.type === 'fact'
                              ? `${item.slot_key} = ${item.current_value}`
                              : item.statement}
                          </Text>
                          <Text fontSize="11px" color="xinge.textMuted" mt={1}>
                            来源：{item.source_doc || '-'}
                            {item.id ? ` · ID ${item.id}` : ''}
                          </Text>
                          <HStack mt={2} spacing={2}>
                            <Button
                              size="xs"
                              colorScheme="green"
                              variant={isEnabled ? 'solid' : 'outline'}
                              isDisabled={isEnabled || busy}
                              isLoading={busy}
                              onClick={() => enableItem(item)}
                            >
                              {isEnabled ? '已启用' : '启用'}
                            </Button>
                            <Button
                              size="xs"
                              colorScheme="red"
                              variant="outline"
                              isDisabled={busy}
                              onClick={() => deleteItem(item)}
                            >
                              删除
                            </Button>
                          </HStack>
                        </Box>
                      );
                    })}
                  </Box>
                ))}
              </TabPanel>

              <TabPanel px={0} overflowX="hidden">
                <HStack mb={2}>
                  <Input
                    size="sm"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="输入买家问法"
                  />
                  <Button size="sm" colorScheme="teal" flexShrink={0} isLoading={testing} onClick={runTest}>
                    自测
                  </Button>
                </HStack>
                {testResult && (
                  <VStack align="stretch" spacing={2} minW="0">
                    <Text fontSize="12px" color="xinge.textSecondary">
                      意图：<Text as="span" color="xinge.primary">{testResult.intent}</Text>
                    </Text>
                    <Box bg="#070B14" p={2} borderRadius="8px" border="1px solid" borderColor="xinge.border" minW="0">
                      <Text fontSize="11px" color="xinge.textMuted" mb={1}>注入约束</Text>
                      <Text fontSize="11px" color="xinge.textSecondary" whiteSpace="pre-wrap" wordBreak="break-all">
                        {testResult.constraints}
                      </Text>
                    </Box>
                    <Text fontSize="13px" color="xinge.text" wordBreak="break-all">
                      回复：{testResult.reply}
                    </Text>
                    <HStack flexWrap="wrap">
                      <Badge colorScheme={testResult.guardPassed ? 'green' : 'red'}>
                        校验 {testResult.guardPassed ? 'PASS' : 'FAIL'}
                      </Badge>
                      <Badge colorScheme={testResult.directFallback ? 'orange' : 'gray'}>
                        {testResult.directFallback ? '已退化直出' : `生成 ${testResult.attempts} 次`}
                      </Badge>
                    </HStack>
                    {testResult.guardReason && <Text fontSize="11px" color="xinge.warn">{testResult.guardReason}</Text>}
                  </VStack>
                )}
              </TabPanel>
            </TabPanels>
          </Tabs>
        </Box>
      </Flex>
    </Box>
  );
};

export default Wiki;
