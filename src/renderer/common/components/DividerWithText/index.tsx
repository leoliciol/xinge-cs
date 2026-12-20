import React from 'react';
import {
  Box,
  Flex,
  Text,
  useColorModeValue,
  HTMLChakraProps,
} from '@chakra-ui/react';

type DividerWithTextProps = {
  text: string;
} & HTMLChakraProps<'div'>;

const DividerWithText = ({ text, ...rest }: DividerWithTextProps) => {
  const color = useColorModeValue('gray.700', 'gray.300');

  return (
    <Flex align="center" {...rest}>
      <Box
        flex="1"
        border={0}
        borderColor="inherit"
        borderStyle="solid"
        borderBottomWidth="1px"
      />
      <Text as="span" px="3" color={color}>
        {text}
      </Text>
      <Box
        flex="1"
        border={0}
        borderColor="inherit"
        borderStyle="solid"
        borderBottomWidth="1px"
      />
    </Flex>
  );
};

export default DividerWithText;
