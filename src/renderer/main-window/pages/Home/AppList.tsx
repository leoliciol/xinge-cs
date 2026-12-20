import React from 'react';
import { Box, Flex, Text, VStack, Spinner } from '@chakra-ui/react';
import SearchBar from '../../components/AppManager/SearchBar';
import AppCard from '../../components/AppManager/AppCard';
import { App } from '../../../common/services/apis/types';

type AppListProps = {
  appList: App[];
  isLoading: boolean;
  selectedAppId: string;
  setSelectedAppId: React.Dispatch<React.SetStateAction<string>>;
  openSettings: (e: boolean) => void;
  handleSearch: (searchTerm: string) => void;
};

const AppList = ({
  appList,
  isLoading,
  selectedAppId,
  setSelectedAppId,
  handleSearch,
  openSettings,
}: AppListProps) => {
  return (
    <>
      <Flex
        justify="space-between"
        align="center"
        mb={2}
        p={4}
        borderBottom="1px solid"
        borderColor="xinge.border"
      >
        <Text fontSize="15px" fontWeight={600} w={'100px'} color="xinge.text">
          应用列表
        </Text>
        <SearchBar onSearch={handleSearch} />
      </Flex>

      <VStack spacing={3} align="stretch" maxH={'65vh'} overflowY="auto" px={2}>
        {appList && !isLoading && appList.length > 0 ? (
          appList.map((app) => (
            <Box
              key={app.id}
              borderBottom="1px solid"
              borderColor="rgba(255,255,255,0.05)"
              w={'98%'}
              mt={2}
              borderRadius="10px"
            >
              <AppCard
                key={app.id}
                app={app}
                selectedAppId={selectedAppId}
                openSettings={openSettings}
                setSelectedAppId={setSelectedAppId}
              />
            </Box>
          ))
        ) : (
          <Flex justifyContent="center" alignItems="center" w="100%" h="50px">
            <Spinner size="md" />
          </Flex>
        )}
      </VStack>
    </>
  );
};

export default AppList;
