import React from 'react';
import { Stack, Skeleton } from '@chakra-ui/react';

const MyLoading = () => (
  <Stack>
    <Skeleton height="20px" />
    <Skeleton height="20px" />
    <Skeleton height="20px" />
  </Stack>
);

export default React.memo(MyLoading);
