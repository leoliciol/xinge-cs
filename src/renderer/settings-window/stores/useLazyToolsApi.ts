import { useQuery, useMutation } from '@tanstack/react-query';
import {
  getAppList,
  getOpenApiList,
  createOpenApi,
} from '../../common/services/lazytools/controller';

const useLazyTools = (token: string | null) => {
  const appListQuery = useQuery(
    ['lazy-appList', token],
    async () => {
      if (!token) return [];
      try {
        return await getAppList(token);
      } catch (err: any) {
        console.error(err);
        throw new Error(err.message);
      }
    },
    {
      enabled: !!token,
    },
  );

  const openApiListQuery = (appId: string) =>
    // eslint-disable-next-line react-hooks/rules-of-hooks
    useQuery(['openApiList', appId], () => getOpenApiList(appId, token!), {
      enabled: !!appId && !!token,
    });

  const useCreateOpenApiMutation = () => {
    return useMutation(
      async ({ appId, apiName }: { appId: string; apiName: string }) => {
        await createOpenApi(
          {
            name: apiName,
            limit: { credit: -1 },
            appId,
          },
          token!,
        );
      },
    );
  };

  return {
    appListQuery,
    openApiListQuery,
    useCreateOpenApiMutation,
  };
};

export default useLazyTools;
