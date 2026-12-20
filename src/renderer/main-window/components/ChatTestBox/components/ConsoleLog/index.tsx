import React from 'react';
import {
  Box,
  Divider,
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
} from '@chakra-ui/react';
import { LogObj } from '../../../../../common/services/apis/types';

type ConsoleLogProps = {
  consoleLogs: LogObj[];
  clearLogs: () => void;
};

const getLogColor = (level: string) => {
  switch (level) {
    case 'ERROR':
      return 'red.500';
    case 'WARN':
      return 'yellow.500';
    case 'INFO':
      return 'blue.500';
    case 'SUCCESS':
      return 'green.500';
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

const ConsoleLog = ({ consoleLogs, clearLogs }: ConsoleLogProps) => {
  return (
    <Box width="100%" p={3} boxShadow={'md'} bg={'white'}>
      <HStack justify="space-between" my={2}>
        <Text fontWeight="bold">查看日志</Text>
        <Button onClick={() => clearLogs()} colorScheme="red" size="sm">
          清空日志
        </Button>
      </HStack>

      <Divider />

      {consoleLogs && consoleLogs.length > 0 && (
        <Box minH="200px" overflowY="auto" mt={2} maxH="500px">
          <>
            <Divider />
            <Box
              p="4"
              overflowY="auto"
              minHeight="250px"
              bg={'gray.50'}
              maxHeight="40vh"
            >
              <VStack>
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
                      {consoleLogs.map((log, index) => (
                        <Tr key={index}>
                          <Td pr={0} w={'90px'}>
                            {log.time}
                          </Td>
                          <Td px={0} w={'10px'}>
                            <Text color={getLogColor(log.level)}>
                              {getLogLevelText(log.level)}
                            </Text>
                          </Td>
                          <Td>
                            <HStack>
                              {log?.instance?.avatar && (
                                <Avatar size="2xs" src={log.instance.avatar} />
                              )}
                              <Tooltip label={log.content} hasArrow>
                                <Text
                                  isTruncated
                                  maxWidth="70vw"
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
        </Box>
      )}
    </Box>
  );
};

export default ConsoleLog;
