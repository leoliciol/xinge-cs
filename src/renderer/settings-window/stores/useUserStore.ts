import { create } from 'zustand';
import { getConfig } from '../../common/services/apis/controller';
import { getUserInfo } from '../../common/services/lazytools/controller';
import { LLMConfig } from '../../common/services/apis/types';

interface UserStore {
  nickname: string;
  account: string;
  team: string;
  avatar: string;
  version: string;
  isLoading: boolean;
  token: string;
  fetchUserInfo: () => Promise<void>;
  setUserInfo: (
    userInfo: Partial<
      Pick<
        UserStore,
        'nickname' | 'account' | 'team' | 'avatar' | 'version' | 'token'
      >
    >,
  ) => void;
  logout: () => void;
}

const useUserStore = create<UserStore>((set, get) => ({
  nickname: '',
  account: '',
  team: '',
  avatar: '',
  version: '',
  isLoading: false,
  token: '',

  setUserInfo: (userInfo) =>
    set((state) => ({
      ...state,
      ...userInfo,
    })),

  logout: () =>
    set(() => ({
      nickname: '',
      account: '',
      team: '',
      avatar: '',
      version: '',
      token: '',
    })),

  fetchUserInfo: async () => {
    set({ isLoading: true });

    try {
      const tokenResp = await getConfig<LLMConfig>({ type: 'llm' });
      const token = tokenResp?.data?.lazyToken || '';
      if (!token) {
        get().logout();
        return;
      }

      const userData = await getUserInfo(token);
      if (!userData) {
        get().logout();
        return;
      }

      if (!userData) {
        get().logout();
        return;
      }

      get().setUserInfo({
        nickname: userData.username,
        account: userData.openaiAccount ? userData.openaiAccount : '未绑定邮箱',
        team: userData.team.teamName,
        avatar: userData.avatar,
        version: '普通用户',
        token, // 保存 token
      });
    } catch (error) {
      get().logout();
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },
}));

export default useUserStore;
