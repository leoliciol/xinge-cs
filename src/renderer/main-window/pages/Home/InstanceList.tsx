import React from 'react';
import { Flex, Text } from '@chakra-ui/react';
import InstanceCard from '../../components/AppManager/InstanceCard';
import { Instance } from '../../../common/services/apis/types';

type InstanceListProps = {
  tasks: Instance[];
  handleDeleteInstance: (taskId: string) => void;
  handleEditInstance: (instanceId: string) => void;
  handlePause: (taskId: string, isPaused: boolean) => void;
};

const InstanceList = ({
  tasks,
  handleDeleteInstance,
  handleEditInstance,
  handlePause,
}: InstanceListProps) => {
  return (
    <>
      {tasks.length > 0 ? (
        tasks.map((instance) => (
          <Flex
            key={instance.task_id}
            align="center"
            justify="space-between"
            p={0}
            borderBottom="1px solid"
            borderColor="rgba(255,255,255,0.05)"
          >
            <InstanceCard
              instance={instance}
              handlePause={handlePause}
              handleDelete={() => handleDeleteInstance(instance.task_id)}
              openSettings={() => handleEditInstance(instance.task_id)}
            />
          </Flex>
        ))
      ) : (
        <Text color="gray.500" textAlign="center">
          没有实例
        </Text>
      )}
    </>
  );
};

export default InstanceList;
