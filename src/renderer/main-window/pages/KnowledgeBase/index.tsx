import React, { useEffect, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Divider,
  Flex,
  HStack,
  Heading,
  Input,
  Switch,
  Table,
  Tbody,
  Td,
  Text,
  Textarea,
  Th,
  Thead,
  Tr,
  VStack,
  useToast,
} from '@chakra-ui/react';
import {
  deleteKbFaq,
  deleteKbFact,
  getKbAll,
  importKbFaq,
  runKbSelftest,
  saveKbFact,
  saveKbFallbacks,
  saveKbGuard,
  saveKbFaq,
  KbFact,
  KbFaq,
} from '../../../common/services/apis/knowledge';
import { glassCard } from '../../../common/styles/xinge';

const DEFAULT_FACTS: KbFact[] = [
  { subject: '发什么快递', standard_answer: '本店所有订单统一使用顺丰速递，无其他快递可选', allow_rewrite: 0 },
  { subject: '能否指定其他快递', standard_answer: '暂不支持指定或更换快递', allow_rewrite: 0 },
  { subject: '默认发货时效', standard_answer: '付款后 48 小时内发出', allow_rewrite: 0 },
  { subject: '是否包邮', standard_answer: '满 99 元包邮，未满收取 8 元运费', allow_rewrite: 0 },
  { subject: '偏远地区', standard_answer: '新疆、西藏需加收运费，具体金额请咨询客服', allow_rewrite: 0 },
  { subject: '退换货地址', standard_answer: '（请填写你的退货地址）', allow_rewrite: 0 },
  { subject: '退换货运费', standard_answer: '（请填写谁承担）', allow_rewrite: 0 },
  { subject: '不能承诺的事', standard_answer: '不承诺具体送达时间，不承诺赔付', allow_rewrite: 0 },
];

const DEFAULT_FAQ_TEXT = `Q: 可以发圆通吗？ | A: 本店统一使用顺丰速递，暂时不支持其他快递。[or]我们只发顺丰哦，其他快递这边发不了～
Q: 能不能换中通？ | A: 不支持更换快递，本店统一发顺丰。
Q: 你们默认什么快递？ | A: 默认顺丰速递。
Q: 我想指定韵达发货。 | A: 暂不支持指定快递，统一顺丰发出。
Q: 顺丰多久能到？ | A: 一般发货后 2-4 天，具体以顺丰实际配送为准。
Q: 包邮吗？ | A: 满 99 元包邮，未满收取 8 元运费。
Q: 今天下单能保证明天到吗？ | A: 不承诺具体送达时间，以顺丰实际配送为准。
Q: 可以开发票吗？ | A: 可以登记发票，具体流程请咨询客服。
Q: 收到货坏了怎么办？ | A: 麻烦拍照发我，我帮您核实处理。
Q: 怎么退货？ | A: 请先联系客服确认退货地址和运费承担方式。`;

const DEFAULT_FALLBACKS = [
  '这个我帮您核实一下，稍等哦～',
  '我这边确认下再回复您～',
  '稍等，马上为您核对～',
  '这个问题我帮您问一下，马上回来～',
];

const KnowledgeBase = () => {
  const toast = useToast();
  const [facts, setFacts] = useState<KbFact[]>([]);
  const [faqs, setFaqs] = useState<KbFaq[]>([]);
  const [banned, setBanned] = useState('中通、圆通、韵达、极兔、申通');
  const [faqText, setFaqText] = useState(DEFAULT_FAQ_TEXT);
  const [fallbackText, setFallbackText] = useState(
    DEFAULT_FALLBACKS.join('\n'),
  );
  const [results, setResults] = useState<
    { question: string; answer: string; pass: boolean; reason: string }[]
  >([]);
  const [testing, setTesting] = useState(false);

  const load = async () => {
    const resp = await getKbAll();
    const data = resp.data;
    setFacts(data.facts.length ? data.facts : DEFAULT_FACTS);
    setFaqs(data.faqs);
    if (data.guards.length) {
      setBanned(data.guards.map((g) => g.banned_word).join('、'));
    }
    if (data.fallbacks.length) {
      setFallbackText(data.fallbacks.map((x) => x.content).join('\n'));
    }
  };

  useEffect(() => {
    load().catch((error) =>
      toast({
        title: '知识库加载失败',
        description: String(error?.message || error),
        status: 'error',
        duration: 3000,
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateFact = (index: number, patch: Partial<KbFact>) => {
    setFacts((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    );
  };

  const handleSaveFacts = async () => {
    for (const fact of facts) {
      // eslint-disable-next-line no-await-in-loop
      await saveKbFact(fact);
    }
    const words = banned
      .split(/[,，、|]/)
      .map((x) => x.trim())
      .filter(Boolean);
    const replacement =
      facts.find((f) => f.subject.includes('快递'))?.standard_answer ||
      '本店统一使用顺丰速递，暂不支持其他快递。';
    for (const word of words) {
      // eslint-disable-next-line no-await-in-loop
      await saveKbGuard({
        banned_word: word,
        replacement,
        enabled: 1,
      });
    }
    toast({ title: '店铺事实卡已保存', status: 'success', duration: 2000 });
    await load();
  };

  const handleImportFaq = async () => {
    const resp: any = await importKbFaq(faqText);
    toast({
      title: `已导入 ${resp?.data?.count ?? 0} 条常见问题`,
      status: 'success',
      duration: 2000,
    });
    await load();
  };

  const handleSaveFallbacks = async () => {
    await saveKbFallbacks(fallbackText);
    toast({ title: '兜底话术已保存', status: 'success', duration: 2000 });
    await load();
  };

  const handleSelftest = async () => {
    setTesting(true);
    try {
      const resp: any = await runKbSelftest();
      setResults(resp?.data || []);
    } finally {
      setTesting(false);
    }
  };

  return (
    <Box height="calc(100vh - 56px)" overflowY="auto" p={4} bg="xinge.bg">
      <VStack align="stretch" spacing={4} maxW="1200px" mx="auto">
        <Box>
          <Heading size="md">知识库</Heading>
          <Text fontSize="sm" color="xinge.textSecondary" mt={1}>
            三步搭建：填写店铺事实 → 粘贴常见问题 → 设置兜底话术并一键自测
          </Text>
        </Box>

        <Box {...glassCard} p={4}>
          <Flex justify="space-between" align="center" mb={3}>
            <Heading size="sm">1. 店铺事实卡</Heading>
            <Button size="sm" colorScheme="blue" onClick={handleSaveFacts}>
              保存事实卡与禁止词
            </Button>
          </Flex>
          <Box overflowX="auto">
            <Table size="sm">
              <Thead>
                <Tr>
                  <Th width="22%">事由</Th>
                  <Th>标准答案</Th>
                  <Th width="110px">允许 AI 改写</Th>
                  <Th width="70px">操作</Th>
                </Tr>
              </Thead>
              <Tbody>
                {facts.map((fact, index) => (
                  <Tr key={fact.id || index}>
                    <Td>
                      <Input
                        size="sm"
                        value={fact.subject}
                        onChange={(e) =>
                          updateFact(index, { subject: e.target.value })
                        }
                      />
                    </Td>
                    <Td>
                      <Input
                        size="sm"
                        value={fact.standard_answer}
                        onChange={(e) =>
                          updateFact(index, {
                            standard_answer: e.target.value,
                          })
                        }
                      />
                    </Td>
                    <Td>
                      <Switch
                        isChecked={!!fact.allow_rewrite}
                        onChange={(e) =>
                          updateFact(index, {
                            allow_rewrite: e.target.checked ? 1 : 0,
                          })
                        }
                      />
                    </Td>
                    <Td>
                      <Button
                        size="xs"
                        variant="ghost"
                        colorScheme="red"
                        onClick={async () => {
                          if (fact.id) await deleteKbFact(fact.id);
                          setFacts((prev) => prev.filter((_, i) => i !== index));
                        }}
                      >
                        删除
                      </Button>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </Box>
          <HStack mt={3}>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setFacts((prev) => [
                  ...prev,
                  { subject: '', standard_answer: '', allow_rewrite: 0 },
                ])
              }
            >
              新增一行
            </Button>
            <Text fontSize="sm" color="xinge.textSecondary">
              禁止输出词（逗号分隔）：
            </Text>
            <Input
              size="sm"
              value={banned}
              onChange={(e) => setBanned(e.target.value)}
            />
          </HStack>
        </Box>

        <Box {...glassCard} p={4}>
          <Heading size="sm" mb={3}>
            2. 常见问题（粘贴导入）
          </Heading>
          <Textarea
            rows={7}
            value={faqText}
            onChange={(e) => setFaqText(e.target.value)}
            fontFamily="mono"
            fontSize="sm"
          />
          <HStack mt={3}>
            <Button size="sm" colorScheme="blue" onClick={handleImportFaq}>
              导入问答
            </Button>
            <Text fontSize="sm" color="xinge.textMuted">
              支持 Q: 问题 | A: 答案，一行一条；一个答案多种说法用 [or] 分隔
            </Text>
          </HStack>
          <Divider my={3} />
          <VStack align="stretch" spacing={2} maxH="240px" overflowY="auto">
            {faqs.map((faq) => (
              <Flex
                key={faq.id}
                justify="space-between"
                align="center"
                borderBottom="1px"
                borderColor="xinge.border"
                pb={2}
              >
                <Box>
                  <Text fontSize="sm" fontWeight="medium">
                    {faq.question}
                  </Text>
                  <Text fontSize="sm" color="xinge.textSecondary">
                    {faq.answer}
                  </Text>
                </Box>
                <HStack>
                  <Badge colorScheme={faq.is_strict ? 'green' : 'gray'}>
                    {faq.is_strict ? '强制答案' : '可润色'}
                  </Badge>
                  <Switch
                    size="sm"
                    isChecked={!!faq.is_strict}
                    onChange={async (e) => {
                      await saveKbFaq({
                        ...faq,
                        is_strict: e.target.checked ? 1 : 0,
                      });
                      await load();
                    }}
                  />
                  <Button
                    size="xs"
                    variant="ghost"
                    colorScheme="red"
                    onClick={async () => {
                      if (faq.id) await deleteKbFaq(faq.id);
                      await load();
                    }}
                  >
                    删除
                  </Button>
                </HStack>
              </Flex>
            ))}
            {!faqs.length && (
              <Text fontSize="sm" color="xinge.textMuted">
                还没有常见问题，粘贴后点「导入问答」
              </Text>
            )}
          </VStack>
        </Box>

        <Box {...glassCard} p={4}>
          <Heading size="sm" mb={3}>
            3. 兜底话术与一键自测
          </Heading>
          <Textarea
            rows={5}
            value={fallbackText}
            onChange={(e) => setFallbackText(e.target.value)}
          />
          <HStack mt={3}>
            <Button size="sm" variant="outline" onClick={handleSaveFallbacks}>
              保存兜底话术
            </Button>
            <Button
              size="sm"
              colorScheme="teal"
              isLoading={testing}
              onClick={handleSelftest}
            >
              一键自测
            </Button>
            <Text fontSize="sm" color="xinge.textMuted">
              每行一种说法，事实没写到时随机使用
            </Text>
          </HStack>
          {results.length > 0 && (
            <Box mt={4}>
              <Text fontWeight="bold" mb={2}>
                自测结果：{results.filter((r) => r.pass).length}/{results.length} 通过
              </Text>
              <Table size="sm">
                <Thead>
                  <Tr>
                    <Th>问题</Th>
                    <Th>回复</Th>
                    <Th width="80px">结果</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {results.map((r) => (
                    <Tr key={r.question}>
                      <Td>{r.question}</Td>
                      <Td>{r.answer}</Td>
                      <Td>
                        <Badge colorScheme={r.pass ? 'green' : 'red'}>
                          {r.pass ? 'PASS' : 'FAIL'}
                        </Badge>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </Box>
          )}
        </Box>
      </VStack>
    </Box>
  );
};

export default KnowledgeBase;
