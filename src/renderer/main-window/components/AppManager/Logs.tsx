import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Divider,
  Flex,
  IconButton,
  Text,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Avatar,
  HStack,
  TableContainer,
  Button,
  VStack,
  Tooltip,
  Select,
} from '@chakra-ui/react';
import { FaCaretDown, FaCaretUp } from 'react-icons/fa6';
import { LogObj } from '../../../common/services/apis/types';
import { getKbLogs, KbLog } from '../../../common/services/apis/knowledge';

const Logs = ({
  logs,
  currentAppId,
  toggleLog,
  isLogVisible,
  clearLog,
  openSelectedFolder,
}: {
  logs: LogObj[];
  currentAppId?: string;
  toggleLog: () => void;
  isLogVisible: boolean;
  clearLog: () => void;
  openSelectedFolder: () => void;
}) => {
  const [selectedLogLevel, setSelectedLogLevel] = useState<string>('INFO');
  const [logView, setLogView] = useState<'system' | 'kb'>('system');
  const [kbLogs, setKbLogs] = useState<KbLog[]>([]);

  useEffect(() => {
    if (logView !== 'kb') return;
    getKbLogs(100)
      .then((resp: any) => setKbLogs(resp?.data || []))
      .catch(() => setKbLogs([]));
  }, [logView]);
  const logLevelOrder = useMemo(() => {
    return {
      DEBUG: 0,
      INFO: 1,
      SUCCESS: 2,
      WARN: 3,
      ERROR: 4,
    };
  }, []);

  const getLogColor = (level: string) => {
    switch (level) {
      case 'ERROR':
        return 'xinge.danger';
      case 'WARN':
        return 'xinge.warn';
      case 'INFO':
        return 'xinge.primary';
      case 'SUCCESS':
        return 'xinge.success';
      default:
        return 'gray.700';
    }
  };

  const getLogLevelText = (level: string) => {
    switch (level) {
      case 'ERROR':
        return '[错误]';
      case 'WARN':
        return '[警告]';
      case 'INFO':
        return '[信息]';
      case 'SUCCESS':
        return '[成功]';
      case 'DEBUG':
        return '[调试]';
      default:
        return '[未知]';
    }
  };

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const isAppIdMatch = currentAppId
        ? !log.instance || log.instance.app_id === currentAppId
        : true;
      const isLevelMatch =
        // @ts-ignore
        logLevelOrder[log.level] >= logLevelOrder[selectedLogLevel];
      return isAppIdMatch && isLevelMatch;
    });
  }, [logs, currentAppId, selectedLogLevel, logLevelOrder]);

  return (
    <Box flex="1" minH="0" display="flex" flexDirection="column" overflow="hidden">
      <Flex
        align="center"
        justify="space-between"
        p="2"
        borderBottom="1px solid"
        borderColor="xinge.border"
      >
        <HStack width="full" justifyContent="flex-start">
          <Text
            pl={3}
            fontSize="15px"
            fontWeight={600}
            color="xinge.text"
            whiteSpace="nowrap"
            flexShrink={0}
          >
            运行日志
          </Text>
          <Button size="xs" variant="ghost" onClick={clearLog} ml={2}>
            清空全部日志
          </Button>
          <Button size="xs" variant="ghost" onClick={openSelectedFolder} ml={2}>
            打开日志文件夹
          </Button>
          <Select
            size="sm"
            width="130px"
            ml={2}
            value={logView}
            onChange={(e) => setLogView(e.target.value as 'system' | 'kb')}
          >
            <option value="system">系统日志</option>
            <option value="kb">知识库命中</option>
          </Select>
          <Select
            placeholder="选择日志级别"
            size="sm"
            width="150px"
            ml={2}
            onChange={(e) => setSelectedLogLevel(e.target.value)}
            value={selectedLogLevel}
          >
            <option value="DEBUG">调试</option>
            <option value="INFO">信息</option>
            <option value="SUCCESS">成功</option>
            <option value="WARN">警告</option>
            <option value="ERROR">错误</option>
          </Select>
        </HStack>
        <IconButton
          variant={'ghost'}
          color={'xinge.textSecondary'}
          icon={isLogVisible ? <FaCaretDown /> : <FaCaretUp />}
          onClick={toggleLog}
          aria-label={isLogVisible ? '折叠日志' : '展开日志'}
        />
      </Flex>
      {isLogVisible && (
        <>
          <Divider borderColor="xinge.border" />
          <Box
            p="2"
            overflowY="auto"
            flex="1"
            minH="0"
            bg="#070B14"
            fontFamily="'JetBrains Mono', Consolas, 'Courier New', monospace"
            borderTop="1px solid rgba(79,209,232,0.08)"
          >
            <Box
              display={logView === 'kb' ? 'block' : 'none'}
              width="full"
            >
              <TableContainer width="full">
                <Table size="sm">
                  <Thead>
                    <Tr>
                      <Th>时间</Th>
                      <Th>命中类型</Th>
                      <Th>来源 ID</Th>
                      <Th>版本</Th>
                      <Th>最终回复</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {kbLogs.map((log) => (
                      <Tr key={log.id}>
                        <Td w="150px">{log.created_at}</Td>
                        <Td w="90px">{log.hit_type}</Td>
                        <Td w="70px">{log.hit_id || '-'}</Td>
                        <Td w="60px">{log.hit_version || '-'}</Td>
                        <Td>
                          <Text isTruncated maxW="360px">
                            {log.reply}
                          </Text>
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </TableContainer>
            </Box>
            <VStack display={logView === 'kb' ? 'none' : 'flex'}>
              <TableContainer overflowY="scroll" width="full">
                <Table size="sm">
                  <Thead>
                    <Tr>
                      <Th pr={0}>时间</Th>
                      <Th pl={0}>级别</Th>
                      <Th>内容</Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {filteredLogs.map((log, index) => (
                      <Tr key={index}>
                        <Td pr={0} w={'90px'} color="xinge.textMuted" fontSize="11px">
                          {log.time}
                        </Td>
                        <Td px={0} w={'24px'}>
                          <HStack spacing={1}>
                            <Box
                              w="6px"
                              h="6px"
                              borderRadius="full"
                              bg={getLogColor(log.level)}
                              boxShadow={`0 0 8px ${getLogColor(log.level)}`}
                            />
                            <Text fontSize="11px" color={getLogColor(log.level)}>
                              {getLogLevelText(log.level)}
                            </Text>
                          </HStack>
                        </Td>
                        <Td>
                          <HStack>
                            {log?.instance?.avatar && (
                              <Avatar size="2xs" src={log.instance.avatar} />
                            )}
                            <Tooltip label={log.content} hasArrow>
                              <Text
                                isTruncated
                                maxWidth="300px"
                                noOfLines={1}
                                whiteSpace="nowrap"
                              >
                                {log.content}
                              </Text>
                            </Tooltip>
                          </HStack>
                        </Td>
                      </Tr>
                    ))}
                  </Tbody>
                </Table>
              </TableContainer>
            </VStack>
          </Box>
        </>
      )}
    </Box>
  );
};

export default React.memo(Logs);
